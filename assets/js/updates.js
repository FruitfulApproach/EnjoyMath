// Messages about changes, and keeping the page up to date. Asks for the build number (build.json) every now and then,
// loads the page again when the site has been published anew, and says what is new. Messages are Bootstrap toasts.
import { h, issueAddress, repoUrl } from './propose.js';
import { landed, outdated, pending, published, setIssue, takeBack, whyNot } from './source.js';
import { withMath } from './badges.js';
import { here, reroute } from './nav.js';

const OFTEN = 20e3, SELDOM = 120e3, ISSUES = 180e3; // GitHub answers 60 questions an hour without an account
const mine = document.querySelector('meta[name="homey-build"]')?.content ?? '';
const SEEN = 'homey.updated', TRIED = 'homey.tried', ASKED = 'homey.asked';
const kept = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fine */ } }, drop: (k) => { try { sessionStorage.removeItem(k); } catch { /* fine */ } } };
const button = (text, onclick, cls = 'btn-outline-primary') => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick });
const FORMS = /^#\/(new|edit|new-rule|edit-rule|prove)(\/|$)/;

/** A Bootstrap toast. One with the same key takes the place of the last. */
let box = null;
export function toast({ key, title, body = [], acts = [], stay = false }) {
  if (!box) { box = h('div', { className: 'toast-container position-fixed bottom-0 start-0 p-3 homey-toasts' }); document.body.append(box); }
  const old = box.querySelector(`[data-key="${key}"]`);
  if (old) { bootstrap.Toast.getInstance(old)?.dispose(); old.remove(); }
  const el = h('div', { className: 'toast', role: 'status', 'data-key': key }, h('div', { className: 'toast-header' }, h('strong', { className: 'me-auto', textContent: title }), h('button', { type: 'button', className: 'btn-close', 'data-bs-dismiss': 'toast', ariaLabel: 'Close' })),
    h('div', { className: 'toast-body' }, ...body, acts.length ? h('div', { className: 'toast-acts' }, ...acts) : null));
  el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-atomic', 'true');
  box.append(el);
  el.addEventListener('hidden.bs.toast', () => el.remove());
  const t = new bootstrap.Toast(el, { autohide: !stay, delay: 12000 });
  t.show();
  return t;
}
const view = (route, text = 'View') => h('a', { className: 'btn btn-sm btn-success', href: route, textContent: text });
const line = (text, route) => h('p', { className: 'toast-line' }, route ? h('a', { href: route }, withMath(text)) : withMath(text));

/** Is the reader in the middle of something that loading the page again would spoil? */
const busy = () => FORMS.test(here()) || !!document.querySelector('.modal.show, .tour-layer, .tag-edit, .title-edit, .prose.commenting') || !!document.activeElement?.closest('input, textarea, select, .CodeMirror, [contenteditable="true"]');

/* ---- a new build ---- */
let fresh = null;
async function refresh() {
  kept.set(SEEN, { route: here(), y: scrollY, changes: news(fresh).slice(0, 5) });
  const tried = kept.get(TRIED);
  kept.set(TRIED, { build: fresh.build, times: tried?.build === fresh.build ? tried.times + 1 : 1 });
  // Browsers may hold on to scripts and styles for some minutes, so the new ones are fetched first.
  const parts = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(`${location.origin}/`) && /\.(js|css)(\?|$)/.test(u));
  await Promise.all([...new Set([...parts, location.href.split('#')[0]])].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
  location.reload();
}
/** What was published after the build this page came from. */
const news = (b) => { const at = mine.split(' ')[1], all = b?.changes ?? [], i = all.findIndex((c) => c.commit === at); return (i < 0 ? all.slice(0, 1) : all.slice(0, i)).filter((c) => c.title); };

function offer() {
  const tried = kept.get(TRIED);
  if (tried?.build === fresh.build && tried.times >= 5) return; // the new pages have not reached this reader yet: leave it to them
  if (!busy()) { refresh(); return; }
  if (!document.querySelector('.toast[data-key="build"]')) toast({ key: 'build', title: 'The site has been updated', stay: true, body: [h('p', { className: 'toast-line', textContent: 'This page will load again once you are done here.' })], acts: [button('Load it now', refresh, 'btn-success')] });
}

let timer = null, asking = false;
async function poll() {
  clearTimeout(timer);
  if (asking) return;
  asking = true;
  let on = true;
  try {
    const b = await published();
    if (!b) on = false; // a local preview
    else if (mine && b.build !== mine.split(' ')[0]) { if (fresh?.build !== b.build) outdated(); fresh = b; offer(); }
    if (on) await askGitHub();
  } catch { /* offline: try again later */ }
  asking = false;
  if (on && !document.hidden) timer = setTimeout(poll, pending().length || fresh ? OFTEN : SELDOM);
}

/* ---- what became of the issue ---- */
async function askGitHub(now = false) {
  const list = pending();
  if (!list.length || !repoUrl) return;
  let last = 0; try { last = Number(localStorage.getItem(ASKED)); } catch { /* ask */ }
  if (!now && Date.now() - last < ISSUES) return;
  try { localStorage.setItem(ASKED, String(Date.now())); } catch { /* fine */ }
  const since = new Date(Math.min(...list.map((p) => p.at)) - 6e4).toISOString();
  const r = await fetch(`${repoUrl.replace('https://github.com/', 'https://api.github.com/repos/')}/issues?state=all&per_page=100&since=${since}`, { headers: { accept: 'application/vnd.github+json' } });
  if (!r.ok) return;
  const issues = (await r.json()).filter((i) => !i.pull_request);
  for (const p of [...list]) {
    const i = issues.find((x) => x.body?.includes(`"id":"${p.id}"`));
    if (!i) continue;
    const no = i.state === 'closed' && i.state_reason !== 'completed', yes = i.state === 'closed' && !no;
    setIssue(p.id, { number: i.number, state: yes ? 'accepted' : 'open' });
    if (no) { await takeBack(p.id, 'declined'); toast({ key: p.id, title: 'Not accepted', stay: true, body: [line(p.title), h('p', { className: 'toast-line', textContent: 'The site is shown without it again.' })], acts: [h('a', { className: 'btn btn-sm btn-outline-primary', href: `${repoUrl}/issues/${i.number}`, target: '_blank', rel: 'noopener', textContent: 'See why on GitHub' })] }); }
    else if (yes && Date.now() - Date.parse(i.closed_at) > 36e5) await takeBack(p.id, 'published'); // long since on the site, and perhaps changed again
  }
  pill();
}

/* ---- the changes that wait ---- */
let waiting = null;
function pill() {
  const n = pending().length;
  if (!waiting) { waiting = h('button', { type: 'button', className: 'waiting-pill', onclick: showWaiting }); document.body.append(waiting); }
  waiting.hidden = !n; document.body.classList.toggle('has-waiting', !!n);
  waiting.textContent = `${n} ${n === 1 ? 'change' : 'changes'} not published yet`;
}
const stateOf = (p) => whyNot(p.id) ? `No longer fits the site, so it isn’t shown: ${whyNot(p.id)}` : p.issue?.state === 'accepted' ? 'Accepted. The site is being published.' : p.issue ? 'Waiting for the owner’s okay on GitHub.' : 'Shown only to you. If you haven’t submitted the issue on GitHub yet, open it again.';
function showWaiting() {
  const draw = () => {
    const list = pending();
    document.getElementById('info-body').replaceChildren(h('p', { textContent: 'You see these changes already. Everyone else sees them once they are published.' }), h('ul', { className: 'waiting-list' }, ...list.map((p) => h('li', {}, h('div', {}, line(p.title, whyNot(p.id) ? '' : p.route), h('p', { className: 'quiet', textContent: stateOf(p) })), h('div', { className: 'toast-acts' },
      h('a', { className: 'btn btn-sm btn-outline-primary', target: '_blank', rel: 'noopener', href: p.issue ? `${repoUrl}/issues/${p.issue.number}` : issueAddress(p) ?? `${repoUrl}/issues`, textContent: p.issue ? 'Open the issue' : 'Submit it on GitHub' }),
      button('Undo', async () => { await takeBack(p.id); if (pending().length) draw(); else bootstrap.Modal.getInstance(document.getElementById('info-modal'))?.hide(); }, 'btn-outline-danger'))))));
  };
  document.getElementById('info-title').textContent = 'Not published yet';
  draw();
  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal'));
  document.getElementById('info-body').onclick = (e) => { if (e.target.closest('a:not([target])')) modal.hide(); };
  modal.show();
  askGitHub(true).then(() => { if (document.querySelector('#info-modal.show .waiting-list')) draw(); }).catch(() => {});
}

const closed = async () => { for (let i = 0; i < 100 && document.querySelector('.modal.show, .modal-backdrop'); i++) await new Promise((r) => setTimeout(r, 40)); };

/** load() reads what the whole app shares, such as the names of topics. */
export async function initUpdates(load) {
  const again = async (y = scrollY) => { await reroute(); scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); };
  window.addEventListener('homey:changed', async ({ detail: { kind, change } }) => {
    pill();
    if (kind === 'added') {
      await closed(); await load();
      const { action } = change.meta, go = change.route && (FORMS.test(here()) || action === 'add-diagram');
      const gone = !change.route && (FORMS.test(here()) || here().replace(/@.*/, '') === change.meta.path?.replace(/^content\//, '#/read/').replace(/^rule_db\//, '#/rules/').replace(/^chase_db\//, '#/chases/').replace(/\.\w+$/, ''));
      if (go || gone) { const to = go ? change.route : { content: '#/', rule_db: '#/rules', chase_db: '#/chases' }[change.meta.path.split('/')[0]] ?? '#/'; if (here() === to) await again(); else { location.hash = to; await new Promise((r) => setTimeout(r, 60)); } } else await again();
      if (action === 'add-diagram') found(change.marks[0][0]);
      toast({ key: change.id, title: 'Changed here', body: [line(change.title), h('p', { className: 'toast-line', textContent: 'You see it now. Submit the issue in the GitHub tab, and everyone sees it once it is published.' })], acts: [...(change.route && here() !== change.route ? [view(change.route)] : []), button('Undo', () => takeBack(change.id))] });
      poll();
      return;
    }
    await load();
    if (kind === 'undone') document.querySelector(`.toast[data-key="${change.id}"]`)?.remove();
    if (busy() && !(kind === 'undone' && !FORMS.test(here()))) return;
    await closed();
    // The page itself may have been the change.
    if (/^(new|add)-/.test(change?.meta.action ?? '') && change.route && here() === change.route && !change.route.startsWith('#/diagrams')) location.hash = change.route.replace(/^(#\/(?:tags|rules|chases|categories|functors|adjunctions))\/.*/, '$1').replace(/^#\/read\/.*/, '#/'); else await again();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

  pill();
  const seen = kept.get(SEEN); kept.drop(SEEN);
  if (seen?.route === here() && seen.y) requestAnimationFrame(() => scrollTo(0, seen.y));
  for (const p of landed) toast({ key: p.id, title: 'Your change is published', stay: true, body: [line(p.title, p.route)], acts: p.route ? [view(p.route, 'See it')] : [] });
  const ids = new Set(landed.map((p) => p.id)), others = (seen?.changes ?? []).filter((c) => !c.id || !ids.has(c.id));
  if (others.length) toast({ key: 'news', title: 'The site has been updated', stay: true, body: others.map((c) => line(c.title, c.route)) });
  poll();
}
/** Brings a new diagram into view in the gallery. */
function found(path) {
  const el = document.querySelector(`[data-path="${path}"]`);
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('is-found'); }
}
