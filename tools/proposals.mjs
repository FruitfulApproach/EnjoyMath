// Runs in GitHub Actions. Two moments:
//   issue opened or edited       -> by a collaborator: publish it at once. By anyone else: comment with what it
//                                   would add, and ask the collaborators
//   a collaborator says "okay"   -> write the folders, commit, publish, close the issue
// Everything in an issue is untrusted: it is read as data, every node is worked out again from its model, and
// nothing reaches a shell.
import { readFileSync, appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { parseIssue, PROPOSAL_ID } from '../assets/js/db/issue.js';
import { planSteps, Refusal, ROOT } from '../assets/js/db/trie.js';
import { sha256 } from '../assets/js/sha256.js';
import { snapshot, apply, check } from './db.mjs';

const lf = (s) => s.replace(/\r\n?/g, '\n');
const APPROVE = /^\s*(?:\/?approved?|ok(?:ay)?|yes|go ahead|lgtm)\b[ ,.!:]*([0-9a-f]{8})?[ .!]*$/i;
const DECLINE = /^\s*(?:\/?declined?|no|reject(?:ed)?)[ .!]*$/i;
/** First line decides, so replying "okay" from the email works. */
export function verdict(comment) {
  const line = lf(comment ?? '').trim().split('\n')[0];
  const yes = line.match(APPROVE);
  return yes ? { yes: true, code: yes[1]?.toLowerCase() } : DECLINE.test(line) ? { no: true } : {};
}
export const codeOf = (body) => sha256(lf(body ?? '')).slice(0, 8);
const marker = (code) => `<!-- quiverdb ${code} -->`;
/** Whose word counts: the owner, members of the organisation, and collaborators. GitHub says which, not the comment. */
export const mayApprove = (association) => ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(association);

/** The published site. A project lives under its owner's github.io address. */
export function siteUrl(repo) {
  const [owner, name] = repo.split('/'), host = `${owner.toLowerCase()}.github.io`;
  return `https://${host}/${name.toLowerCase() === host ? '' : `${name}/`}`;
}
/** What a proposal would do to the database in files, and the trie afterwards checked as a whole. */
export async function plan(files, proposal) {
  const { changes, placed } = planSteps(files, proposal.steps);
  const after = new Map(files);
  for (const c of changes) after.set(c.path, c.after);
  const { errors } = await check(after);
  if (errors.length) throw new Refusal(`the database would be wrong afterwards: ${errors[0].path}: ${errors[0].why}`);
  return { changes, placed };
}
const bullets = (items, pad) => items.flatMap((x) => (typeof x === 'string' ? [`${pad}- ${x.replaceAll('@', '')}`] : [`${pad}- ${String(x.text).replaceAll('@', '')}:`, ...bullets(x.items, `${pad}  `)]));
export function requestText(body, { changes, placed }, files, edited, site) {
  const code = codeOf(body), say = edited ? `okay ${code}` : 'okay', lines = [marker(code)];
  if (edited) lines.push('**This issue was edited after it was opened.** This is the change as it stands now.', '');
  const fresh = changes.filter((c) => c.before === null);
  // What is said about nodes that are there already: title, category, tags.
  const said = changes.filter((c) => c.before !== null).map((c) => [c, JSON.parse(c.before), JSON.parse(c.after)]).filter(([, a, b]) => JSON.stringify(a.info ?? null) !== JSON.stringify(b.info ?? null));
  if (said.length) lines.push('This would change what is said about:', '', ...said.map(([c, , b]) => `- \`${c.path.slice(ROOT.length + 1, -'/node.json'.length)}\`: ${['title', 'category'].map((k) => `${k} “${String(b.info?.[k] ?? '').replaceAll('@', '').replaceAll('`', '')}”`).join(', ')}, tags ${(b.info?.tags ?? []).join(', ') || 'none'}`), '');
  if (!fresh.length && said.length) lines.push(`A collaborator can reply **${say}** to publish it, or **no** to close it.`);
  else if (!fresh.length) lines.push('Every step of this proposal is in the database already. Reply **okay** to close it.');
  else {
    lines.push(`This would add ${fresh.length} ${fresh.length === 1 ? 'step' : 'steps'} to the database:`, '');
    for (const c of fresh) {
      const node = JSON.parse(c.after), path = c.path.slice(ROOT.length + 1, -'/node.json'.length);
      lines.push(`- [\`${node.slug}\`](${site}prover/${path.split('/').map(encodeURIComponent).join('/')}/)`, ...node.step.english.flatMap((p) => [`  - ${p.head}:`, ...bullets(p.items, '    ')]));
    }
    lines.push('', `It ends at \`${placed.at(-1)}\`. Every node was worked out again from its drawing, and every proof passed the MM0 verifier.`, '', `A collaborator can reply **${say}** to publish it, or **no** to close it. Replying to the email works too.`);
  }
  return lines.join('\n');
}

async function main() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const repo = process.env.GITHUB_REPOSITORY, root = process.env.GITHUB_WORKSPACE, issue = event.issue, body = issue.body ?? '';
  const api = async (method, path, data) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, body: data && JSON.stringify(data), headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' } });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json();
  };
  const say = (text) => api('POST', `/issues/${issue.number}/comments`, { body: text });
  const close = (reason) => api('PATCH', `/issues/${issue.number}`, { state: 'closed', state_reason: reason });
  const label = (name) => api('POST', `/issues/${issue.number}/labels`, { labels: [name] });
  const codesShown = async () => {
    const all = [];
    for (let p = 1; ; p++) { const page = await api('GET', `/issues/${issue.number}/comments?per_page=100&page=${p}`); all.push(...page); if (page.length < 100) break; }
    return all.filter((c) => c.user.login === 'github-actions[bot]').map((c) => c.body.match(/^<!-- quiverdb ([0-9a-f]{8}) -->/)?.[1]).filter(Boolean);
  };
  const proposal = parseIssue(body);
  if (!proposal || issue.pull_request || issue.state !== 'open') return;
  const files = snapshot(root), site = siteUrl(repo);

  /** Writes the folders, commits, pushes and closes the issue. by: who approved it. */
  async function publish(by) {
  try {
    const { changes, placed } = await plan(files, proposal);
    if (!changes.length) { await label('accepted'); return close('completed'); }
    apply(root, changes);
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }), { login, id } = issue.user;
    git('add', '-A', ROOT);
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-m', `Add the steps of proposal #${issue.number}`, '-m', `Proposed by ${login}, ${by}.`,
      '-m', [...(PROPOSAL_ID.test(proposal.meta.id ?? '') ? [`Proposal-Id: ${proposal.meta.id}`] : []), ...(/^[A-Za-z0-9-]{1,39}$/.test(login) && Number.isInteger(id) ? [`Co-authored-by: ${login} <${id}+${login}@users.noreply.github.com>`] : [])].join('\n'));
    git('push');
    appendFileSync(process.env.GITHUB_OUTPUT, 'applied=true\n');
    await say(`Done in ${git('rev-parse', 'HEAD').trim()}. The site updates in a minute or two.\n\n**[View it on the site](${site}prover/${placed.at(-1).split('/').map(encodeURIComponent).join('/')}/)**`);
    await label('accepted');
    await close('completed');
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    await say(`Nothing was published: ${e.message}`);
  }
  }

  if (process.env.GITHUB_EVENT_NAME === 'issues') {
    // A collaborator's own proposal needs nobody's okay: it is checked like any other, then published.
    if (mayApprove(issue.author_association)) return publish('published without asking, because the proposer is a collaborator');
    if ((await codesShown()).at(-1) === codeOf(body)) return;
    try { await say(requestText(body, await plan(files, proposal), files, event.action === 'edited', site)); await label('proposal'); } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      await say(`This can’t be added: ${e.message}`);
    }
    return;
  }
  // A comment. GitHub says what the writer is to this repository.
  if (!mayApprove(event.comment.author_association)) return;
  const v = verdict(event.comment.body);
  if (v.no) { await say('Closed without changes.'); return close('not_planned'); }
  if (!v.yes) return;
  // A plain "okay" covers only what the first request showed.
  const code = codeOf(body), shown = await codesShown();
  if (!(v.code ? v.code === code && shown.includes(code) : shown[0] === code)) return say(`Nothing was published, because this issue changed after the first request. If the latest version is right, reply **okay ${code}**.`);
  return publish(`approved by ${event.comment.user.login}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
