// Checks a step by chasing: does this diagram follow from the earlier ones by following arrows,
// cancelling monomorphisms and epimorphisms, and using that some composites are zero?
//
// Within one proof a name stands for one thing, so an arrow is known by its name and its two ends.
// An arrow named g \circ f is the composite of g and f. In a category with zero arrows, "0" is zero.
// Built into the notation: \mathrm{i}_a out of \ker a is the kernel of a, \mathrm{p}_a into
// \operatorname{coker} a its cokernel. Everything found is a proof; failing to find one means nothing.
import { blank, factors, join, lex, normal } from './labels.js';
import { equalPaths } from './paths.js';

const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const NODES = 900, LONG = 14, SEP = '\u0003';
const joinU = (...s) => new Set(s.flatMap((x) => [...x]));

const parsed = new WeakMap();
function parse(s) {
  if (parsed.has(s)) return parsed.get(s);
  const q = s.diagram, n = q[1], cells = q.slice(2), objects = cells.slice(0, n).map((c) => (blank(c[2]) ? null : normal(c[2])));
  const arrows = new Map();
  let odd = false;
  cells.forEach((c, i) => {
    if (i < n) return;
    const st = optsOf(c).style ?? {};
    if (c[0] >= n || c[1] >= n || /^corner/.test(st.name ?? '')) { odd = true; return; }
    const parts = blank(c[2]) ? null : factors(lex(c[2]));
    arrows.set(i, { i, s: objects[c[0]], t: objects[c[1]], names: parts?.map((f) => normal(join(f))).reverse() ?? null, mono: ['mono', 'hook'].includes(st.tail?.name), epi: st.head?.name === 'epi', equal: st.head?.name === 'none' && (optsOf(c).level ?? 1) > 1 });
  });
  const lines = s.commutes ? equalPaths(q) : { lines: [], cut: false };
  const r = { objects, arrows, odd, cut: lines.cut, lines: lines.lines.map((l) => l.paths.map((p) => p.arrows)), exact: s.exact ?? [] };
  parsed.set(s, r);
  return r;
}

/** What the earlier steps say, put together. */
function gather(earlier, pointed) {
  const ids = new Map(), info = [], from = new Map(), objects = new Map(), classes = [], monos = new Map(), epis = new Map(), exact = new Map();
  const steps = earlier.map(([s, k]) => [parse(s), k]);
  const isId = (name, s, t) => s === t && /^1\u0001?_/.test(name);
  const atom = (s, t, name, k) => {
    const key = `${s}${SEP}${t}${SEP}${name}`;
    if (!ids.has(key)) { ids.set(key, info.length); info.push({ s, t, name, zero: pointed && (name === '0' || s === '0' || t === '0'), one: isId(name, s, t), k }); from.set(s, [...(from.get(s) ?? []), info.length - 1]); }
    return ids.get(key);
  };
  for (const [p, k] of steps) {
    p.objects.forEach((o) => { if (o !== null && !objects.has(o)) objects.set(o, k); });
    for (const a of p.arrows.values()) if (a.s !== null && a.t !== null && a.names?.length === 1) atom(a.s, a.t, a.names[0], k);
  }
  const make = (list, s, t) => ({ list: list.filter((i) => !info[i].one), s, t, zero: list.some((i) => info[i].zero) });
  /** The word of one drawn arrow, or null when a part of it is unknown. */
  const word = (a, own = null) => {
    if (a.s === null || a.t === null) return null;
    if (pointed && (a.s === '0' || a.t === '0' || a.names?.includes('0'))) return { list: [], s: a.s, t: a.t, zero: true };
    if (!a.names) return null;
    const walk = (at, i) => {
      if (i === a.names.length) return at === a.t ? [] : null;
      if (isId(a.names[i], at, at)) return walk(at, i + 1); // an identity is always there
      for (const id of from.get(at) ?? []) if (info[id].name === a.names[i]) { const rest = walk(info[id].t, i + 1); if (rest) return [id, ...rest]; }
      return null;
    };
    const found = walk(a.s, 0);
    if (found) return make(found, a.s, a.t);
    return own === null ? null : make([atom(a.s, a.t, a.names.join('\u0002'), own)], a.s, a.t);
  };
  const cat = (u, v) => ({ list: [...u.list, ...v.list], s: u.s, t: v.t, zero: u.zero || v.zero });
  const keyOf = (w) => (w.zero ? `0${SEP}${w.s}${SEP}${w.t}` : w.list.length ? w.list.join(',') : `1${SEP}${w.s}`);
  const path = (p, arrows, own) => { let w = null; for (const i of arrows) { const x = word(p.arrows.get(i), own); if (!x) return null; w = w ? cat(w, x) : x; } return w; };
  const relate = (words, k) => { const m = new Map(words.filter(Boolean).map((w) => [keyOf(w), w])); if (m.size > 1) classes.push({ words: [...m.values()], k }); };
  const learn = (map, w, uses) => { if (!w || w.zero || !w.list.length) return false; const key = keyOf(w); if (map.has(key)) return false; map.set(key, { w, uses }); return true; };
  for (const [p, k] of steps) {
    for (const l of p.lines) relate(l.map((x) => path(p, x, k)), k);
    for (const a of p.arrows.values()) { const w = word(a, k); if (a.mono) learn(monos, w, new Set([k])); if (a.epi) learn(epis, w, new Set([k])); }
    for (const [i, j] of p.exact) {
      const u = word(p.arrows.get(i), k), v = word(p.arrows.get(j), k);
      if (!u || !v) continue;
      relate([cat(u, v), { list: [], s: u.s, t: v.t, zero: true }], k);
      exact.set(`${keyOf(u)}|${keyOf(v)}`, k);
      if (pointed && u.s === '0') learn(monos, v, new Set([k]));
      if (pointed && v.t === '0') learn(epis, u, new Set([k]));
    }
  }
  // The notation for kernels and cokernels.
  if (pointed) for (let i = 0; i < info.length; i++) {
    const { s, t, name, k } = info[i], bare = (x) => x.replace(/[\u0001(){}]/g, ''), arg = bare(name).match(/^\\mathrm([ip])_(.+)$/);
    if (!arg) continue;
    const kernel = arg[1] === 'i', end = kernel ? s : t, of = `${kernel ? '\\ker' : '\\operatornamecoker'}${arg[2]}`;
    if (bare(end) !== of) continue;
    const w = make([i], s, t);
    learn(kernel ? monos : epis, w, new Set([k]));
    // Find the arrow it belongs to: any known word with that name.
    const search = (at, left, got) => { if (left === '') { if (got.length) hits.push(got); return; } if (got.length > 6) return; for (const id of (kernel ? from.get(at) ?? [] : info.map((_, x) => x).filter((x) => info[x].t === at))) { const nm = bare(info[id].name), sep = '\\circ'; if (left === nm) search(kernel ? info[id].t : info[id].s, '', [...got, id]); else if (kernel ? left.endsWith(sep + nm) || left.endsWith('\u0002' + nm) : left.startsWith(nm + sep) || left.startsWith(nm + '\u0002')) { const cut = kernel ? left.slice(0, -nm.length).replace(/(\\circ|\u0002)$/, '') : left.slice(nm.length).replace(/^(\\circ|\u0002)/, ''); search(kernel ? info[id].t : info[id].s, cut, [...got, id]); } } };
    const hits = [];
    search(kernel ? t : s, arg[2], []);
    for (const h of hits.slice(0, 4)) {
      const list = kernel ? h : [...h].reverse(), a = make(list, info[list[0]].s, info[list.at(-1)].t), u = kernel ? w : a, v = kernel ? a : w, ks = Math.max(k, ...list.map((x) => info[x].k));
      relate([cat(u, v), { list: [], s: u.s, t: v.t, zero: true }], ks);
      exact.set(`${keyOf(u)}|${keyOf(v)}`, ks);
    }
  }
  // If a composite is mono so is its first arrow; equal arrows are mono together. Dually for epis.
  for (let round = 0, more = true; more && round < 8; round++) {
    more = false;
    for (const [map, part] of [[monos, (l, n) => l.slice(0, n)], [epis, (l, n) => l.slice(l.length - n)]]) {
      for (const { w, uses } of [...map.values()]) for (let n = 1; n < w.list.length; n++) { const l = part(w.list, n); if (learn(map, make(l, info[l[0]].s, info[l.at(-1)].t), uses)) more = true; }
      for (const c of classes) { const hit = c.words.map((w) => split(map, w)).find(Boolean); if (hit) for (const w of c.words) if (learn(map, w, joinU(hit, [c.k]))) more = true; }
    }
  }
  /** Is this word a composite of arrows known to be mono (or epi)? Returns the steps used. */
  function split(map, w) {
    if (w.zero) return null;
    const best = [new Set()];
    for (let j = 1; j <= w.list.length; j++) for (let i = 0; i < j && !best[j]; i++) if (best[i]) { const m = map.get(w.list.slice(i, j).join(',')); if (m) best[j] = joinU(best[i], m.uses); }
    return best[w.list.length] ?? null;
  }
  const starts = new Map();
  classes.forEach((c) => c.words.forEach((w) => { if (!w.zero && w.list.length) starts.set(w.list[0], [...(starts.get(w.list[0]) ?? []), [w, c]]); }));

  // An object whose identity is zero is a zero object: every arrow through it is zero.
  const nothing = new Map();
  if (pointed) for (const c of classes) if (c.words.some((w) => w.zero)) for (const w of c.words) if (!w.zero && !w.list.length && !nothing.has(w.s)) nothing.set(w.s, c.k);

  /** Everything a word is equal to, with the steps that show it. */
  const spread = (w) => {
    const seen = new Map([[keyOf(w), { w, uses: new Set() }]]), queue = [w];
    for (let n = 0; n < queue.length && seen.size < NODES; n++) {
      const x = queue[n], { uses } = seen.get(keyOf(x));
      if (x.zero) continue;
      const gone = nothing.size && [x.s, ...x.list.map((i) => info[i].t)].find((o) => nothing.has(o));
      if (gone) { const y = { list: [], s: x.s, t: x.t, zero: true }; if (!seen.has(keyOf(y))) { seen.set(keyOf(y), { w: y, uses: joinU(uses, [nothing.get(gone)]) }); queue.push(y); } }
      for (let i = 0; i < x.list.length; i++) for (const [p, c] of starts.get(x.list[i]) ?? []) {
        if (!p.list.every((id, k) => x.list[i + k] === id)) continue;
        for (const r of c.words) {
          if (r === p) continue;
          const y = { list: r.zero ? [] : [...x.list.slice(0, i), ...r.list, ...x.list.slice(i + p.list.length)], s: x.s, t: x.t, zero: r.zero };
          const key = keyOf(y);
          if (y.list.length > LONG || seen.has(key)) continue;
          seen.set(key, { w: y, uses: joinU(uses, [c.k]) }); queue.push(y);
        }
      }
    }
    return seen;
  };
  const equal = (u, v, depth = 3) => {
    if (keyOf(u) === keyOf(v)) return new Set();
    const a = spread(u), b = spread(v);
    for (const [key, x] of a) if (b.has(key)) return joinU(x.uses, b.get(key).uses);
    if (!depth) return null;
    // Two arrows that agree after a mono, or before an epi, are equal.
    for (const { w, uses } of monos.values()) if (w.s === u.t && w.list.length === 1) { const r = equal(cat(u, w), cat(v, w), depth - 1); if (r) return joinU(r, uses); }
    for (const { w, uses } of epis.values()) if (w.t === u.s && w.list.length === 1) { const r = equal(cat(w, u), cat(w, v), depth - 1); if (r) return joinU(r, uses); }
    return null;
  };
  return { word, path, equal, split, spread, monos, epis, exact, keyOf, info, objects };
}

let memory = { list: [], pointed: null, know: null };
/** What these steps say about arrows. */
export function knowledge(earlier, category, pointed) {
  const list = earlier.map((e, k) => [e, k]).filter(([e]) => e.category === category);
  const again = memory.pointed === pointed && memory.list.length === list.length && list.every((x, i) => x[0] === memory.list[i][0] && x[1] === memory.list[i][1]);
  if (!again) memory = { list, pointed, know: gather(list, pointed) };
  return memory.know;
}
/** The steps this one follows from, or null. */
/** by: an element argument (modules.js) that may show what following arrows does not. told collects what it showed. */
export function derive(s, earlier, pointed, by = null, told = []) {
  const p = parse(s);
  if (p.odd || p.cut || !earlier.length) return null;
  const know = knowledge(earlier, s.category, pointed), tell = (x) => { if (x) told.push(x); return !!x; }, uses = new Set(), words = new Map(), use = (set) => { if (!set) return false; set.forEach((k) => uses.add(k)); return true; };
  for (const o of p.objects) if (o === null || !(know.objects.has(o) || (pointed && o === '0'))) return null;
  for (const a of p.arrows.values()) {
    const w = know.word(a);
    if (!w || a.equal) return null;
    w.list.forEach((i) => uses.add(know.info[i].k));
    words.set(a.i, w);
  }
  p.objects.forEach((o, v) => { if (o !== '0' && ![...p.arrows.values()].some((a) => a.s === o || a.t === o)) uses.add(know.objects.get(o)); });
  for (const a of p.arrows.values()) {
    if (a.mono && !(a.s === '0' && pointed) && !use(know.split(know.monos, words.get(a.i))) && !tell(by?.mono(words.get(a.i)))) return null;
    if (a.epi && !(a.t === '0' && pointed) && !use(know.split(know.epis, words.get(a.i))) && !tell(by?.epi(words.get(a.i)))) return null;
  }
  for (const [i, j] of p.exact) {
    const u = words.get(i), v = words.get(j), k = know.exact.get(`${know.keyOf(u)}|${know.keyOf(v)}`);
    if (k !== undefined) { uses.add(k); continue; }
    if (pointed && u.s === '0' && use(know.split(know.monos, v))) continue;
    if (pointed && v.t === '0' && use(know.split(know.epis, u))) continue;
    if (by && tell(by.exact(u, v)) && (u.zero || v.zero || use(know.equal({ ...u, list: [...u.list, ...v.list], t: v.t }, { list: [], s: u.s, t: v.t, zero: true })) || tell(by.equal({ ...u, list: [...u.list, ...v.list], t: v.t }, { list: [], s: u.s, t: v.t, zero: true })))) continue;
    return null;
  }
  for (const line of p.lines) {
    const [first, ...others] = line.map((x) => x.map((i) => words.get(i)).reduce((a, b) => ({ list: [...a.list, ...b.list], s: a.s, t: b.t, zero: a.zero || b.zero })));
    for (const o of others) if (!use(know.equal(first, o)) && !tell(by?.equal(first, o))) return null;
  }
  return { uses: [...uses].sort((a, b) => a - b) };
}
