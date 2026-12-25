// Runs in GitHub Actions. Two moments:
//   issue opened or edited -> comment with the exact change and ask the owner
//   owner comments "okay"  -> apply the change, commit, publish, close the issue
// Everything in an issue is untrusted: it is read as data and never reaches a shell.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, mkdtempSync, appendFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseIssue, missingExercises, PROPOSAL_ID } from '../assets/js/format.js';
import { Refusal, liveRoute, plan as planFiles } from '../assets/js/plan.js';
import { sha256 } from '../assets/js/sha256.js';
import { LOGIN } from '../assets/js/credits.js';
import { buildIndex, snapshot } from './build-index.mjs';

export { Refusal, liveRoute };
const lf = (s) => s.replace(/\r\n?/g, '\n');
const gitBlob = (text) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');
/** What a proposal would do to the site in this folder. */
export const plan = (root, proposal) => planFiles(snapshot(root), proposal, { blob: gitBlob, merge: (...a) => merge(root, ...a) });

// If the page moved on since the editor was opened, merge three ways.
const refuse = (why) => { throw new Refusal(why); };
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

/**
 * Records who proposed each change, by GitHub account, in credits.json: {path: [{login, issue, date, edit?}]}.
 * The name comes from GitHub's own record of who opened the issue, never from the issue's text.
 */
export function credit(root, changes, { login, issue, date }) {
  const file = join(root, 'credits.json'), all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const paths = new Set(changes.map((c) => c.path.replace(/\.meta\.json$/, '.json')));
  for (const path of paths) {
    const own = changes.find((c) => c.path === path), entry = { login, issue, date };
    if (own?.after === null) delete all[path];
    else if (LOGIN.test(login)) all[path] = own?.from ? [...(all[own.from] ?? []), { ...entry, edit: true }] : own?.before === null ? [entry] : [...(all[path] ?? []), { ...entry, edit: true }];
  }
  const lines = Object.keys(all).sort().map((p) => ` ${JSON.stringify(p)}: ${JSON.stringify(all[p])}`);
  writeFileSync(file, lines.length ? `{\n${lines.join(',\n')}\n}\n` : '{}\n');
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
const marker = (code) => `<!-- quiverdc ${code} -->`;

/** The published site. A project lives under its owner's github.io address. */
export function siteUrl(repo) {
  const [owner, name] = repo.split('/'), host = `${owner.toLowerCase()}.github.io`;
  return `https://${host}/${name.toLowerCase() === host ? '' : `${name}/`}`;
}
export function requestText(owner, body, changes, proposal, edited, view = '') {
  const code = codeOf(body);
  const say = edited ? `okay ${code}` : 'okay';
  const lines = [marker(code)];
  if (view) lines.push(`### [View it rendered](${view})`, '');
  if (edited) lines.push('**This issue was edited after it was opened.** This is the change as it stands now.', '');
  if (changes.length) {
    let d = diff(changes);
    if (d.length > 50000) d = d.slice(0, 50000) + '\n… cut here; the full text is in the issue above.';
    const run = '`'.repeat(Math.max(2, ...[...d.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
    lines.push(`@${owner}, this would change the site.`, '', '<details><summary>Exact file changes</summary>', '', `${run}diff`, d, run, '', '</details>', '');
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
  const site = siteUrl(repo), view = `${site}#/proposal/${issue.number}`;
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
    return all.filter((c) => c.user.login === 'github-actions[bot]').map((c) => c.body.match(/^<!-- quiverdc ([0-9a-f]{8}) -->/)?.[1]).filter(Boolean);
  };

  const proposal = parseIssue(body);
  if (!proposal || issue.pull_request || issue.state !== 'open') return;

  if (process.env.GITHUB_EVENT_NAME === 'issues') {
    const shown = await codesShown();
    if (shown.at(-1) === codeOf(body)) return;
    try {
      const text = requestText(owner, body, plan(root, proposal), proposal, event.action === 'edited', view);
      await say(text);
      await label(proposal.meta.action === 'comment' ? 'comment' : 'proposal');
      if (proposal.meta.action === 'add-chase') await label('chase'); // votes are counted on these issues
    } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      await say(`This can’t be applied: ${e.message}\n\n[View it rendered](${view})`);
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
    const { login, id } = issue.user;
    apply(root, changes);
    credit(root, changes, { login, issue: issue.number, date: new Date().toISOString().slice(0, 10) });
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('add', '-A', 'content', 'cd_db', 'cat_db', 'fct_db', 'adj_db', 'rule_db', 'chase_db', 'tag_db', 'credits.json', 'tags.json');
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
      'commit', '-m', `Apply proposal #${issue.number}`, '-m', `Proposed by ${issue.user.login}, approved by ${owner}.`,
      // The browser it was written in looks for the first line. GitHub reads the second, and credits the person on the commit and in the contributors list.
      '-m', [...(PROPOSAL_ID.test(proposal.meta.id ?? '') ? [`Proposal-Id: ${proposal.meta.id}`] : []), ...(LOGIN.test(login) && Number.isInteger(id) ? [`Co-authored-by: ${login} <${id}+${login}@users.noreply.github.com>`] : [])].join('\n'));
    git('push');
    const sha = git('rev-parse', 'HEAD').trim();
    appendFileSync(process.env.GITHUB_OUTPUT, 'applied=true\n');
    await say(`Done in ${sha}. The site updates in a minute or two.\n\n**[View it on the site](${site}${liveRoute(changes) || (changes[0].after === null ? '' : `#/proposal/${issue.number}`)})** · [this proposal, rendered](${view})`);
    await label('accepted');
    await close('completed');
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    await say(`Nothing was published: ${e.message}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
