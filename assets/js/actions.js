// What can be done with a diagram wherever it is shown: the "Actions" pop-up,
// the diagram clipboard, and "Take functorial image".
import { h } from './propose.js';
import { icon } from './icons.js';
import { badges, category, functors, tex } from './badges.js';
import { applies, display, fresh, image, imageMeta } from './functors.js';
import { embedCode, fromUrl, validate } from './qjson.js';
import { metaOf } from './categories.js';
import { roomy } from './draw.js';
import { hasCycle } from './cycles.js';
import { showPaths } from './equal.js';
import { openQuiver } from './quiver.js';
import { editInPlace, pencil } from './inplace.js';
import { showReferences } from './references.js';
import { commentOnDiagram, placeOf } from './comments.js';
import { writeAbout } from './remarks.js';

const el = (id) => document.getElementById(id);

/** Functors out of the diagram's own category first, then those that work anywhere. */
export const functorsFor = (slug) => { const c = category(slug); return functors().filter((f) => applies(f, c)).sort((a, b) => (b.domain === slug) - (a.domain === slug)); };
export const nameIn = (f, slug, q = null) => display(fresh(f, q), category(slug), category(f.domain));
export const imageOf = (q, meta, f) => ({ q: image(q, f, category(meta.category), category(f.domain)), meta: imageMeta(meta, f, category(meta.category)) });

/** A button in the corner of a picture; hovering or focusing it shows the action badges. */
export function actions(q, meta, { pathsOnly = false, home = null } = {}) {
  if (home) { const both = document.createDocumentFragment(); const acts = actions(q, meta); acts.querySelector('.act-pop').append(h('button', { type: 'button', className: 'act-badge', textContent: 'Comment', onclick: () => commentOnDiagram(home, q, meta) }), h('button', { type: 'button', className: 'act-badge', textContent: 'Add a remark', onclick: (e) => { const [path, at] = placeOf(home, e.currentTarget); location.hash = writeAbout(path, at); } })); acts.openIt = () => editInPlace(home); both.append(pencil(home), acts); return both; }
  const act = (label, onclick, cls = '') => h('button', { type: 'button', className: `act-badge ${cls}`, textContent: label, onclick: (e) => { onclick(e.currentTarget); } });
  const paths = meta.commutes && !hasCycle(q) ? act('Equal paths', (b) => { const box = b.closest('.cd-actions'); showPaths(q, box.parentElement, box.querySelector('.act-open')); }) : null;
  if (pathsOnly && !paths) return null;
  if (pathsOnly) return h('div', { className: 'cd-actions' }, h('button', { type: 'button', className: 'act-open', ariaLabel: 'Actions for this diagram', title: 'Actions', innerHTML: icon('more') }), h('div', { className: 'act-pop' }, paths));
  const all = h('div', { className: 'cd-actions' },
    h('button', { type: 'button', className: 'act-open', ariaLabel: 'Actions for this diagram', title: 'Actions', innerHTML: icon('more') }),
    h('div', { className: 'act-pop' },
      functorsFor(meta.category).length ? act('Take functorial image', () => openImage(q, meta), 'is-main') : null,
      act('References', () => showReferences(q, meta)),
      paths,
      act('Open in editor', () => openQuiver({ diagram: q, meta })),
      act('Copy', (b) => { copyDiagram(q, meta); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); })));
  all.openIt = () => openQuiver({ diagram: q, meta });
  return all;
}
/** Wraps a picture so the pop-up is not cut off by its scroll box. */
export const withActions = (pic, q, meta, home = null) => h('div', { className: 'pic-wrap' }, pic, actions(q, meta, { home }));

/* ---- clipboard ---- */
let held = null, spent = '';
export function copyDiagram(q, meta) {
  held = { q, meta: { commutes: meta.commutes, category: meta.category, ...(meta.name && { name: meta.name }) }, text: embedCode(q, meta) };
  spent = '';
  navigator.clipboard?.writeText(held.text).catch(() => { /* still held here */ });
}
function parse(text) {
  let q = fromUrl(text);
  if (!q) try { q = validate(JSON.parse(text)); } catch { return null; }
  return { q, meta: metaOf(text), text };
}
/** A diagram waiting to be pasted, or null. */
export const waiting = () => (held && held.text !== spent ? held : null);
export const usedUp = () => { spent = held?.text ?? ''; };
/** Looks at the system clipboard. Unless asked to, only when the browser lets us without a prompt. */
export async function lookAtClipboard(ask = false) {
  try {
    if (!ask && (await navigator.permissions.query({ name: 'clipboard-read' })).state !== 'granted') return waiting();
    const found = parse(await navigator.clipboard.readText());
    if (found && found.text !== held?.text) { held = found; if (!ask && found.text === spent) return null; }
    if (found && ask) spent = '';
  } catch { /* not readable: keep what was copied on this site */ }
  return waiting();
}

/* ---- functorial image ---- */
let now = null;
const picture = (q, meta, title) => h('div', { className: 'pair-side' }, h('p', { className: 'quiet', textContent: title }), h('div', { className: 'match-pic' }, roomy(q, 430, meta.commutes)), badges(meta, { link: false, q }));

/** opts: insertBoth(slug) and openImage(q, meta) and cancelled(), given by the diagram editor. */
export function openImage(q, meta, opts = {}) {
  const list = functorsFor(meta.category);
  now = { q, meta, opts, acted: false, f: list.find((f) => f.slug === opts.functor) ?? list[0] };
  if (!now.f) return;
  el('functor-menu').replaceChildren(...list.map((f) => h('li', {}, h('button', { type: 'button', className: 'dropdown-item', onclick: () => { now.f = f; showImage(); } }, tex(nameIn(f, meta.category, q)), h('span', { textContent: f.name })))),
    h('li', {}, h('hr', { className: 'dropdown-divider' })), h('li', {}, h('a', { className: 'dropdown-item more', href: '#/functors', textContent: 'All functors…', onclick: () => leave(() => {}) })));
  document.querySelector('[data-img="both"]').hidden = !opts.insertBoth;
  document.querySelector('[data-img="copy"]').textContent = 'Copy image';
  showImage();
  bootstrap.Modal.getOrCreateInstance(el('functor-modal')).show();
}
function showImage() {
  const { q, meta, f } = now, img = imageOf(q, meta, f);
  now.img = img;
  el('functor-button').replaceChildren(tex(nameIn(f, meta.category, q)));
  el('functor-about').replaceChildren(f.variance === 'contravariant' ? 'Contravariant: every arrow turns round. ' : '', h('a', { href: `#/functors/${f.slug}`, textContent: f.name, onclick: () => leave(() => {}) }));
  el('functor-body').replaceChildren(picture(q, meta, 'Diagram'), h('div', { className: 'pair-arrow' }, tex(`\\xrightarrow{\\;${nameIn(f, meta.category, q)}\\;}`)), picture(img.q, img.meta, 'Its image'));
}
function leave(next) {
  now.acted = true;
  const m = el('functor-modal');
  m.addEventListener('hidden.bs.modal', next, { once: true });
  bootstrap.Modal.getInstance(m).hide();
}
export function initActions() {
  // Double-clicking a diagram opens it, for editing in its place where it has one.
  document.addEventListener('dblclick', (e) => {
    if (e.target.closest('.cd-actions, .act-edit, .paths-panel, a, .step-tools')) return;
    const open = e.target.closest('.pic-wrap, .stage-pic, .cd-box')?.querySelector(':scope > .cd-actions')?.openIt;
    if (open) { getSelection()?.removeAllRanges(); open(); }
  });
  el('functor-modal').addEventListener('hidden.bs.modal', () => { if (!now.acted) now.opts.cancelled?.(); });
  const on = {
    both: () => { const { f, opts } = now; leave(() => opts.insertBoth(f.slug)); },
    open: () => { const { img, opts } = now; leave(() => (opts.openImage ? opts.openImage(img.q, img.meta) : openQuiver({ diagram: img.q, meta: img.meta }))); },
    copy: (b) => { copyDiagram(now.img.q, now.img.meta); b.textContent = 'Copied'; },
  };
  el('functor-modal').addEventListener('click', (e) => { const b = e.target.closest('[data-img]'); if (b) on[b.dataset.img](b); });
}

/** Two pictures and the functor between them, for pages about functors. */
export function pairView(q, meta, f) {
  const img = imageOf(q, meta, f);
  const side = (d, m) => h('div', { className: 'pair-side' }, withActions(h('div', { className: 'match-pic' }, roomy(d, 430, m.commutes)), d, m), badges(m, { q: d }));
  return h('div', { className: 'pair' }, side(q, meta), h('div', { className: 'pair-arrow' }, tex(`\\xrightarrow{\\;${nameIn(f, meta.category, q)}\\;}`)), side(img.q, img.meta));
}
