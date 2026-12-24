// Tutorial mode: walks through the site, opens the right page or dialog, and points at what to look at.
// The tutorials themselves are in tours.js. A step is
//   { go?: '#/route', open?: () => prepares the page, at?: selector or () => element, title, text,
//     need?: () => true once the visitor has done it, act?: () => does it for them }
import { here as route, reroute } from './nav.js';
import { h } from './propose.js';
import { TOURS } from './tours.js';
import { closeExercises } from './exercises.js';

const DONE = 'enjoymath.tours', KEPT = 'enjoymath.tour.kept';
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* lasts for this visit */ } return null; };
export const visible = (e) => { if (!e?.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let run = null; // { tour, at, timer, layer, ring, card, lost }

/* A practice draft is put aside first and brought back afterwards, even if the tab is closed half way. */
export function setAside(key) { store(KEPT, { key, value: localStorage.getItem(key) }); localStorage.removeItem(key); }
export function bringBack(drop = false) {
  const kept = store(KEPT);
  if (!kept) return;
  if (drop) { store(KEPT, null); return; } // the practice draft replaces it
  if (kept.value === null) localStorage.removeItem(kept.key); else localStorage.setItem(kept.key, kept.value);
  store(KEPT, null);
}
export function closeDialogs(except = null) {
  closeExercises();
  document.querySelectorAll('.modal.show, .offcanvas.show').forEach((m) => { if (m !== except && !m.matches(except ?? '#none')) (bootstrap.Modal.getInstance(m) ?? bootstrap.Offcanvas.getInstance(m))?.hide(); });
}

export function start(id) {
  if (run) stop();
  const tour = TOURS.find((t) => t.id === id);
  if (!tour) return;
  closeDialogs();
  if (tour.practice) {
    setAside(tour.practice);
    if (route() === tour.steps[0].go) reroute();
  }
  const ring = h('div', { className: 'tour-ring', hidden: true }), pointer = h('div', { className: 'tour-pointer', hidden: true, ariaHidden: 'true' });
  const card = h('div', { className: 'tour-card', role: 'dialog', ariaLabel: `Tutorial: ${tour.title}` });
  const layer = h('div', { className: 'tour-layer' }, ring, pointer, card);
  document.body.append(layer);
  run = { tour, at: -1, layer, ring, pointer, card, lost: 0 };
  document.addEventListener('keydown', onKey, true);
  run.timer = setInterval(follow, 90);
  show(0);
}
function stop(finished = false) {
  if (!run) return;
  clearInterval(run.timer);
  document.removeEventListener('keydown', onKey, true);
  run.layer.remove();
  const { tour } = run;
  run = null;
  if (finished) store(DONE, [...new Set([...(store(DONE) ?? []), tour.id])]);
  name();
  closeDialogs();
  if (tour.practice) { bringBack(); if (route() === tour.steps[0].go) reroute(); }
}
function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); } }

const target = (s) => { if (!s.at) return null; const e = typeof s.at === 'function' ? s.at() : [...document.querySelectorAll(s.at)].find(visible); return visible(e) ? e : null; };

async function prepare(s) {
  const mine = run;
  if (s.go && route() !== s.go) { closeDialogs(); location.hash = s.go; await wait(150); }
  for (let i = 0; i < 60 && run === mine; i++) { // pages load over the network
    if (run !== mine) return;
    if (s.open && !target(s)) { if (await s.open() === false) { await wait(150); continue; } }
    if (!s.at || target(s)) break;
    await wait(150);
  }
}

async function show(k) {
  const { tour } = run, s = tour.steps[k], mine = run;
  run.at = k; run.ready = false; run.lost = 0;
  const last = k === tour.steps.length - 1, b = (text, cls, onclick) => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick });
  const next = b(last ? 'Finish' : 'Next', 'btn-info', () => (last ? finish() : show(k + 1)));
  const demo = s.act ? b('Show me', 'btn-outline-primary', async () => { demo.disabled = true; try { await s.act(); } catch (e) { console.error(e); } if (s.need) await wait(300); else if (run === mine) show(k + 1); }) : null;
  if (s.need) { next.textContent = 'Skip this'; next.className = 'btn btn-sm btn-link'; }
  run.card.replaceChildren(
    h('div', { className: 'tour-top' }, h('span', { textContent: `${tour.title} · ${k + 1} of ${tour.steps.length}` }), h('button', { type: 'button', className: 'btn-close', ariaLabel: 'End the tutorial', onclick: () => stop() })),
    h('div', { className: 'tour-bar', ariaHidden: 'true' }, h('i', { style: `width:${((k + 1) / tour.steps.length) * 100}%` })),
    h('div', { ariaLive: 'polite' }, h('h3', { textContent: s.title }), ...s.text.split('\n\n').map((t) => h('p', { textContent: t })), s.need ? h('p', { className: 'tour-turn', textContent: 'Your turn' }) : null),
    h('p', { className: 'tour-lost', hidden: true }, 'This step is somewhere else now. ', h('button', { type: 'button', className: 'btn btn-link btn-sm', textContent: 'Take me there', onclick: () => show(k) })),
    h('div', { className: 'tour-acts' }, k ? b('Back', 'btn-link', () => show(k - 1)) : null, demo, next));
  run.card.classList.add('is-waiting');
  if (s.at !== '.ex-panel') closeExercises();
  await prepare(s);
  if (run !== mine || run.at !== k) return;
  const e = target(s);
  if (e) { const r = e.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 20 || r.left < 0 || r.right > innerWidth) e.scrollIntoView({ block: r.height > innerHeight * 0.6 ? 'start' : 'center', inline: 'center' }); }
  if (e && r0(e).top < 70 && !e.closest('.modal, .offcanvas, .site-bar')) window.scrollBy(0, r0(e).top - 90);
  run.ready = true;
  run.card.classList.remove('is-waiting');
  if (!s.need) next.focus({ preventScroll: true });
  follow();
}
const r0 = (e) => e.getBoundingClientRect();

function finish() {
  const { tour } = run;
  stop(true);
  chooser(`You finished “${tour.title}”.`);
}

/** Keeps the ring on the target, moves on once the visitor has done their part, and notices when they wander off. */
function follow() {
  if (!run) return;
  const s = run.tour.steps[run.at], { ring, pointer, card, layer } = run;
  // A dialog keeps the keyboard to itself, so the card has to live inside it.
  const home = [...document.querySelectorAll('.modal.show')].at(-1) ?? document.body;
  if (layer.parentElement !== home) home.append(layer);
  const e = target(s);
  if (run.ready && s.need?.()) { run.ready = false; const mine = run, at = run.at; setTimeout(() => { if (run === mine && run.at === at) (at + 1 < run.tour.steps.length ? show(at + 1) : finish()); }, 450); return; }
  run.lost = run.ready && s.at && !e ? run.lost + 1 : 0;
  card.querySelector('.tour-lost').hidden = run.lost < 12;
  ring.hidden = pointer.hidden = !e;
  const w = innerWidth, t = innerHeight, cw = card.offsetWidth, ch = card.offsetHeight, gap = 26;
  if (!e) { Object.assign(card.style, { left: `${(w - cw) / 2}px`, top: `${Math.max(12, (t - ch) / 2)}px` }); layer.classList.add('is-dim'); return; }
  layer.classList.remove('is-dim');
  const r = r0(e), pad = 6, box = { l: Math.max(4, r.left - pad), t: Math.max(4, r.top - pad), r: Math.min(w - 4, r.right + pad), b: Math.min(t - 4, r.bottom + pad) };
  Object.assign(ring.style, { left: `${box.l}px`, top: `${box.t}px`, width: `${Math.max(0, box.r - box.l)}px`, height: `${Math.max(0, box.b - box.t)}px` });
  const midX = (box.l + box.r) / 2, midY = (box.t + box.b) / 2, clampX = (x) => Math.max(12, Math.min(x, w - cw - 12)), clampY = (y) => Math.max(12, Math.min(y, t - ch - 12));
  // Whichever side has room; a large target gets the card in its lower right corner.
  const side = box.b + gap + ch < t - 8 ? 'below' : box.t - gap - ch > 8 ? 'above' : box.r + gap + cw < w - 8 ? 'right' : box.l - gap - cw > 8 ? 'left' : 'inside';
  const place = { below: [clampX(midX - cw / 2), box.b + gap], above: [clampX(midX - cw / 2), box.t - gap - ch], right: [box.r + gap, clampY(midY - ch / 2)], left: [box.l - gap - cw, clampY(midY - ch / 2)], inside: [clampX(box.r - cw - 16), w < 700 ? t - ch - 12 : clampY(box.b - ch - 16)] }[side];
  Object.assign(card.style, { left: `${place[0]}px`, top: `${place[1]}px` });
  pointer.hidden = side === 'inside';
  pointer.dataset.side = side;
  const px = Math.max(place[0] + 18, Math.min(midX, place[0] + cw - 18)), py = Math.max(place[1] + 18, Math.min(midY, place[1] + ch - 18));
  Object.assign(pointer.style, { left: `${{ right: box.r + gap / 2, left: box.l - gap / 2 }[side] ?? px}px`, top: `${{ below: box.b + gap / 2, above: box.t - gap / 2 }[side] ?? py}px` });
}

/* ---- choosing one ---- */
function chooser(note = '') {
  document.getElementById('tour-modal')?.remove();
  const done = store(DONE) ?? [], here = route();
  const item = (t) => h('button', { type: 'button', className: 'tour-item', onclick: () => { el.addEventListener('hidden.bs.modal', () => start(t.id), { once: true }); modal.hide(); } },
    h('b', { textContent: t.title }), h('span', { textContent: t.about }), h('small', { textContent: `${t.steps.length} steps${t.practice ? ' · hands-on' : ''}` }), done.includes(t.id) ? h('span', { className: 'cd-badge is-checked', textContent: 'Done' }) : null);
  const now = TOURS.filter((t) => t.page?.test(here)), rest = TOURS.filter((t) => !now.includes(t));
  const el = h('div', { className: 'modal', id: 'tour-modal', tabIndex: -1 }, h('div', { className: 'modal-dialog modal-lg modal-dialog-scrollable' }, h('div', { className: 'modal-content' },
    h('div', { className: 'modal-header' }, h('h2', { className: 'modal-title', id: 'tour-modal-title', textContent: 'Help' }), h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Close', onclick: () => modal.hide() })),
    h('div', { className: 'modal-body' }, note ? h('p', { className: 'tour-note', role: 'status', textContent: note }) : null, h('p', { textContent: 'Each one takes you to the right page and points at what to use. Nothing is sent or published. Press Esc to stop.' }),
      ...(now.length ? [h('h3', { textContent: 'For this page' }), h('div', { className: 'tour-list' }, ...now.map(item)), h('h3', { textContent: 'Everything else' })] : []), h('div', { className: 'tour-list' }, ...rest.map(item))))));
  el.setAttribute('aria-labelledby', 'tour-modal-title');
  document.body.append(el);
  const modal = new bootstrap.Modal(el);
  el.addEventListener('hidden.bs.modal', () => setTimeout(() => { modal.dispose(); el.remove(); }));
  modal.show();
}

/* ---- tutorial mode: the switch in the settings ---- */
const MODE = 'enjoymath.tutorial';
let offer = null;
/** While the mode is on, every page offers its own tutorial in the corner. */
function setMode(on) {
  store(MODE, on || null);
  document.getElementById('set-tutorial').checked = on;
  offer?.remove(); offer = null;
  if (!on) return;
  const label = h('button', { type: 'button', onclick: () => { const t = here(); if (t) start(t.id); else chooser(); } });
  offer = h('div', { className: 'tour-offer', role: 'group', ariaLabel: 'Tutorial mode' }, label, h('button', { type: 'button', textContent: '×', ariaLabel: 'Turn off tutorial mode', title: 'Turn off tutorial mode', onclick: () => setMode(false) }));
  document.body.append(offer);
  name();
}
const here = () => { const fit = TOURS.filter((t) => t.page?.test(route())), done = store(DONE) ?? []; return fit.find((t) => !done.includes(t.id)) ?? fit[0]; };
function name() { if (!offer) return; const t = here(); offer.firstChild.textContent = t ? `Tutorial: ${t.title}` : 'Choose a tutorial'; }

export function initTour() {
  bringBack();
  document.getElementById('set-tutorial').onchange = (e) => { setMode(e.target.checked); if (e.target.checked) { bootstrap.Dropdown.getInstance(document.querySelector('.settings-button'))?.hide(); chooser(); } };
  setMode(store(MODE) === true);
  window.addEventListener('routechange', name);
  document.addEventListener('click', (e) => { if (e.target.closest('[data-tour]')) { e.preventDefault(); bootstrap.Collapse.getInstance(document.getElementById('nav'))?.hide(); chooser(); } });
}
