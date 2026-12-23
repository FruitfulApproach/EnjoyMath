// The pop-up Quiver editor: search the database by shape, reuse a recent sketch,
// propose a new diagram, or insert one into the page being written.
import { here } from './nav.js';
import { tagRow } from './tagging.js';
import { canonicalKey, describeKey } from './canon.js';
import { encode, fromUrl, validate } from './qjson.js';
import { DEFAULT } from './categories.js';
import { hasCycle, onCycle, CYCLE_NOTE } from './cycles.js';
import { badges, categories, category, categoryBadge, categoryPicker, commutesSwitch, tex } from './badges.js';
import { draw, fitted } from './draw.js';
import { theme, onTheme } from './theme.js';
import { slugify } from './format.js';
import { functorsFor, openImage, withActions } from './actions.js';
import { credit } from './credits.js';
import { h, propose, noteField, noteValue } from './propose.js';

const el = (id) => document.getElementById(id);
const RECENT = 'enjoymath.sketches';
let onInsert = null;
let withPair = false; // whether a diagram can go in together with its image
let only = false; // remove-only: nothing can be added or changed
let place = null; // where in the page being written the diagram goes
let valid = []; // categories the open diagram is known to be valid in
const meta = { ...DEFAULT }; // badges of the open diagram
let commutes; // the switch
let pending = null; // set while the visitor is choosing on the Categories page

export const titleOf = (file) => { const s = file.split('/').pop().replace(/\.json$/, '').replaceAll('-', ' '); return s[0].toUpperCase() + s.slice(1); };
export const getJson = async (path) => { const r = await fetch(path, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
const say = (t) => { el('quiver-status').textContent = t; };

const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]').map((r) => (Array.isArray(r) ? { q: r, meta: { ...DEFAULT } } : r)); } catch { return []; } };
function remember(q) {
  const code = JSON.stringify(q);
  try { localStorage.setItem(RECENT, JSON.stringify([{ q, meta: { ...meta } }, ...recent().filter((r) => JSON.stringify(r.q) !== code)].slice(0, 12))); } catch { /* full or blocked */ }
  showRecent();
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
  setMeta({ ...DEFAULT, ...(q ? m : { category: meta.category }) });
  const f = el('quiver-frame');
  // A fresh address each time, so Quiver starts clean instead of merging histories.
  f.src = `quiver/index.html?t=${Date.now()}#theme=${theme()}${only ? '&only=remove' : ''}${q ? `&q=${encode(q)}` : ''}`;
}
function setMeta(m) {
  Object.assign(meta, { commutes: m.commutes, category: m.category });
  if (commutes) commutes.value = meta.commutes;
  const c = category(meta.category);
  el('category-button').replaceChildren(categoryBadge(meta.category, { link: false }));
  const item = (x) => h('li', {}, h('button', { type: 'button', className: `dropdown-item${x.slug === c.slug ? ' active' : ''}`, onclick: () => setMeta({ ...meta, category: x.slug }) }, tex(x.name), h('span', { textContent: x.structure })));
  const popular = categories().filter((x) => x.popular && !valid.includes(x.slug));
  if (!valid.includes(c.slug) && !popular.includes(c)) popular.unshift(c);
  el('category-menu').replaceChildren(
    ...(valid.length ? [h('li', {}, h('h6', { className: 'dropdown-header', textContent: 'Listed as valid for this diagram' })), ...valid.map((s) => item(category(s))), h('li', {}, h('hr', { className: 'dropdown-divider' }))] : []),
    ...popular.map(item), h('li', {}, h('hr', { className: 'dropdown-divider' })),
    h('li', {}, h('button', { type: 'button', className: 'dropdown-item more', textContent: 'More…', onclick: chooseElsewhere })));
}

// "More…" leaves for the Categories page and comes back with everything in place.
function chooseElsewhere() {
  const q = sketch();
  pending = { hash: here(), q, meta: { ...meta }, valid, place, inserting: !!onInsert, pair: withPair };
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
  openQuiver({ diagram: p.q, meta: p.meta, valid: p.valid, place: p.place, pair: p.pair, insert: p.inserting ? (q, m, f) => insertAt(p.place, q, m, f) : null });
}

function sketch() {
  const read = el('quiver-frame').contentWindow?.enjoymathDiagram;
  if (!read) { say('The editor is still loading.'); return null; }
  const q = fromUrl(read());
  return q;
}
function drawn() {
  const q = sketch();
  if (!q && el('quiver-frame').contentWindow?.enjoymathDiagram) say('Draw something first.');
  return q;
}

export function openQuiver({ diagram = null, meta: m = null, valid: cats = [], insert = null, place: at = null, pair = false, removeOnly = null } = {}) {
  const was = only;
  only = !!removeOnly;
  el('quiver-modal').classList.toggle('is-remove-only', only);
  commutes.el.querySelector('input').disabled = el('category-button').disabled = only;
  document.querySelector('[data-act="insert-diagram"]').textContent = only ? 'Keep what is left' : 'Insert diagram';
  onInsert = insert;
  withPair = pair;
  place = at;
  el('quiver-title').textContent = only ? removeOnly : insert ? 'Insert a diagram' : 'Search by diagram';
  document.querySelector('[data-act="insert-diagram"]').hidden = !insert;
  document.querySelector('[data-act="run-search"]').className = `btn btn-${insert ? 'outline-primary' : 'primary'}`;
  say(only ? 'Click an arrow, then press Delete.' : 'Drag to draw an arrow. Double-click for an object.');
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
export async function card(key, { file, commutes: on, categories: cats, tags }, { inPage = false } = {}) {
  const path = `cd_db/${key}/${file}`, stored = { commutes: on, categories: cats };
  // Keep the category already chosen if the diagram is valid there.
  const pick = () => ({ commutes: on, category: cats.includes(meta.category) ? meta.category : cats[0] });
  const art = h('article', { className: 'match' });
  try {
    const q = validate(await getJson(path));
    const b = (text, onclick, cls = 'btn-link') => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick });
    art.append(
      inPage ? withActions(h('div', { className: 'match-pic' }, fitted(q, on)), q, pick()) : h('div', { className: 'match-pic' }, fitted(q, on)),
      h('h4', { textContent: titleOf(path) }),
      badges(stored, { q }),
      tagRow(tags, { path, name: titleOf(path) }),
      credit(path) ?? '',
      h('div', { className: 'match-acts' },
        !inPage && onInsert ? b('Insert', () => finishInsert(q, pick()), 'btn-primary') : null,
        b('Open', () => (inPage ? openQuiver({ diagram: q, meta: pick(), valid: cats }) : load(q, pick(), cats))),
        h('a', { className: 'btn btn-sm btn-link', href: path, textContent: 'JSON', download: '' }),
        b('Badges…', () => proposeDetails(path, q, stored)),
        b('Delete…', () => proposeDelete(path, q, stored))));
  } catch { art.append(h('p', { textContent: `${titleOf(path)} could not be read.` })); }
  return art;
}

function proposeDetails(path, q, stored) {
  const on = commutesSwitch(stored.commutes), cats = categoryPicker(stored.categories);
  hideThen(() => propose({
    title: `Badges of “${titleOf(path)}”`,
    body: [h('div', { className: 'match-pic mb-3' }, draw(q)), on.el, cats.el, noteField()],
    build: () => {
      if (!cats.value.length) return 'Tick at least one category.';
      if (on.value && hasCycle(q)) return CYCLE_NOTE;
      if (on.value === stored.commutes && [...cats.value].sort().join() === [...stored.categories].sort().join()) return 'Nothing has changed yet.';
      return { meta: { action: 'edit-diagram', path, commutes: on.value, categories: cats.value }, note: noteValue() };
    },
  }));
}

function proposeDelete(path, q, stored) {
  hideThen(() => propose({
    title: `Delete “${titleOf(path)}”?`,
    body: [h('div', { className: 'match-pic' }, draw(q, stored)), badges(stored, { link: false, q }), noteField('Why should it go? (optional)')],
    build: () => ({ meta: { action: 'delete-diagram', path }, note: noteValue() }),
  }));
}

export function proposeAdd(q) {
  const on = commutesSwitch(meta.commutes), cats = categoryPicker([...new Set([meta.category, ...valid])]);
  const name = h('input', { id: 'diagram-name', className: 'form-control', maxLength: 60, autocomplete: 'off' });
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
// Opens over the drawing and comes back to it unless something was inserted.
function functorImage(q) {
  if (!functorsFor(meta.category).length) return say('No functor in the database starts from this category yet.');
  remember(q);
  const back = () => bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show(), done = onInsert, m = { ...meta };
  hideThen(() => openImage(q, m, { cancelled: back, openImage: (img, im) => { load(img, im); back(); }, insertBoth: done && withPair ? (f) => done(q, m, f) : null }));
}
function finishInsert(q, m = { ...meta }) {
  Object.assign(meta, m);
  remember(q);
  const done = onInsert;
  hideThen(() => done(q, m));
}

// While the editor is open, watch the drawing and keep its cycles red.
let watch, refused = 0, fade;
function markCycles() {
  const w = el('quiver-frame').contentWindow;
  if (!w?.enjoymathMark) return;
  const q = fromUrl(w.enjoymathDiagram()), hit = q && meta.commutes ? onCycle(q) : new Set();
  w.enjoymathMark(hit);
  el('cycle-note').hidden = !hit.size;
  if (only && w.enjoymathRefused !== refused) {
    refused = w.enjoymathRefused;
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
    if (f.getAttribute('src')) load(fromUrl(f.contentWindow?.enjoymathDiagram?.() ?? ''), { ...meta }, valid);
  });
  // Skip Quiver's own welcome screen; the line under the canvas covers it.
  try { if (!localStorage.getItem('version-previous-use')) localStorage.setItem('version-previous-use', '1.7.0'); } catch { /* fine */ }
  const act = {
    search: () => openQuiver(),
    'run-search': () => runSearch(drawn()),
    'functor-image': () => { const q = drawn(); if (q) functorImage(q); },
    'insert-diagram': () => { const q = drawn(); if (q) finishInsert(q); },
    'add-diagram': () => { const q = drawn(); if (q) { remember(q); proposeAdd(q); } },
    'clear-sketch': () => load(null),
  };
  document.addEventListener('click', (e) => act[e.target.closest('[data-act]')?.dataset.act]?.());
}
