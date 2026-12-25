// Messages about changes, and keeping the page up to date. Asks for the build number (build.json) every now and then,
// loads the page again when the site has been published anew, and says what is new. Messages are Bootstrap toasts.
import { h, repoUrl, sendByHand } from './propose.js';
import { landed, outdated, pending, published, takeBack, update, whyNot } from './source.js';
import { account, canSignIn, signIn, signOut, useToken } from './github.js';
import { flush, isSending, issueOf, issuesFor, undo, unsent } from './outbox.js';
import { CAT } from './icons.js';
import { withMath } from './badges.js';
import { here, reroute } from './nav.js';
import { isTalk } from './format.js';

const OFTEN = 20e3, SELDOM = 120e3, ISSUES = () => (account() ? 40e3 : 180e3); // GitHub answers 60 questions an hour without an account
const mine = document.querySelector('meta[name="quiverdc-build"]')?.content ?? '';
const SEEN = 'quiverdc.updated', TRIED = 'quiverdc.tried', ASKED = 'quiverdc.asked';
const kept = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fine */ } }, drop: (k) => { try { sessionStorage.removeItem(k); } catch { /* fine */ } } };
const button = (text, onclick, cls = 'btn-outline-primary') => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick });
const FORMS = /^#\/(new|edit|new-rule|edit-rule|prove)(\/|$)/;

/** A Bootstrap toast. One with the same key takes the place of the last. */
let box = null;
export function toast({ key, title, body = [], acts = [], stay = false }) {
  if (!box) { box = h('div', { className: 'toast-container position-fixed bottom-0 start-0 p-3 quiverdc-toasts' }); document.body.append(box); }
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
const busy = () => isSending() || FORMS.test(here()) || !!document.querySelector('.modal.show, .tour-layer, .tag-edit, .title-edit, .prose.commenting') || !!document.activeElement?.closest('input, textarea, select, .CodeMirror, [contenteditable="true"]');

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
    if (on) { await post(); await askGitHub(); }
  } catch { /* offline: try again later */ }
  asking = false;
  if (on && !document.hidden) timer = setTimeout(poll, pending().length || fresh ? OFTEN : SELDOM);
}

/* ---- what became of the issue ---- */
async function askGitHub(now = false) {
  const list = pending();
  if (!list.length || !repoUrl) return;
  let last = 0; try { last = Number(localStorage.getItem(ASKED)); } catch { /* ask */ }
  if (!now && Date.now() - last < ISSUES()) return;
  try { localStorage.setItem(ASKED, String(Date.now())); } catch { /* fine */ }
  const find = await issuesFor(list);
  for (const p of [...list]) {
    const i = find(p);
    if (!i) continue;
    const no = i.state === 'closed' && i.state_reason !== 'completed', yes = i.state === 'closed' && !no;
    if (isTalk(p.meta)) { await takeBack(p.id, 'sent'); continue; }
    update(p.id, { issue: { number: i.number, state: yes ? 'accepted' : 'open' }, problem: undefined });
    if (no) { await takeBack(p.id, 'declined'); toast({ key: p.id, title: 'Not accepted', stay: true, body: [line(p.title), h('p', { className: 'toast-line', textContent: 'The site is shown without it again.' })], acts: [cat(`${repoUrl}/issues/${i.number}`, 'See why on GitHub')] }); }
    else if (yes && Date.now() - Date.parse(i.closed_at) > 36e5) await takeBack(p.id, 'published'); // long since on the site, and perhaps changed again
  }
  pill();
}

/* ---- the changes that wait ---- */
/** GitHub is kept out of sight, except behind its mark. to: an address, or what to do. */
const cat = (to, label) => (typeof to === 'string' ? h('a', { className: 'cat-link', href: to, target: '_blank', rel: 'noopener', title: label, ariaLabel: label, innerHTML: CAT }) : h('button', { type: 'button', className: 'cat-link', title: label, ariaLabel: label, innerHTML: CAT, onclick: to }));
const byHand = (p) => {
  if (p.meta.action === 'reply') { navigator.clipboard?.writeText(p.note).catch(() => {}); window.open(`${repoUrl}/issues/${p.meta.issue}#new_comment_field`, '_blank', 'noopener'); takeBack(p.id, 'sent').then(pill); return; }
  update(p.id, { tried: true }); sendByHand(issueOf(p)); };
const catOf = (p) => (p.issue ? cat(`${repoUrl}/issues/${p.issue.number}`, 'See it on GitHub') : account() || canSignIn ? null : cat(() => byHand(p), 'Send it on GitHub'));

const many = (list) => { const talk = list.every((p) => isTalk(p.meta)); return `${list.length} ${talk ? 'comment' : 'change'}${list.length === 1 ? '' : 's'}`; };
/** One line on how things stand, the most pressing first. */
function status(list) {
  const left = list.filter(unsent), bad = list.filter((p) => p.problem || whyNot(p.id));
  if (isSending() && left.some((p) => !p.problem)) return `Sending ${many(left)}…`;
  if (bad.length) return `${many(bad)} couldn’t be sent`;
  if (left.length) return !account() ? (canSignIn ? `Sign in to send ${many(left)}` : `${many(left)} not sent yet`) : navigator.onLine ? `Sending ${many(left)}…` : `${many(left)} will be sent when you’re online`;
  const yes = list.filter((p) => p.issue.state === 'accepted');
  return yes.length ? `Publishing ${many(yes)}…` : `${many(list)} waiting for approval`;
}
let waiting = null, said = null;
function pill() {
  const list = pending();
  if (!waiting) { said = h('button', { type: 'button', className: 'waiting-text', onclick: showWaiting }); said.setAttribute('aria-live', 'polite'); waiting = h('div', { className: 'waiting-pill' }); document.body.append(waiting); }
  waiting.hidden = !list.length; document.body.classList.toggle('has-waiting', !!list.length);
  if (!list.length) return;
  const text = status(list), out = list.filter((p) => p.issue);
  if (said.dataset.text !== text) { said.dataset.text = text; said.replaceChildren(/…$/.test(text) ? h('span', { className: 'spinner-border spinner-border-sm', ariaHidden: 'true' }) : '', text); }
  waiting.replaceChildren(said, (out.length > 1 ? cat(`${repoUrl}/issues?${new URLSearchParams({ q: 'is:issue author:@me sort:created-desc' })}`, 'See them on GitHub') : catOf(out[0] ?? list[0])) ?? '');
}
const post = () => flush(pill, (p) => { toast({ key: p.id, title: 'Comment sent', body: [line(p.title)] }); if (here() === `#/proposal/${p.meta.issue}`) reroute(); });

const stateOf = (p) => whyNot(p.id) ? `No longer fits the site, so it isn’t shown: ${whyNot(p.id)}` : p.problem ? `Not sent. ${p.problem}` : p.issue?.state === 'accepted' ? 'Approved. The site is being published.' : p.issue ? 'Waiting for the owner’s approval.' : account() ? 'Being sent.' : canSignIn ? 'Will be sent when you have signed in.' : 'Not sent yet.';
async function takeAway(id) {
  try { await undo(id); return true; } catch (e) { toast({ key: `undo-${id}`, title: 'Couldn’t undo that', body: [h('p', { className: 'toast-line', textContent: e.status === 401 ? 'Sign in first, so that the proposal can be withdrawn too.' : e.message })] }); pill(); return false; }
}
/** Who the changes are sent as, or how to say so. */
function who(draw) {
  const a = account();
  if (a) return h('p', { className: 'quiet' }, `Sent as ${a.login}. `, h('button', { type: 'button', className: 'btn btn-link btn-sm p-0 align-baseline', textContent: 'Sign out', onclick: () => { signOut(); draw(); } }));
  const field = h('input', { type: 'password', className: 'form-control form-control-sm', autocomplete: 'off', placeholder: 'github_pat_…', ariaLabel: 'GitHub token' }), say = h('p', { className: 'text-danger-emphasis mb-0', role: 'alert' });
  const connect = async (e) => { e.preventDefault(); if (!field.value.trim()) return; try { await useToken(field.value.trim()); draw(); } catch (x) { say.textContent = x.status === 401 ? 'GitHub does not know this token.' : x.message; } };
  return h('div', { className: 'sign-in' }, canSignIn ? h('p', {}, 'Sign in once, and your changes are sent by themselves from then on. ', button('Sign in with GitHub', signIn, 'btn-success')) : null,
    h('details', {}, h('summary', { textContent: 'Site owner? Connect with a token' }), h('form', { onsubmit: connect }, h('p', { className: 'form-text' }, 'Make a ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new?name=QuiverDC&issues=write', target: '_blank', rel: 'noopener', textContent: 'fine-grained token' }), ' for this repository only, with “Issues: Read and write”. It stays in this browser and is sent only to GitHub.'), h('div', { className: 'd-flex gap-2' }, field, h('button', { type: 'submit', className: 'btn btn-sm btn-success', textContent: 'Connect' })), say)));
}
let drawWaiting = null;
function showWaiting() {
  const body = document.getElementById('info-body'), el = document.getElementById('info-modal'), modal = bootstrap.Modal.getOrCreateInstance(el);
  const draw = drawWaiting = () => {
    const list = pending();
    body.replaceChildren(h('p', { textContent: 'You see these changes already. Everyone else sees them once they are approved and published.' }), h('ul', { className: 'waiting-list' }, ...list.map((p) => h('li', {}, h('div', {}, line(p.title, whyNot(p.id) ? '' : p.route), h('p', { className: 'quiet', textContent: stateOf(p) })), h('div', { className: 'toast-acts' },
      p.problem ? button('Try again', () => { update(p.id, { problem: undefined }); post().then(draw); draw(); }, 'btn-success') : null,
      p.issue?.state === 'accepted' ? null : button('Undo', async (e) => { e.currentTarget.disabled = true; await takeAway(p.id); if (pending().length) draw(); else modal.hide(); }, 'btn-outline-danger'), catOf(p))))), who(draw));
  };
  document.getElementById('info-title').textContent = 'Your changes';
  draw();
  body.onclick = (e) => { if (e.target.closest('a:not([target])')) modal.hide(); };
  el.addEventListener('hidden.bs.modal', () => { drawWaiting = null; }, { once: true });
  document.querySelectorAll('.quiverdc-toasts .toast').forEach((t) => bootstrap.Toast.getInstance(t)?.hide()); // they would cover the list
  modal.show();
  askGitHub(true).then(() => drawWaiting?.()).catch(() => {});
}

const closed = async () => { for (let i = 0; i < 100 && document.querySelector('.modal.show, .modal-backdrop'); i++) await new Promise((r) => setTimeout(r, 40)); };

/** Said until the reader has signed in. */
const unsentNote = (p) => ({ key: p.id, title: 'One step left', stay: true, body: [line(p.title), h('p', { className: 'toast-line' }, canSignIn ? 'Sign in with GitHub once. This change and all later ones are then sent by themselves.' : 'To send it, press the GitHub cat below.')], acts: [canSignIn ? button('Sign in with GitHub', signIn, 'btn-success') : null, button('Undo', () => takeAway(p.id))].filter(Boolean) });

/** load() reads what the whole app shares, such as the names of topics. */
export async function initUpdates(load) {
  const again = async (y = scrollY) => { await reroute(); scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); };
  window.addEventListener('quiverdc:changed', async ({ detail: { kind, change } }) => {
    pill();
    if (kind === 'sent' || kind === 'status') { drawWaiting?.(); return; }
    if (kind === 'added') {
      post(); // meanwhile
      await closed();
      if (isTalk(change.meta)) { if (!account()) toast(unsentNote(change)); return; }
      await load();
      const { action } = change.meta, go = change.route && (FORMS.test(here()) || action === 'add-diagram');
      const gone = !change.route && (FORMS.test(here()) || action.startsWith('delete-') && here().replace(/@.*/, '') === change.meta.path?.replace(/^content\//, '#/read/').replace(/^rule_db\//, '#/rules/').replace(/^chase_db\//, '#/chases/').replace(/\.\w+$/, ''));
      if (go || gone) { const to = go ? change.route : { content: '#/', rule_db: '#/rules', chase_db: '#/chases' }[change.meta.path.split('/')[0]] ?? '#/'; if (here() === to) await again(); else { location.hash = to; await new Promise((r) => setTimeout(r, 60)); } } else await again();
      if (action === 'add-diagram' && change.marks.length) found(change.marks[0][0]);
      toast(account() ? { key: change.id, title: 'Saved', body: [line(change.title)], acts: [...(change.route && here() !== change.route ? [view(change.route)] : []), button('Undo', () => takeAway(change.id))] } : unsentNote(change));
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
  window.addEventListener('quiverdc:account', () => {
    if (account()) document.querySelectorAll('.toast').forEach((t) => { if (pending().some((p) => p.id === t.dataset.key)) bootstrap.Toast.getInstance(t)?.hide(); });
    pill(); drawWaiting?.(); post().then(() => drawWaiting?.());
  });
  window.addEventListener('online', () => { pill(); post(); }); window.addEventListener('offline', pill);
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
