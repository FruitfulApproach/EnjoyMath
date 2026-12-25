// The pop-up Quiver editor: search the database by shape, reuse a recent sketch,
// propose a new diagram, or insert one into the page being written.
import { siteFetch } from './source.js';
import { lifted, mapped, take } from './elements.js';
import { blank, joinElements, splitElements } from './labels.js';
import { here } from './nav.js';
import { tagRow } from './tagging.js';
import { canonicalKey, describeKey } from './canon.js';
import { encode, fromUrl, validate } from './qjson.js';
import { DEFAULT, NAME_MAX, diagramName } from './categories.js';
import { icon } from './icons.js';
import { editInPlace, pencil } from './inplace.js';
import { showReferences } from './references.js';
import { remarkLinks } from './remarks.js';
import { hasCycle, onCycle, CYCLE_NOTE } from './cycles.js';
import { badges, categories, category, categoryBadge, categoryPicker, commutesSwitch, tex } from './badges.js';
import { draw, fitted } from './draw.js';
import { theme, onTheme } from './theme.js';
import { slugify } from './format.js';
import { functorsFor, openImage, withActions } from './actions.js';
import { credit } from './credits.js';
import { h, propose, noteField, noteValue } from './propose.js';

const el = (id) => document.getElementById(id);
const RECENT = 'quiverdc.sketches';
let onInsert = null;
let withPair = false; // whether a diagram can go in together with its image
let only = false; // remove-only: nothing can be added or changed
let editing = null; // {where, save}: the open diagram is on the site already, and saving changes it there
let place = null; // where in the page being written the diagram goes
let valid = []; // categories the open diagram is known to be valid in
const meta = { ...DEFAULT }; // badges of the open diagram
let commutes; // the switch
let pending = null; // set while the visitor is choosing on the Categories page

export const titleOf = (file) => { const s = file.split('/').pop().replace(/\.json$/, '').replaceAll('-', ' '); return s[0].toUpperCase() + s.slice(1); };
export const getJson = async (path) => { const r = await siteFetch(path, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
const say = (t) => { el('quiver-status').textContent = t; };

const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]').map((r) => (Array.isArray(r) ? { q: r, meta: { ...DEFAULT } } : r)); } catch { return []; } };
function remember(q) {
  const code = JSON.stringify(q);
  try { localStorage.setItem(RECENT, JSON.stringify([{ q, meta: { ...meta } }, ...recent().filter((r) => JSON.stringify(r.q) !== code)].slice(0, 12))); } catch { /* full or blocked */ }
  showRecent();
}
/** The name of the diagram: a line of text with a pencil, which turns into a field with Save and Cancel. */
let naming = null;
function showName(open = false) {
  const slot = el('name-slot'), name = meta.name || '';
  naming = null;
  if (!open) {
    slot.replaceChildren(h('button', { type: 'button', className: 'name-text', title: 'Edit the name', onclick: () => showName(true) }, h('span', { className: name ? '' : 'is-blank', textContent: name || 'Untitled diagram' }), h('span', { className: 'name-pen', innerHTML: icon('edit') })));
    slot.firstChild.setAttribute('aria-label', `Name: ${name || 'none yet'}. Edit it`);
    return;
  }
  const field = h('input', { className: 'form-control', value: name, maxLength: NAME_MAX, autocomplete: 'off', placeholder: 'Name of the diagram', ariaLabel: 'Name of the diagram' });
  const done = (keep) => { if (keep) meta.name = diagramName(field.value) ?? ''; showName(); slot.firstChild.focus(); };
  naming = () => { meta.name = diagramName(field.value) ?? ''; showName(); };
  field.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(true); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
  slot.replaceChildren(field, h('button', { type: 'button', className: 'btn btn-sm btn-success', textContent: 'Save', onclick: () => done(true) }), h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: 'Cancel', onclick: () => done(false) }));
  field.focus(); field.select();
}
function showRecent() {
  const list = recent();
  el('recent').replaceChildren(...(list.length ? list.map(({ q, meta: m }, i) =>
    h('button', { type: 'button', className: 'sketch', ariaLabel: `Open recent sketch ${i + 1}, ${describeKey(canonicalKey(q))}`, onclick: () => load(q, m) }, thumb(q, m.commutes), badges(m, { link: false, short: true })))
    : [h('p', { className: 'quiet', textContent: 'Diagrams you search for or insert are kept here.' })]));
}
/** A label-free drawing scaled to a fixed tile. */
export function thumb(q, commutes = false) {
  const d = draw(q, { cell: 40, labels: false, commutes });
  const w = parseFloat(d.style.width), ht = parseFloat(d.style.height);
  const k = Math.min(1, 96 / w, 64 / ht);
  Object.assign(d.firstChild.style, { width: `${w * k}px`, height: `${ht * k}px` });
  Object.assign(d.style, { width: `${w * k}px`, height: `${ht * k}px` });
  return d;
}

function load(q, m = null, cats = []) {
  valid = cats;
  // While a diagram is edited in place it keeps its name, whatever is loaded into the drawing.
  setMeta({ ...DEFAULT, ...(q ? m : { category: meta.category }), name: editing ? meta.name : (q && m?.name) || '' });
  const f = el('quiver-frame');
  // A fresh address each time, so Quiver starts clean instead of merging histories.
  f.src = `quiver/index.html?t=${Date.now()}#theme=${theme()}${only ? '&only=remove' : ''}${q ? `&q=${encode(q)}` : ''}`;
}
/** Categories of the proof at hand: the menu offers them too. */
let around = [];
export const offerCategories = (slugs) => { around = [...new Set([...around, ...slugs])]; };
window.addEventListener('routechange', () => { around = []; });
function setMeta(m) {
  Object.assign(meta, { commutes: m.commutes, category: m.category, name: m.name ?? meta.name ?? '' });
  showName();
  if (commutes) commutes.value = meta.commutes;
  const c = category(meta.category);
  el('category-button').replaceChildren(categoryBadge(meta.category, { link: false }));
  const item = (x) => h('li', {}, h('button', { type: 'button', 'data-category': x.slug, className: `dropdown-item${x.slug === c.slug ? ' active' : ''}`, onclick: () => setMeta({ ...meta, category: x.slug }) }, tex(x.name), h('span', { textContent: x.structure })));
  const popular = categories().filter((x) => (x.popular || around.includes(x.slug)) && !valid.includes(x.slug));
  if (!valid.includes(c.slug) && !popular.includes(c)) popular.unshift(c);
  el('category-menu').replaceChildren(
    ...(valid.length ? [h('li', {}, h('h6', { className: 'dropdown-header', textContent: 'Listed as valid for this diagram' })), ...valid.map((s) => item(category(s))), h('li', {}, h('hr', { className: 'dropdown-divider' }))] : []),
    ...popular.map(item), h('li', {}, h('hr', { className: 'dropdown-divider' })),
    h('li', {}, h('button', { type: 'button', className: 'dropdown-item more', textContent: 'More…', onclick: chooseElsewhere })));
}

// "More…" leaves for the Categories page and comes back with everything in place.
function chooseElsewhere() {
  const q = sketch();
  naming?.();
  pending = { hash: here(), q, meta: { ...meta }, valid, edit: editing, place, inserting: !!onInsert, pair: withPair };
  hideThen(() => { location.hash = '#/categories'; });
}
export const choosing = () => pending;
export function choose(slug) {
  const p = pending;
  pending = null;
  if (slug) p.meta.category = slug;
  resume = p;
  location.hash = p.hash;
}
let resume = null;
/** Called once a view is up. An editor passes its own way to insert. */
export function resumeQuiver(insertAt = null) {
  const p = resume;
  if (!p || (p.inserting && !insertAt)) return;
  resume = null;
  openQuiver({ diagram: p.q, meta: p.meta, valid: p.valid, place: p.place, pair: p.pair, edit: p.edit, insert: p.inserting ? (q, m, f) => insertAt(p.place, q, m, f) : null });
}

function sketch() {
  const read = el('quiver-frame').contentWindow?.quiverdcDiagram;
  if (!read) { say('The editor is still loading.'); return null; }
  const q = fromUrl(read());
  return q;
}
function drawn() {
  const q = sketch();
  if (!q && el('quiver-frame').contentWindow?.quiverdcDiagram) say('Draw something first.');
  return q;
}

export function openQuiver({ diagram = null, meta: m = null, valid: cats = [], insert = null, place: at = null, pair = false, removeOnly = null, edit = null } = {}) {
  const was = only || !!editing;
  editing = edit;
  if (edit) meta.name = m?.name ?? '';
  only = !!removeOnly;
  el('quiver-modal').classList.toggle('is-remove-only', only);
  commutes.el.querySelector('input').disabled = el('category-button').disabled = only;
  document.querySelector('[data-act="insert-diagram"]').textContent = only ? 'Done' : 'Insert diagram';
  document.querySelector('[data-act="save-diagram"]').hidden = !edit;
  document.querySelector('[data-act="add-diagram"]').textContent = edit ? 'Add as a new diagram…' : 'Add to database…';
  document.querySelector('[data-act="delete-diagram"]').hidden = !edit?.remove;
  el('name-slot').hidden = only && !edit;
  onInsert = insert;
  withPair = pair;
  place = at;
  el('quiver-title').textContent = edit ? `Edit ${edit.where}` : only ? removeOnly : insert ? 'Insert a diagram' : 'Search by diagram';
  document.querySelector('[data-act="insert-diagram"]').hidden = !insert;
  document.querySelector('[data-act="run-search"]').className = `btn btn-${insert || edit ? 'outline-primary' : 'primary'}`;
  say(only ? 'Drag objects, arrows or labels to move them. Click one and press Delete to remove it.' : 'Drag to draw an arrow. Double-click for an object.');
  showRecent();
  if (diagram || insert || was || !el('quiver-frame').getAttribute('src')) load(diagram, m, cats);
  bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show();
}

async function runSearch(q) {
  if (!q) return;
  const key = canonicalKey(q);
  remember(q);
  const box = el('results');
  box.replaceChildren(h('p', { className: 'quiet', textContent: 'Searching…' }));
  let files;
  try { files = await getJson(`cd_db/${key}/index.json`); } catch { box.replaceChildren(h('p', { textContent: 'The database could not be reached. Try again.' })); return; }
  say(files ? `${files.length} ${files.length === 1 ? 'match' : 'matches'}.` : 'No matches.');
  if (!files) {
    box.replaceChildren(h('p', { textContent: 'No diagram of this shape yet. “Add to database” proposes this one.' }));
    return;
  }
  box.replaceChildren(...await Promise.all(files.map((f) => card(key, f))));
  box.scrollIntoView({ block: 'nearest' });
}

/** One stored diagram with its actions. */
export async function card(key, { file, name, commutes: on, categories: cats, tags }, { inPage = false } = {}) {
  const path = `cd_db/${key}/${file}`, title = name ?? titleOf(path), stored = { commutes: on, categories: cats, name: title };
  // Keep the category already chosen if the diagram is valid there.
  const pick = () => ({ commutes: on, category: cats.includes(meta.category) ? meta.category : cats[0], name: title });
  const art = h('article', { className: 'match' });
  try {
    const q = validate(await getJson(path)), pic = h('div', { className: 'match-pic' }, fitted(q, on)), home = { db: path };
    // Among search results a diagram opens in the editor that is already there. While writing a page it can go straight in.
    const open = () => (onInsert ? load(q, pick(), cats) : editInPlace(home));
    art.append(
      inPage ? withActions(pic, q, pick(), home) : h('div', { className: 'pic-wrap', title: 'Double-click to open', ondblclick: open }, pic, onInsert ? null : pencil(home)),
      h('h4', { textContent: title }),
      badges({ ...stored, name: '' }, { q }),
      tagRow(tags, { path, name: title, details: { commutes: on, categories: cats, q } }),
      remarkLinks(path) ?? '',
      credit(path) ?? '',
      !inPage && onInsert ? h('button', { type: 'button', className: 'btn btn-sm btn-success mt-2', textContent: 'Insert', onclick: () => finishInsert(q, pick()) }) : '');
  } catch { art.append(h('p', { textContent: `${title} could not be read.` })); }
  return art;
}

export function proposeDelete(path, q, stored) {
  hideThen(() => propose({
    title: `Delete “${stored.name}”?`,
    body: [h('div', { className: 'match-pic' }, draw(q, stored)), badges(stored, { link: false, q }), noteField('Why should it go? (optional)')],
    build: () => ({ meta: { action: 'delete-diagram', path }, note: noteValue() }),
  }));
}

export function proposeAdd(q) {
  const on = commutesSwitch(meta.commutes), cats = categoryPicker([...new Set([meta.category, ...valid])]);
  const name = h('input', { id: 'diagram-name', className: 'form-control', maxLength: 60, autocomplete: 'off', value: (meta.name ?? '').slice(0, 60) });
  hideThen(() => propose({
    title: 'Add this diagram to the database',
    body: [h('div', { className: 'match-pic mb-3' }, draw(q)),
      h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: 'diagram-name', textContent: 'Name' }), name), on.el, cats.el, noteField()],
    build: () => (!cats.value.length ? 'Tick at least one category.' : on.value && hasCycle(q) ? CYCLE_NOTE : slugify(name.value) ? { meta: { action: 'add-diagram', name: name.value.trim(), commutes: on.value, categories: cats.value }, blocks: { diagram: JSON.stringify(q) }, note: noteValue() } : 'Give the diagram a name.'),
  }));
}

// Bootstrap shows one modal at a time.
function hideThen(next) {
  const m = el('quiver-modal');
  if (!m.classList.contains('show')) return next();
  m.addEventListener('hidden.bs.modal', next, { once: true });
  bootstrap.Modal.getInstance(m).hide();
}
/** From the editor to the dialog that proposes the change. Closing that dialog comes back to the drawing. */
function saveInPlace(q) {
  naming?.();
  remember(q);
  if (meta.commutes && hasCycle(q)) return say(CYCLE_NOTE);
  const now = editing, dialog = el('propose-modal'), m = { ...meta };
  hideThen(() => {
    const wrong = now.save(q, m);
    if (typeof wrong === 'string') { bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show(); return say(wrong); }
    const back = h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: '← Back to the drawing', onclick: () => {
      dialog.addEventListener('hidden.bs.modal', () => bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show(), { once: true });
      bootstrap.Modal.getInstance(dialog).hide();
    } });
    el('propose-body').prepend(h('div', { className: 'back-to-drawing' }, back));
  });
}
// Opens over the drawing and comes back to it unless something was inserted.
function functorImage(q) {
  if (!functorsFor(meta.category).length) return say('No functor in the database starts from this category yet.');
  remember(q);
  const back = () => bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show(), done = onInsert, m = { ...meta };
  hideThen(() => openImage(q, m, { cancelled: back, openImage: (img, im) => { load(img, im); back(); }, insertBoth: done && withPair ? (f) => done(q, m, f) : null }));
}
function finishInsert(q, m = null) {
  if (!m) { naming?.(); m = { ...meta }; }
  Object.assign(meta, m);
  remember(q);
  const done = onInsert;
  hideThen(() => done(q, m));
}

// In a concrete category objects have elements. With one object selected, take one; with one arrow, map them along it.
let offered = '';
function offerElements(w, q) {
  const box = el('element-acts'), picked = w.quiverdcSelection?.() ?? [], one = picked.length === 1 && q ? picked[0] : -1, home = !!category(meta.category).concrete, on = one >= 0 && home && q[2 + one];
  const node = on && one < q[1], arrow = on && !node && on[0] < q[1] && on[1] < q[1], from = arrow ? splitElements(q[2 + on[0]][2]) : null, to = arrow ? splitElements(q[2 + on[1]][2]) : null;
  const key = node || (arrow && from.elements.length + to.elements.length) ? JSON.stringify([one, meta.category, q]) : home ? 'hint' : '';
  if (key === offered) return;
  offered = key; box.hidden = !key;
  if (!key) return box.replaceChildren();
  // The row stays, so the drawing does not jump when something is selected.
  if (key === 'hint') return box.replaceChildren(h('span', { className: 'quiet', textContent: 'Select one object to take an element of it, or an arrow to map elements along it.' }));
  const act = (words, name, why, i, label) => { const b = h('button', { type: 'button', className: 'btn btn-secondary btn-sm', disabled: !!why || label === null, title: why || (label === null ? 'They are all there already.' : ''), onclick: () => { w.quiverdcRelabel(typeof label === 'object' ? label : { [i]: label }); offered = '-'; markCycles(); } }, words, name ? tex(name) : ''); return b; };
  if (node) box.replaceChildren(act('Take element @ ', splitElements(on[2] ?? '').object, blank(on[2]) ? 'Give the object a name first.' : '', one, blank(on[2]) ? null : take(q, one)));
  else {
    const why = blank(on[2]) ? 'Give the arrow a name first.' : '', named = (k, what) => why || (blank(q[2 + on[k]][2]) ? `Give the object it ${what} a name first.` : '');
    const map = from.elements.length ? act(`Map ${from.elements.length === 1 ? 'the element' : 'elements'} along `, on[2], named(1, 'points to'), on[1], mapped(q, one)) : null, lift = to.elements.length ? act('Lift along ', on[2], named(0, 'starts from'), on[0], lifted(q, one)) : null;
    if (map) map.dataset.do = 'map'; if (lift) lift.dataset.do = 'lift';
    box.replaceChildren(...[map, lift].filter(Boolean), h('span', { className: 'quiet' }, ...[from, to].filter((x) => x.elements.length).flatMap((x, k) => [k ? ', ' : '', tex(joinElements(x.elements, x.object))])));
  }
}

/** For lessons: what is in the editor now. */
export function atWork() {
  const frame = el('quiver-frame').contentWindow, ready = !!frame?.quiverdcDiagram && !!frame.quiverdcCell && frame.document.querySelector('.loading-screen')?.classList.contains('hidden') !== false && !el('quiver-modal').matches('.modal:not(.show)');
  return { frame, ready, inserting: !!onInsert, meta: { ...meta }, q: ready ? fromUrl(frame.quiverdcDiagram()) : null, picked: ready ? frame.quiverdcSelection() : [] };
}

// While the editor is open, watch the drawing and keep its cycles red.
let watch, refused = 0, fade;
function markCycles() {
  const w = el('quiver-frame').contentWindow;
  if (!w?.quiverdcMark) return;
  const q = fromUrl(w.quiverdcDiagram()), hit = q && meta.commutes ? onCycle(q) : new Set();
  w.quiverdcMark(hit);
  offerElements(w, q);
  el('cycle-note').hidden = !hit.size;
  if (only && w.quiverdcRefused !== refused) {
    refused = w.quiverdcRefused;
    if (refused) { const n = el('refused-note'); n.hidden = false; clearTimeout(fade); fade = setTimeout(() => { n.hidden = true; }, 5000); }
  }
}

export function initQuiver() {
  el('quiver-modal').addEventListener('shown.bs.modal', () => { clearInterval(watch); watch = setInterval(markCycles, 200); });
  el('quiver-modal').addEventListener('hidden.bs.modal', () => { clearInterval(watch); el('refused-note').hidden = true; });
  commutes = commutesSwitch(true, (v) => { meta.commutes = v; });
  el('commutes-slot').append(commutes.el);
  // Clicks inside the editor frame never reach this page, so close the menu when focus goes there.
  window.addEventListener('blur', () => bootstrap.Dropdown.getInstance(el('category-button'))?.hide());
  onTheme(() => {
    const f = el('quiver-frame');
    if (f.getAttribute('src')) load(fromUrl(f.contentWindow?.quiverdcDiagram?.() ?? ''), { ...meta }, valid);
  });
  // Skip Quiver's own welcome screen; the line under the canvas covers it.
  try { if (!localStorage.getItem('version-previous-use')) localStorage.setItem('version-previous-use', '1.7.0'); } catch { /* fine */ }
  const act = {
    search: () => openQuiver(),
    'run-search': () => runSearch(drawn()),
    'functor-image': () => { const q = drawn(); if (q) functorImage(q); },
    'insert-diagram': () => { const q = drawn(); if (q) finishInsert(q); },
    'save-diagram': () => { const q = drawn(); if (q) saveInPlace(q); },
    'add-diagram': () => { const q = drawn(); if (q) { naming?.(); remember(q); proposeAdd(q); } },
    'clear-sketch': () => load(null),
    'delete-diagram': () => editing?.remove?.(),
    references: () => { const q = drawn(); if (!q) return; naming?.(); remember(q); let back = true; const m = { ...meta }, here0 = here(); hideThen(() => showReferences(q, m, () => { if (back && here() === here0) bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show(); back = false; })); },
    'get-json': () => {
      const q = drawn(); if (!q) return;
      naming?.();
      const a = h('a', { href: URL.createObjectURL(new Blob([`${JSON.stringify(q)}\n`], { type: 'application/json' })), download: `${slugify(meta.name || '') || 'diagram'}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
  };
  document.addEventListener('click', (e) => act[e.target.closest('[data-act]')?.dataset.act]?.());
}
