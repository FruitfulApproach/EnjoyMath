// A saved proof: proof_db/<slug>.json is the model; the .mm0 (what is claimed) and .mm1 (the proof) beside it
// are written from it, never by hand.
import { derive } from './session.js';
import { specification, mm1 } from './mm0.js';

const fail = (why) => { throw new Error(`Not a saved proof: ${why}`); };
const text = (x, max) => (typeof x === 'string' && x.length <= max ? x : fail('a name is missing or too long'));
const id = (x) => (Number.isInteger(x) && x > 0 && x < 1e6 ? x : fail('bad number'));
const list = (x, max) => (Array.isArray(x) && x.length <= max ? x : fail('bad list'));

const pattern = (x) => (text(x, 80).includes('.') ? x : fail('a functor is written without a point'));

/** A clean copy of a model that came from outside, or an error. */
export function validateModel(raw) {
  if (raw?.version !== 1) fail('unknown version');
  const m = { version: 1, title: text(raw.title, 80), categories: list(raw.categories, 12).map((c) => text(c, 40)), current: text(raw.current, 40), cells: {}, next: id(raw.next), equations: [], functors: [], log: [] };
  const cells = Object.values(raw.cells ?? {});
  if (cells.length > 200) fail('more than 200 cells');
  for (const c of cells) {
    const kind = ['object', 'arrow', 'other'].includes(c.kind) ? c.kind : fail('unknown cell');
    m.cells[id(c.id)] = { id: c.id, key: null, kind, label: text(c.label, 120), cat: text(c.cat, 40), src: c.src == null ? null : id(c.src), tgt: c.tgt == null ? null : id(c.tgt), x: Number(c.x) || 0, y: Number(c.y) || 0, ...(c.gone && { gone: true }), ...(c.dashed && { dashed: true }), ...(c.image && { image: { F: id(c.image.F), of: id(c.image.of) } }), ...(c.fold && { fold: { prop: id(c.fold.prop), to: id(c.fold.to) } }), ...(Array.isArray(c.options) && JSON.stringify(c.options).length < 2000 && { options: c.options }) };
  }
  const has = (i) => (m.cells[i] ? i : fail('it refers to a cell that is not there'));
  for (const c of Object.values(m.cells)) {
    if (c.kind !== 'object') { has(c.src); has(c.tgt); }
    if (c.image) { has(c.image.of); if (m.cells[c.image.of].id >= c.id) fail('an image comes before what it is the image of'); }
  }
  m.functors = list(raw.functors, 20).map((F) => ({ id: id(F.id), name: text(F.name, 80), from: text(F.from, 40), to: text(F.to, 40), ...(F.contra && { contra: true }), ...(F.objects !== undefined && { objects: pattern(F.objects) }), ...(F.arrows !== undefined && { arrows: pattern(F.arrows) }) }));
  const properties = list(raw.properties ?? [], 50).map((P) => ({ id: id(P.id), kind: ['mono', 'epi', 'initial'].includes(P.kind) ? P.kind : fail('unknown property'), of: has(id(P.of)), ...(P.F != null && { F: m.functors.some((F) => F.id === P.F) ? P.F : fail('unknown functor') }) }));
  if (properties.length) m.properties = properties;
  // Read as one statement, with nothing proved (statement.js), instead of as assumptions and a proof.
  if (raw.reads === 'statement' || raw.reads === 'definition') m.reads = raw.reads;
  for (const c of Object.values(m.cells)) if (c.fold) { has(c.fold.to); if (!properties.some((P) => P.id === c.fold.prop)) fail('a fold without its initial algebra'); }
  const path = (p) => (list(p, 12).length ? p.map((i) => has(id(i))) : fail('empty path'));
  m.equations = list(raw.equations, 300).map((q) => ({ l: path(q.l), r: path(q.r) }));
  m.log = list(raw.log, 1000).map((e) => Object.fromEntries(Object.entries(e).filter(([k, x]) => ['add', 'back', 'moved', 'remove', 'commute', 'functor', 'count', 'property', 'fold'].includes(k) && Number.isInteger(x))));
  for (const e of m.log) { for (const k of ['add', 'back', 'moved', 'remove']) if (e[k] !== undefined) has(e[k]); if (e.functor !== undefined && !m.functors.some((F) => F.id === e.functor)) fail('unknown functor'); }
  return m;
}
/** The files of a proof: {json, mm0, mm1}. Throws if it proves nothing. */
export function proofFiles(model) {
  const d = derive(validateModel(model));
  if (!d.theorem) fail('nothing is proven yet');
  return { json: `${JSON.stringify(model, null, 1)}\n`, mm0: specification(d.theorem), mm1: mm1(d.theorem) };
}
