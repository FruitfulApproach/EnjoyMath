// Saving, out of sight: a toast at the bottom says how it stands and links to the issue on GitHub; when the site
// has the change it says so and goes away. Uses Bootstrap's toasts.
import { h, repoUrl } from '../base.js';
import { api } from '../github.js';

const MARK = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z';
const cat = () => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', '20'); s.setAttribute('height', '20'); s.setAttribute('fill', 'currentColor'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', MARK); s.append(p); return s; };
const repoApi = repoUrl.replace('https://github.com', '/repos');
// Waits, but no longer than until the reader comes back to this tab: they have just been on GitHub.
const wait = (ms) => new Promise((r) => { const go = () => { clearTimeout(t); window.removeEventListener('focus', go); r(); }, t = setTimeout(go, ms); window.addEventListener('focus', go); });
const watching = new Set();

function toast(autohide) {
  const text = h('span', { className: 'me-auto' }), spin = h('span', { className: 'spinner-border spinner-border-sm', ariaHidden: 'true' }), to = h('a', { className: 'link-body-emphasis', target: '_blank', rel: 'noopener', title: 'The issue on GitHub', ariaLabel: 'The issue on GitHub', hidden: true }, cat());
  const el = h('div', { className: 'toast', role: 'status', ariaLive: 'polite', ariaAtomic: 'true' }, h('div', { className: 'toast-body d-flex align-items-center gap-2' }, spin, text, to, h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Close' })));
  el.querySelector('.btn-close').dataset.bsDismiss = 'toast';
  document.getElementById('toasts').append(el);
  const t = new window.bootstrap.Toast(el, { autohide });
  el.addEventListener('hidden.bs.toast', () => el.remove());
  t.show();
  return { el, t, text, spin, to };
}
/** A short message that goes away by itself. */
export function flash(message) { const x = toast(true); x.spin.remove(); x.text.textContent = message; }

/**
 * Watches a proposal until the site has it. key: one watch per key. issue: its number, if known; id: the
 * proposal's id, to find the issue by when the reader posted it themself. done(): is it on the site?
 * Resolves true when saved, false when it was turned down or took too long.
 */
export async function watch({ key, issue, id, done, onDone }) {
  if (watching.has(key)) return null;
  watching.add(key);
  const box = toast(false), link = (n) => { box.to.href = `${repoUrl}/issues/${n}`; box.to.hidden = false; };
  let closed = false, gone = false;
  box.el.addEventListener('hidden.bs.toast', () => { gone = true; });
  const end = (message, ok) => { watching.delete(key); if (!gone) box.t.hide(); if (ok) { flash(message); onDone?.(); } else { const x = toast(false); x.spin.remove(); x.text.textContent = message; if (issue) { x.to.href = `${repoUrl}/issues/${issue}`; x.to.hidden = false; } } return ok; };
  box.text.textContent = issue ? 'Saving…' : 'Waiting for you to press “Create” on GitHub…';
  if (issue) link(issue);
  // The site having it is what counts. GitHub is asked now and then for how it stands, and may refuse to say.
  for (let i = 0; i < 120; i++) {
    await wait(i < 3 ? 4000 : 8000);
    if (await done().catch(() => false)) return end('Saved to DB! 😎', true);
    if (i % 2 && issue) continue;
    try {
      if (!issue && id) {
        const found = (await api('GET', `${repoApi}/issues?state=all&per_page=15&sort=created`)).find((x) => (x.body ?? '').includes(`"id":"${id}"`));
        if (found) { issue = found.number; link(issue); box.text.textContent = 'Saving: GitHub is checking it…'; }
      }
      if (!issue) continue;
      const it = await api('GET', `${repoApi}/issues/${issue}`), labels = it.labels.map((l) => l.name);
      if (it.state === 'closed' && !labels.includes('accepted')) return end('This was not saved. The issue on GitHub says why.', false);
      if (it.state === 'closed') { closed = true; box.text.textContent = 'Accepted. Publishing the site…'; }
      else if (!closed) box.text.textContent = it.comments ? 'Checked. Waiting for a collaborator’s okay…' : 'Saving: GitHub is checking it…';
    } catch { /* asked too often, or offline: the site will tell */ }
  }
  return end('This is taking long. The issue on GitHub shows how it stands.', false);
}
