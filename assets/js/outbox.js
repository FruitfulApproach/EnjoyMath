// Posts the changes made in this browser as GitHub issues, one at a time, oldest first, and takes them back again.
import { buildIssue, isTalk } from './format.js';
import { repoUrl } from './propose.js';
import { account, api, GitHubError } from './github.js';
import { pending, reread, takeBack, update, whyNot } from './source.js';

export const place = () => repoUrl.replace('https://github.com', '/repos');
const alone = (work) => (navigator.locks ? navigator.locks.request('quiverdc.outbox', work) : work());
export const unsent = (p) => !p.issue;
export const issueOf = (p) => buildIssue({ ...p.meta, id: p.id }, p.blocks, p.note);
/** The issues that may hold one of these changes. */
export async function issuesFor(list) {
  const since = new Date(Math.min(...list.map((p) => p.at)) - 6e4).toISOString();
  const issues = (await api('GET', `${place()}/issues?state=all&per_page=100&since=${since}`)).filter((i) => !i.pull_request);
  return (p) => issues.find((i) => i.body?.includes(`"id":"${p.id}"`));
}

/** Answers a proposal, unless the answer is there already. */
async function reply(p) {
  const at = `${place()}/issues/${p.meta.issue}/comments`;
  if (p.tried !== false && (await api('GET', `${at}?per_page=100&since=${new Date(p.at - 6e4).toISOString()}`)).some((c) => c.body?.includes(`"id":"${p.id}"`))) return;
  update(p.id, { tried: true });
  await api('POST', at, { body: issueOf(p).body });
}

let sending = 0;
export const isSending = () => sending > 0;
/** changed() is called whenever there is something new to say; sent(p) after a comment has gone out. */
export async function flush(changed = () => {}, sent = () => {}) {
  if (!account() || !repoUrl || sending) return;
  sending++;
  const waiting = () => pending().filter((p) => unsent(p) && !p.problem && !whyNot(p.id));
  try {
    // Again if more came in meanwhile.
    do await alone(async () => {
      reread(); // another tab may have been here
      const todo = waiting();
      if (!todo.length) return;
      changed();
      // One that was tried before may have arrived although no answer came back.
      const doubtful = todo.filter((p) => p.tried !== false && p.meta.action !== 'reply'), known = doubtful.length ? await issuesFor(doubtful) : () => null;
      for (const p of todo) {
        try {
          if (p.meta.action === 'reply') { await reply(p); await takeBack(p.id, 'sent'); sent(p); changed(); continue; }
          let i = known(p);
          if (!i) { update(p.id, { tried: true }); i = await api('POST', `${place()}/issues`, issueOf(p)); }
          if (isTalk(p.meta)) { await takeBack(p.id, 'sent'); sent(p); } else update(p.id, { issue: { number: i.number, state: i.state === 'closed' && i.state_reason === 'completed' ? 'accepted' : 'open' } });
        } catch (e) {
          if (!(e instanceof GitHubError)) throw e;
          if (e.status === 401 || e.again) throw e; // later, or after signing in again
          update(p.id, { problem: /not accessible|not found/i.test(e.message) ? 'The site is not allowed to post to GitHub for you.' : e.message });
        }
        changed();
      }
    }); while (waiting().length);
  } catch (e) { console.warn('Not sent yet:', e.message); }
  finally { sending--; changed(); }
}
/** Undo: closes the issue as well, if there is one. Throws with a reason if that can't be done. */
export const undo = (id) => alone(async () => {
  reread();
  let p = pending().find((x) => x.id === id);
  if (!p) return;
  // It may have arrived although no answer came back.
  if (!p.issue && p.tried !== false && account() && p.meta.action !== 'reply') { const i = (await issuesFor([p]))(p); if (i) p = { ...p, issue: { number: i.number, state: 'open' } }; }
  if (p.issue) {
    const at = `${place()}/issues/${p.issue.number}`, now = await api('GET', at);
    if (now.state === 'closed' && now.state_reason === 'completed') { update(id, { issue: { ...p.issue, state: 'accepted' } }); throw new GitHubError('It has been accepted already. To change it back, edit it again.'); }
    if (now.state === 'open') await api('PATCH', at, { state: 'closed', state_reason: 'not_planned' });
  }
  await takeBack(id);
});
