// Runs in GitHub Actions. Two moments:
//   issue opened or edited -> comment with the exact change and ask the owner
//   owner comments "okay"  -> apply the change, commit, publish, close the issue
// Everything in an issue is untrusted: it is read as data and never reaches a shell.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, mkdtempSync, appendFileSync, lstatSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseIssue, missingExercises, slugify, PAGE_PATH, DIAGRAM_PATH } from '../assets/js/format.js';
import { canonicalKey } from '../assets/js/canon.js';
import { validate } from '../assets/js/qjson.js';
import { sha256 } from '../assets/js/sha256.js';
import { buildIndex } from './build-index.mjs';

export class Refusal extends Error {}
const refuse = (why) => { throw new Refusal(why); };
const lf = (s) => s.replace(/\r\n?/g, '\n');
const endNL = (s) => lf(s).replace(/\n*$/, '\n');

/** What a proposal would do: [{path, before, after}]. Touches nothing. */
export function plan(root, { meta, blocks }) {
  const need = (label) => blocks[label] ?? refuse(`The issue has no "${label}" block.`);
  const page = () => (typeof meta.path === 'string' && PAGE_PATH.test(meta.path) ? meta.path : refuse('That is not a page in content/.'));
  const read = (p) => {
    const f = join(root, p);
    if (!existsSync(f) || !lstatSync(f).isFile()) refuse(`\`${p}\` does not exist (any more).`);
    return lf(readFileSync(f, 'utf8'));
  };
  switch (meta.action) {
    case 'comment': return [];
    case 'new-page': {
      const path = page();
      if (existsSync(join(root, path))) refuse(`\`${path}\` already exists.`);
      return [{ path, before: null, after: endNL(need('page')) }];
    }
    case 'delete-page': { const path = page(); return [{ path, before: read(path), after: null }]; }
    case 'edit-block': {
      const path = page(), before = read(path), original = need('original');
      if (!original.trim()) refuse('The original passage is empty.');
      const hits = before.split(original).length - 1;
      if (hits !== 1) refuse(hits ? 'That passage occurs more than once in the page.' : 'That passage has changed since the proposal was written.');
      return [{ path, before, after: endNL(before.replace(original, () => need('replacement'))) }];
    }
    case 'edit-page': {
      const path = page(), before = read(path);
      return [{ path, before, after: merge(root, before, endNL(need('page')), meta.base) }];
    }
    case 'add-diagram': {
      let q;
      try { q = validate(JSON.parse(need('diagram'))); } catch (e) { refuse(e.message); }
      const slug = slugify(String(meta.name ?? '')) || refuse('The diagram needs a name.');
      if (slug === 'index') refuse('“index” is a reserved name.');
      const path = `cd_db/${canonicalKey(q)}/${slug}.json`; // the shape is recomputed here, never trusted
      if (existsSync(join(root, path))) refuse(`\`${path}\` already exists. Pick another name.`);
      return [{ path, before: null, after: JSON.stringify(q) + '\n' }];
    }
    case 'delete-diagram': {
      if (!DIAGRAM_PATH.test(meta.path ?? '') || meta.path.endsWith('/index.json')) refuse('That is not a diagram in cd_db/.');
      return [{ path: meta.path, before: read(meta.path), after: null }];
    }
    default: return refuse('Unknown kind of proposal.');
  }
}

// If the page moved on since the editor was opened, merge three ways.
function merge(root, current, proposed, base) {
  if (!/^[0-9a-f]{40}$/.test(base ?? '')) refuse('The issue does not say which version it edits.');
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
  const blob = git('cat-file', 'blob', base);
  if (blob.status !== 0) refuse('The version this edits is not in the history.');
  if (lf(blob.stdout) === current) return proposed;
  const dir = mkdtempSync(join(tmpdir(), 'merge-'));
  const f = { a: current, o: lf(blob.stdout), b: proposed };
  for (const [k, v] of Object.entries(f)) writeFileSync(join(dir, k), v);
  const r = git('merge-file', '-p', join(dir, 'a'), join(dir, 'o'), join(dir, 'b'));
  rmSync(dir, { recursive: true });
  if (r.status !== 0) refuse('The page has changed in the same place since this was written. Please propose it again from the current page.');
  return r.stdout;
}

export function apply(root, changes) {
  for (const { path, after } of changes) {
    const f = join(root, path);
    if (after === null) rmSync(f);
    else { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, after); }
  }
  buildIndex(root);
}

export function diff(changes) {
  const dir = mkdtempSync(join(tmpdir(), 'diff-'));
  const out = changes.map(({ path, before, after }) => {
    writeFileSync(join(dir, 'a'), before ?? ''); writeFileSync(join(dir, 'b'), after ?? '');
    const r = spawnSync('git', ['diff', '--no-index', '--no-color', '--word-diff=none', join(dir, 'a'), join(dir, 'b')], { encoding: 'utf8' });
    const hunks = r.stdout.split('\n').slice(r.stdout.split('\n').findIndex((l) => l.startsWith('@@')));
    return [`${before === null ? 'New file' : after === null ? 'Delete' : 'Change'} ${path}`, ...hunks].join('\n').trimEnd();
  }).join('\n\n');
  rmSync(dir, { recursive: true });
  return out;
}

const APPROVE = /^\s*(?:\/?approved?|ok(?:ay)?|yes|go ahead|lgtm)\b[ ,.!:]*([0-9a-f]{8})?[ .!]*$/i;
const DECLINE = /^\s*(?:\/?declined?|no|reject(?:ed)?)[ .!]*$/i;
/** First line decides, so replying "okay" from the email works. */
export function verdict(comment) {
  const line = lf(comment ?? '').trim().split('\n')[0];
  const yes = line.match(APPROVE);
  return yes ? { yes: true, code: yes[1]?.toLowerCase() } : DECLINE.test(line) ? { no: true } : {};
}

export const codeOf = (body) => sha256(lf(body ?? '')).slice(0, 8);
const marker = (code) => `<!-- enjoymath ${code} -->`;

export function requestText(owner, body, changes, proposal, edited) {
  const code = codeOf(body);
  const say = edited ? `okay ${code}` : 'okay';
  const lines = [marker(code)];
  if (edited) lines.push('**This issue was edited after it was opened.** This is the change as it stands now.', '');
  if (changes.length) {
    let d = diff(changes);
    if (d.length > 50000) d = d.slice(0, 50000) + '\n… cut here; the full text is in the issue above.';
    const run = '`'.repeat(Math.max(2, ...[...d.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
    lines.push(`@${owner}, this would change the site:`, '', `${run}diff`, d, run, '');
    const gaps = changes.flatMap((c) => (c.path.endsWith('.md') && c.after ? missingExercises(c.after) : []));
    if (gaps.length) lines.push(`Statements without a proof exercise: ${gaps.join(', ').replaceAll('@', '')}. The site will add “Prove this” for each.`, '');
    lines.push(`Reply **${say}** to publish it, or **no** to close it. Replying to the email works too.`);
  } else lines.push(`@${owner}, this is a comment on \`${String(proposal.meta.path).replace(/[^\w./-]/g, '')}\` with no edit attached. Reply **${say}** to mark it accepted, or **no** to close it.`);
  return lines.join('\n');
}

async function main() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const repo = process.env.GITHUB_REPOSITORY, owner = process.env.GITHUB_REPOSITORY_OWNER;
  const root = process.env.GITHUB_WORKSPACE, issue = event.issue, body = issue.body ?? '';
  const api = async (method, path, data) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      method, body: data && JSON.stringify(data),
      headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json();
  };
  const say = (text) => api('POST', `/issues/${issue.number}/comments`, { body: text });
  const close = (reason) => api('PATCH', `/issues/${issue.number}`, { state: 'closed', state_reason: reason });
  const label = (name) => api('POST', `/issues/${issue.number}/labels`, { labels: [name] });
  const codesShown = async () => {
    const all = [];
    for (let p = 1; ; p++) {
      const page = await api('GET', `/issues/${issue.number}/comments?per_page=100&page=${p}`);
      all.push(...page);
      if (page.length < 100) break;
    }
    return all.filter((c) => c.user.login === 'github-actions[bot]').map((c) => c.body.match(/^<!-- enjoymath ([0-9a-f]{8}) -->/)?.[1]).filter(Boolean);
  };

  const proposal = parseIssue(body);
  if (!proposal || issue.pull_request || issue.state !== 'open') return;

  if (process.env.GITHUB_EVENT_NAME === 'issues') {
    const shown = await codesShown();
    if (shown.at(-1) === codeOf(body)) return;
    try {
      const text = requestText(owner, body, plan(root, proposal), proposal, event.action === 'edited');
      await say(text);
      await label(proposal.meta.action === 'comment' ? 'comment' : 'proposal');
    } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      await say(`This can’t be applied: ${e.message}`);
    }
    return;
  }

  // A comment. Only the owner's counts.
  if (event.comment.user.login !== owner) return;
  const v = verdict(event.comment.body);
  if (v.no) { await say('Closed without changes.'); return close('not_planned'); }
  if (!v.yes) return;

  // A plain "okay" covers only what the first request showed. If the text was
  // edited afterwards, the owner has to name the version they mean.
  const code = codeOf(body), shown = await codesShown();
  if (!(v.code ? v.code === code && shown.includes(code) : shown[0] === code)) {
    return say(`Nothing was published, because this issue changed after the first request. If the latest version is right, reply **okay ${code}**.`);
  }
  try {
    const changes = plan(root, proposal);
    if (!changes.length) { await label('accepted'); return close('completed'); }
    apply(root, changes);
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('add', '-A', 'content', 'cd_db');
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
      'commit', '-m', `Apply proposal #${issue.number}`, '-m', `Proposed by ${issue.user.login}, approved by ${owner}.`);
    git('push');
    const sha = git('rev-parse', 'HEAD').trim();
    appendFileSync(process.env.GITHUB_OUTPUT, 'applied=true\n');
    await say(`Done in ${sha}. The site updates in a minute or two.`);
    await label('accepted');
    await close('completed');
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    await say(`Nothing was published: ${e.message}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
