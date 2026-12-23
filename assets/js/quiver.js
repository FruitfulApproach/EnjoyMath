// The pop-up Quiver editor: search the database by shape, reuse a recent sketch,
// propose a new diagram, or insert one into the page being written.
import { canonicalKey } from './canon.js';
import { encode, fromUrl, validate } from './qjson.js';
import { draw, fitted } from './draw.js';
import { theme, onTheme } from './theme.js';
import { slugify } from './format.js';
import { h, propose, noteField, noteValue } from './propose.js';

const el = (id) => document.getElementById(id);
const RECENT = 'enjoymath.sketches';
let onInsert = null;

export const titleOf = (file) => { const s = file.split('/').pop().replace(/\.json$/, '').replaceAll('-', ' '); return s[0].toUpperCase() + s.slice(1); };
export const getJson = async (path) => { const r = await fetch(path, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
const say = (t) => { el('quiver-status').textContent = t; };

const recent = () => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]'); } catch { return []; } };
function remember(q) {
  const code = JSON.stringify(q);
  try { localStorage.setItem(RECENT, JSON.stringify([q, ...recent().filter((r) => JSON.stringify(r) !== code)].slice(0, 12))); } catch { /* full or blocked */ }
  showRecent();
}
function showRecent() {
  const list = recent();
  el('recent').replaceChildren(...(list.length ? list.map((q, i) =>
    h('button', { type: 'button', className: 'sketch', ariaLabel: `Open recent sketch ${i + 1}, shape ${canonicalKey(q)}`, onclick: () => load(q) }, thumb(q)))
    : [h('p', { className: 'quiet', textContent: 'Diagrams you search for or insert are kept here.' })]));
}
/** A label-free drawing scaled to a fixed tile. */
export function thumb(q) {
  const d = draw(q, { cell: 40, labels: false });
  const w = parseFloat(d.style.width), ht = parseFloat(d.style.height);
  const k = Math.min(1, 96 / w, 64 / ht);
  Object.assign(d.firstChild.style, { width: `${w * k}px`, height: `${ht * k}px` });
  Object.assign(d.style, { width: `${w * k}px`, height: `${ht * k}px` });
  return d;
}

function load(q) {
  const f = el('quiver-frame');
  // A fresh address each time, so Quiver starts clean instead of merging histories.
  f.src = `quiver/index.html?t=${Date.now()}#theme=${theme()}${q ? `&q=${encode(q)}` : ''}`;
}
function sketch() {
  const read = el('quiver-frame').contentWindow?.enjoymathDiagram;
  if (!read) { say('The editor is still loading.'); return null; }
  const q = fromUrl(read());
  if (!q) say('Draw something first.');
  return q;
}

export function openQuiver({ diagram = null, insert = null, search = false } = {}) {
  onInsert = insert;
  el('quiver-title').textContent = insert ? 'Insert a diagram' : 'Search by diagram';
  document.querySelector('[data-act="insert-diagram"]').hidden = !insert;
  document.querySelector('[data-act="run-search"]').className = `btn btn-${insert ? 'outline-primary' : 'primary'}`;
  say('Drag to draw an arrow. Double-click for an object.');
  showRecent();
  if (diagram || insert || !el('quiver-frame').getAttribute('src')) load(diagram);
  bootstrap.Modal.getOrCreateInstance(el('quiver-modal')).show();
  if (diagram && search) runSearch(diagram);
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
  const head = h('p', { className: 'key' }, h('code', { textContent: key }));
  if (!files) {
    box.replaceChildren(head, h('p', { textContent: 'No diagram of this shape yet. “Add to database” proposes this one.' }));
    return;
  }
  box.replaceChildren(head, ...await Promise.all(files.map((f) => card(`cd_db/${key}/${f}`))));
  box.scrollIntoView({ block: 'nearest' });
}

/** One stored diagram with its actions. */
export async function card(path, { inPage = false } = {}) {
  const art = h('article', { className: 'match' });
  try {
    const q = validate(await getJson(path));
    const b = (text, onclick, cls = 'btn-link') => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick });
    art.append(
      h('div', { className: 'match-pic' }, fitted(q)),
      h('h4', { textContent: titleOf(path) }),
      h('div', { className: 'match-acts' },
        !inPage && onInsert ? b('Insert', () => finishInsert(q), 'btn-primary') : null,
        b('Open in editor', () => (inPage ? openQuiver({ diagram: q }) : load(q))),
        h('a', { className: 'btn btn-sm btn-link', href: path, textContent: 'JSON', download: '' }),
        b('Delete…', () => proposeDelete(path, q))));
  } catch { art.append(h('p', { textContent: `${titleOf(path)} could not be read.` })); }
  return art;
}

function proposeDelete(path, q) {
  hideThen(() => propose({
    title: `Delete “${titleOf(path)}”?`,
    body: [h('div', { className: 'match-pic mb-3' }, draw(q)), noteField('Why should it go? (optional)')],
    build: () => ({ meta: { action: 'delete-diagram', path }, note: noteValue() }),
  }));
}

export function proposeAdd(q) {
  const key = canonicalKey(q);
  const name = h('input', { id: 'diagram-name', className: 'form-control', maxLength: 60, autocomplete: 'off' });
  const where = h('code');
  const update = () => { where.textContent = `cd_db/${key}/${slugify(name.value) || '…'}.json`; };
  name.oninput = update; update();
  hideThen(() => propose({
    title: 'Add this diagram to the database',
    body: [h('div', { className: 'match-pic mb-3' }, draw(q)),
      h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: 'diagram-name', textContent: 'Name' }), name, h('div', { className: 'form-text' }, 'Saved as ', where)), noteField()],
    build: () => (slugify(name.value) ? { meta: { action: 'add-diagram', name: name.value.trim() }, blocks: { diagram: JSON.stringify(q) }, note: noteValue() } : 'Give the diagram a name.'),
  }));
}

// Bootstrap shows one modal at a time.
function hideThen(next) {
  const m = el('quiver-modal');
  if (!m.classList.contains('show')) return next();
  m.addEventListener('hidden.bs.modal', next, { once: true });
  bootstrap.Modal.getInstance(m).hide();
}
function finishInsert(q) {
  remember(q);
  const done = onInsert;
  hideThen(() => done(q));
}

export function initQuiver() {
  onTheme(() => {
    const f = el('quiver-frame');
    if (f.getAttribute('src')) load(fromUrl(f.contentWindow?.enjoymathDiagram?.() ?? ''));
  });
  // Skip Quiver's own welcome screen; the line under the canvas covers it.
  try { if (!localStorage.getItem('version-previous-use')) localStorage.setItem('version-previous-use', '1.7.0'); } catch { /* fine */ }
  const act = {
    search: () => openQuiver(),
    'run-search': () => runSearch(sketch()),
    'insert-diagram': () => { const q = sketch(); if (q) finishInsert(q); },
    'add-diagram': () => { const q = sketch(); if (q) { remember(q); proposeAdd(q); } },
    'clear-sketch': () => load(null),
  };
  document.addEventListener('click', (e) => act[e.target.closest('[data-act]')?.dataset.act]?.());
}
