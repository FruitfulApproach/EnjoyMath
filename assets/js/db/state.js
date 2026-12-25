// The full state of a drawing, and its canonical form. Browser and Node use this same file.
//
// A state is everything the logic reads: categories, objects, arrows with their ends and what their look means
// (monic, epic, "there is", …), composites and identities, functors and images, supposed properties, and the
// equations between paths ("commutes"). Names and layout are not part of it, except that two things with one name
// are one thing (twins in session.js), which is a tag too: two states are the same when a
// renaming of the variables turns one into the other with every tag kept.
import { derive, names, twins } from '../proof/session.js';
import { styleOf } from '../proof/styles.js';
import { sha256 } from '../sha256.js';
import { canonGraph } from './canon.js';

const pad = (n) => String(n).padStart(5, '0');
const byId = (a, b) => a.id - b.id;

/** What is drawn now, as a model of its own: nothing deleted, no history, every cell named. */
/** The ways to read a drawing other than as a proof. */
export const READS = ['statement', 'definition'];
export function live(m) {
  const name = names(m), memo = new Map();
  const props = new Map((m.properties ?? []).map((P) => [P.id, P])), functors = new Map(m.functors.map((F) => [F.id, F]));
  const ok = (id) => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, false); // while it is being worked out: a cell that needs itself is not there
    const c = m.cells[id];
    let yes = !!c && !c.gone;
    if (yes && c.kind !== 'object') yes = ok(c.src) && ok(c.tgt);
    if (yes && c.image) yes = functors.has(c.image.F) && ok(c.image.of);
    if (yes && c.fold) yes = props.has(c.fold.prop) && ok(props.get(c.fold.prop).of) && ok(c.fold.to);
    memo.set(id, yes);
    return yes;
  };
  const cells = {};
  for (const c of Object.values(m.cells).sort(byId)) {
    if (!ok(c.id)) continue;
    const { gone, key, ...rest } = c;
    cells[c.id] = { ...JSON.parse(JSON.stringify(rest)), key: key ?? null, label: c.label || name.get(c.id) };
  }
  const properties = (m.properties ?? []).filter((P) => cells[P.of] && (P.F === undefined || functors.has(P.F))).map((P) => ({ ...P }));
  const usedF = new Set([...Object.values(cells).filter((c) => c.image).map((c) => c.image.F), ...properties.filter((P) => P.F !== undefined).map((P) => P.F)]);
  const fs = m.functors.filter((F) => usedF.has(F.id)).map((F) => ({ ...F }));
  const seen = new Set(), equations = [];
  for (const q of m.equations) {
    if (![...q.l, ...q.r].every((id) => cells[id])) continue;
    const k = [q.l.join(','), q.r.join(',')].sort().join('=');
    if (seen.has(k) || q.l.join(',') === q.r.join(',')) continue;
    seen.add(k); equations.push({ l: [...q.l], r: [...q.r] });
  }
  const used = new Set([...Object.values(cells).map((c) => c.cat), ...fs.flatMap((F) => [F.from, F.to])]);
  const categories = [...m.categories.filter((c) => used.has(c)), ...[...used].filter((c) => !m.categories.includes(c))];
  return { version: 1, title: m.title ?? '', categories, current: m.current, cells, next: m.next, equations, functors: fs, ...(properties.length && { properties }), ...(READS.includes(m.reads) && { reads: m.reads }), log: [] };
}

/** The state as a graph: the vertices that carry a name (main), their edges, and the equations. m is live. */
function structure(m) {
  const d = derive(m), main = [], at = new Map(), edges = [];
  const add = (key, colour) => { at.set(key, main.length); main.push({ key, colour }); };
  m.categories.forEach((c) => add(`cat ${c}`, '0cat'));
  const cells = Object.values(m.cells).sort(byId), depth = new Map();
  const deep = (id) => {
    if (depth.has(id)) return depth.get(id);
    depth.set(id, 0);
    const c = m.cells[id];
    const n = Math.max(c.kind === 'object' ? 0 : Math.max(deep(c.src), deep(c.tgt)), c.image ? 1 + deep(c.image.of) : 0, c.fold ? 1 + deep(c.fold.to) : 0);
    depth.set(id, n);
    return n;
  };
  for (const c of cells) {
    const made = d.info.get(c.id)?.made ?? 'none', s = styleOf(c);
    const look = c.kind === 'object' ? '0obj' : c.kind === 'arrow' ? `1arr|${s.name},${s.tail},${s.body},${s.head},${s.level}|${made === 'exists' && /!/.test(c.label ?? '') ? 'only' : ''}` : '2other';
    add(c.id, `1|${String(deep(c.id)).padStart(2, '0')}|${look}|${made}`);
  }
  [...m.functors].sort(byId).forEach((F) => add(F.id, F.contra ? '2fun|op' : '2fun'));
  [...(m.properties ?? [])].sort(byId).forEach((P) => add(P.id, `3prop|${P.kind}`));
  const edge = (from, to, label) => { if (at.has(from) && at.has(to)) edges.push([at.get(from), at.get(to), label]); };
  for (const c of cells) {
    edge(c.id, `cat ${c.cat}`, 'in');
    if (c.kind !== 'object') { edge(c.id, c.src, 'src'); edge(c.id, c.tgt, 'tgt'); }
    const made = d.info.get(c.id);
    if (made?.made === 'composite') { edge(c.id, made.of[0], 'c1'); edge(c.id, made.of[1], 'c2'); }
    if (c.image) { edge(c.id, c.image.of, 'img'); edge(c.id, c.image.F, 'by'); }
    if (c.fold) { edge(c.id, c.fold.prop, 'fp'); edge(c.id, c.fold.to, 'ft'); }
  }
  const twin = twins(m);
  for (const [a, x] of twin) for (const [b, y] of twin) if (a !== b && x === y) edge(a, b, 'same');
  for (const F of m.functors) { edge(F.id, `cat ${F.from}`, 'dom'); edge(F.id, `cat ${F.to}`, 'cod'); }
  for (const P of m.properties ?? []) { edge(P.id, P.of, 'of'); if (P.F !== undefined) edge(P.id, P.F, 'F'); }
  const eqs = m.equations.map((q) => [q.l.map((id) => at.get(id)), q.r.map((id) => at.get(id))]);
  return { main, edges, eqs, at, reads: READS.includes(m.reads) ? m.reads : 'proof' };
}

const sideText = (side, place) => side.map((v) => pad(place[v])).join('.');
/** The encoding of a structure when vertex v is given place[v]. */
// How the drawing is read, as a proof or as one statement, is part of the state.
function encode({ main, edges, eqs, reads }, place) {
  const colours = Array(main.length);
  main.forEach((x, v) => { colours[place[v]] = x.colour; });
  const es = edges.map(([s, t, l]) => `${pad(place[s])}>${pad(place[t])}:${l}`).sort();
  const qs = eqs.map(([l, r]) => [sideText(l, place), sideText(r, place)].sort().join('=')).sort();
  return `${reads !== 'proof' ? `${reads}#` : ''}${colours.join(';')}#${es.join(';')}#${qs.join(';')}`;
}
export const keyOf = (enc) => sha256(enc).slice(0, 24);

/** The encoding of a model as it is numbered. For a canonical model this is its canonical form. */
export function skeleton(model) {
  const s = structure(model);
  return encode(s, s.main.map((_, v) => v));
}

/**
 * The canonical form of whatever is drawn in m:
 * { key, enc, model, map, cats } where model is the same state numbered canonically (cells 1…k, then functors,
 * then properties), map sends the ids of m to those of model, and cats sends category names to their place.
 */
export function canonical(m) {
  const lm = live(m), s = structure(lm), n = s.main.length;
  // Equations join the graph as vertices of their own, with a vertex for each side.
  const colours = s.main.map((x) => x.colour), edges = [...s.edges];
  s.eqs.forEach((sides) => {
    const q = colours.length; colours.push('4eq');
    for (const side of sides) { const p = colours.length; colours.push(`5path|${side.length}`); edges.push([q, p, 'side']); side.forEach((v, k) => edges.push([p, v, `p${k}`])); }
  });
  const { order } = canonGraph(colours, edges), place = Array(n);
  order.filter((v) => v < n).forEach((v, i) => { place[v] = i; });
  const enc = encode(s, place);

  const map = {}, cats = {}, categories = [];
  let next = 1;
  order.filter((v) => v < n).forEach((v) => {
    const { key } = s.main[v];
    if (typeof key === 'string') { cats[key.slice(4)] = categories.length; categories.push(key.slice(4)); } else map[key] = next++;
  });
  const cells = {}, xs = Object.values(lm.cells).filter((c) => c.kind === 'object');
  const x0 = Math.min(0, ...xs.map((c) => c.x ?? 0)), y0 = Math.min(0, ...xs.map((c) => c.y ?? 0));
  for (const c of Object.values(lm.cells)) {
    const id = map[c.id];
    cells[id] = { id, key: null, kind: c.kind, label: c.label, cat: c.cat, src: c.src == null ? null : map[c.src], tgt: c.tgt == null ? null : map[c.tgt], x: c.kind === 'object' ? (c.x ?? 0) - x0 : 0, y: c.kind === 'object' ? (c.y ?? 0) - y0 : 0, ...(c.dashed && { dashed: true }), ...(c.image && { image: { F: map[c.image.F], of: map[c.image.of] } }), ...(c.fold && { fold: { prop: map[c.fold.prop], to: map[c.fold.to] } }), ...(c.options && { options: c.options }) };
  }
  const side = (p) => p.map((id) => pad(map[id])).join('.');
  const equations = lm.equations.map((q) => (side(q.l) <= side(q.r) ? { l: q.l.map((id) => map[id]), r: q.r.map((id) => map[id]) } : { l: q.r.map((id) => map[id]), r: q.l.map((id) => map[id]) }))
    .sort((a, b) => (side2(a) < side2(b) ? -1 : 1));
  const functors = lm.functors.map((F) => ({ id: map[F.id], name: F.name, from: F.from, to: F.to, ...(F.contra && { contra: true }), ...(F.objects && { objects: F.objects }), ...(F.arrows && { arrows: F.arrows }) })).sort(byId);
  const properties = (lm.properties ?? []).map((P) => ({ id: map[P.id], kind: P.kind, of: map[P.of], ...(P.F !== undefined && { F: map[P.F] }) })).sort(byId);
  const sorted = Object.fromEntries(Object.values(cells).sort(byId).map((c) => [c.id, c]));
  const model = { version: 1, title: '', categories, current: categories[0] ?? 'C', cells: sorted, next, equations, functors, ...(properties.length && { properties }), ...(lm.reads && { reads: lm.reads }), log: [] };
  return { key: keyOf(enc), enc, model, map, cats };
}
const side2 = (q) => `${q.l.map(pad).join('.')}=${q.r.map(pad).join('.')}`;

/** Two drawings in the same state? */
export const sameState = (a, b) => canonical(a).enc === canonical(b).enc;
