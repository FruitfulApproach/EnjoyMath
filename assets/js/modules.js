// Diagram chases with elements, in a category of modules. No page code here: the workflow uses this too.
//
// A label "d(h(z)) = h'(c(z)) = 0 \in D'" is a chain of equal elements. Each step may
//   take a new letter, with nothing known about it but that some arrows send it to 0;
//   lift: name an element that an arrow sends to a given one, where that arrow is onto, or the row is exact there;
//   define a new letter by an expression in old ones;
//   state an equation that follows by linearity, commutativity and exactness, if need be after cancelling an injective arrow.
// An element is a sum of arrows applied to letters, so an equation is a row of integers, and "follows" means that the row
// is an integer combination of the known ones.
import { blank, factors, join, lex, normal, splitElements } from './labels.js';
import { isAbelian } from './categories.js';

/** Do its objects have elements that can be added? */
export const modular = (c) => !!c?.concrete && !!c.structure && isAbelian(c);

/* ---- reading ---- */
const CLOSE = { '(': ')', '[': ']', '{': '}' };
function top(s, test) { // positions outside all brackets where test holds
  const out = []; let depth = 0;
  for (let i = 0; i < s.length; i++) { if (CLOSE[s[i]]) depth++; else if (')]}'.includes(s[i])) depth--; else if (!depth && test(s[i], i)) out.push(i); }
  return out;
}
/** "a = b = 0" -> ['a', 'b', '0'] */
export function chain(text) { const at = [-1, ...top(text, (c) => c === '='), text.length]; return at.slice(1).map((e, k) => text.slice(at[k] + 1, e).trim()); }
/** {sum: [[n, term]]}, where a term is {letter} or {arrow: [names, innermost first], of: sum}. Null when it can not be read. */
export function read(text) {
  const s = text.trim(); if (!s) return null;
  const cuts = top(s, (c, i) => (c === '+' || c === '-') && !/[\\_^]$/.test(s.slice(0, i).trimEnd())), sum = [];
  let from = 0, sign = 1;
  for (const at of [...cuts, s.length]) {
    const part = s.slice(from, at).trim();
    if (part) { const t = term(part); if (!t) return null; if (t !== 'zero') sum.push(...t.map(([n, x]) => [n * sign, x])); } else if (at || !cuts.length) return null;
    sign = s[at] === '-' ? -1 : 1; from = at + 1;
  }
  return s.slice(from).trim() || !cuts.length || from > s.length ? sum : null;
}
function term(s) {
  const n = s.match(/^\d+(?=\D|$)/)?.[0], rest = n ? s.slice(n.length).trim() : s;
  if (n && !rest) return Number(n) === 0 ? 'zero' : null;
  const k = n ? Number(n) : 1, times = (l) => (l && l !== 'zero' ? l.map(([m, x]) => [m * k, x]) : l);
  if (rest.endsWith(')')) {
    let depth = 0, i = rest.length - 1;
    for (; i >= 0; i--) { if (rest[i] === ')') depth++; if (rest[i] === '(' && !--depth) break; }
    if (i < 0) return null;
    const head = rest.slice(0, i).trim(), inner = read(rest.slice(i + 1, -1));
    if (!inner) return null;
    if (!head) return times(inner.length ? inner : 'zero');
    return times([[1, { arrow: factors(lex(head)).map((f) => normal(join(f))).reverse(), of: inner }]]);
  }
  const t = lex(rest).filter((x) => x.t.trim());
  return t.length === 1 && t[0].v ? [[k, { letter: t[0].t }]] : null;
}
export const lettersOf = (sum) => new Set((sum ?? []).flatMap(([, t]) => (t.letter ? [t.letter] : [...lettersOf(t.of)])));

/* ---- rows of integers ---- */
const add = (a, b, k = 1) => { const c = new Map(a); for (const [x, n] of b) { const m = (c.get(x) ?? 0) + k * n; if (m) c.set(x, m); else c.delete(x); } return c; };
/** Known equations at one object: rows in echelon form over the integers. */
class Rows {
  rows = new Map(); // leading key -> row
  static lead(v) { let best = null; for (const k of v.keys()) if (best === null || k > best) best = k; return best; }
  reduce(v) {
    let r = v;
    for (const seen = new Set(); ;) {
      const k = [...r.keys()].filter((x) => !seen.has(x) && this.rows.has(x)).sort().at(-1);
      if (k === undefined) return r;
      const p = this.rows.get(k), q = Math.floor(r.get(k) / p.get(k));
      if (q) r = add(r, p, -q);
      seen.add(k);
    }
  }
  has(v) { return !this.reduce(v).size; }
  add(v) {
    let r = v, news = false;
    while (r.size) {
      const k = Rows.lead(r), p = this.rows.get(k);
      if (!p) { this.rows.set(k, r.get(k) < 0 ? add(new Map(), r, -1) : r); return true; }
      const q = Math.floor(r.get(k) / p.get(k)), rest = add(r, p, -q);
      if (rest.has(k)) { this.rows.set(k, rest); r = p; news = true; } else r = rest; // a smaller leading number
    }
    return news;
  }
  copy() { const c = new Rows(); c.rows = new Map(this.rows); return c; }
}

/* ---- what is known at some point of a proof ---- */
/** know comes from derive.js: the arrows and what commutes. log is what the steps so far said about elements. */
export class Elements {
  constructor(know, log = []) {
    this.know = know; this.at = new Map(); this.letters = new Map(); this.taken = new Map(); this.canon = new Map(); this.out = new Map();
    know.info.forEach((x, i) => { if (!x.zero) this.out.set(x.s, [...(this.out.get(x.s) ?? []), i]); });
    for (const x of log) this.learn(x);
  }
  learn(x) {
    if (x.letter) { this.letters.set(x.letter, x.object); if (x.taken) this.taken.set(x.letter, []); return; }
    const a = this.value(x.a, x.object), b = this.value(x.b, x.object);
    if (!a || !b) return;
    if (x.of && a.size) this.taken.get(x.of)?.push(this.word(a));
    this.assert(x.object, add(a, b, -1));
  }
  /** The best known name of a composite: its atoms, or null for zero. */
  name(list) {
    const key = list.join(',');
    if (!this.canon.has(key)) {
      const { info, spread } = this.know;
      let best = list;
      if (list.some((i) => info[i].zero)) best = null;
      else if (list.length) { const w = { list, s: info[list[0]].s, t: info[list.at(-1)].t, zero: false }; for (const { w: x } of spread(w).values()) { if (x.zero) { best = null; break; } if (x.list.length < best.length || (x.list.length === best.length && x.list.join(',') < best.join(','))) best = x.list; } }
      this.canon.set(key, best);
    }
    return this.canon.get(key);
  }
  apply(list, v) {
    let r = new Map();
    for (const [k, n] of v) { const [w, l] = k.split('|'), best = this.name([...(w ? w.split(',').map(Number) : []), ...list]); if (best) r = add(r, new Map([[`${best.join(',')}|${l}`, n]])); }
    return r;
  }
  /** The value of an expression at an object, or null if it is not an element of it. fresh collects letters nobody has met. */
  value(sum, object, fresh = null) {
    let v = new Map();
    for (const [n, t] of sum) {
      let x = null;
      if (t.letter) { const o = this.letters.get(t.letter) ?? fresh?.get(t.letter); if (o === undefined && fresh) fresh.set(t.letter, object); else if (o !== object) return null; x = new Map([[`|${t.letter}`, 1]]); }
      else x = this.along([...t.arrow], t.of, object, fresh);
      if (!x) return null;
      v = add(v, x, n);
    }
    return v;
  }
  along(names, of, object, fresh) {
    if (!names.length) return this.value(of, object, fresh);
    const last = names.at(-1), rest = names.slice(0, -1);
    if (/^1\u0001?_/.test(last)) return this.along(rest, of, object, fresh);
    for (const [i, a] of this.know.info.entries()) if (a.t === object && a.name === last) {
      const mine = fresh && new Map(fresh), v = this.along(rest, of, a.s, mine);
      if (v) { mine?.forEach((o, l) => fresh.set(l, o)); return a.zero ? new Map() : this.apply([i], v); }
    }
    return null;
  }
  word(v) { return v.size === 1 && [...v][0][1] === 1 ? [...v][0][0].split('|')[0] : null; }
  rows(o) { if (!this.at.has(o)) this.at.set(o, new Rows()); return this.at.get(o); }
  /** Adds an equation v = 0 at an object, and everything arrows make of it. */
  assert(object, v, depth = 4) {
    if (!v.size || !this.rows(object).add(v) || !depth) return;
    for (const i of this.out.get(object) ?? []) this.assert(this.know.info[i].t, this.apply([i], v), depth - 1);
  }
  /** Is v = 0 at this object? {} when it follows directly, {inject: arrow} after cancelling one, or null. */
  zero(object, v, cancel = true) {
    if (this.rows(object).has(v)) return {};
    if (cancel) for (const { w } of this.know.monos.values()) if (w.s === object && this.rows(w.t).has(this.apply(w.list, v))) return { inject: w.list };
    return null;
  }
  /** Why some element goes to v under this composite: {epi}, {exact: next arrow}, or null. */
  liftable(list, v, object) {
    const { epis, exact, info, split } = this.know, w = { list, s: info[list[0]].s, t: object, zero: false };
    if (split(epis, w)) return { epi: list };
    const key = list.join(',');
    for (const pair of exact.keys()) {
      const [a, b] = pair.split('|');
      if (a !== key && this.name(a.split(',').map(Number).filter((x) => !Number.isNaN(x)))?.join(',') !== key) continue;
      if (b.startsWith('0')) return { epi: list };
      const next = b.split(',').map(Number);
      if (next.some(Number.isNaN)) continue;
      const got = this.zero(info[next.at(-1)].t, this.apply(next, v));
      if (got) return { exact: next, object };
    }
    return null;
  }
  /** An exact row that starts with a zero arrow: what the next arrow kills comes from there, and so is 0. sum is that arrow at a letter. */
  zeroLift(sum, from, v, object) {
    const t = sum.length === 1 && sum[0][0] === 1 ? sum[0][1] : null, { info, exact } = this.know;
    if (!t?.arrow || t.arrow.length !== 1 || t.of.length !== 1 || !t.of[0][1].letter) return null;
    for (const [i, a] of info.entries()) if (a.s === from && a.t === object && a.name === t.arrow[0]) for (const pair of exact.keys()) {
      const [u, w] = pair.split('|');
      if ((u !== String(i) && u !== `0\u0003${from}\u0003${object}`) || w.startsWith('0')) continue;
      const next = w.split(',').map(Number);
      if (this.zero(info[next.at(-1)].t, this.apply(next, v))) return { exact: next, object };
    }
    return null;
  }
  /** Everything of the form arrows(letter) at an object. */
  terms(object, depth = 3) {
    const out = new Map(), go = (o, v, d) => { if (o === object) for (const k of v.keys()) out.set(k, v); if (d) for (const i of this.out.get(o) ?? []) { const x = this.apply([i], v); if (x.size) go(this.know.info[i].t, x, d - 1); } };
    for (const [l, o] of this.letters) go(o, new Map([[`|${l}`, 1]]), depth);
    return [...out.values()];
  }
  /** Is v, an element at the end of this composite, the image of something we can name? */
  reached(list, v, object) {
    const rows = this.rows(object).copy();
    for (const t of this.terms(this.know.info[list[0]].s)) rows.add(this.apply(list, t));
    return rows.has(v);
  }

  /* ---- from elements back to arrows ---- */
  same(a, list) { const b = this.name(list); return b !== null && a === b.join(','); }
  /** A letter taken in this object about which nothing is assumed but that these composites send it to 0. */
  *generic(object, allowed = []) { for (const [l, only] of this.taken) if (this.letters.get(l) === object && only.every((w) => w !== null && allowed.some((x) => this.same(w, x)))) yield l; }
  mono(w) { for (const l of this.generic(w.s, [w.list])) if (this.rows(w.s).has(new Map([[`|${l}`, 1]]))) return { kind: 'mono', letter: l, w }; return null; }
  epi(w) { for (const l of this.generic(w.t)) if (this.reached(w.list, new Map([[`|${l}`, 1]]), w.t)) return { kind: 'epi', letter: l, w }; return null; }
  exact(u, v) { if (v.zero) return this.epi(u); if (u.zero) return this.mono(v); for (const l of this.generic(u.t, [v.list])) if (this.reached(u.list, new Map([[`|${l}`, 1]]), u.t)) return { kind: 'exact', letter: l, u, v }; return null; }
  equal(u, v) {
    const val = (w, l) => (w.zero ? new Map() : this.apply(w.list, new Map([[`|${l}`, 1]])));
    for (const l of this.generic(u.s)) if (this.zero(u.t, add(val(u, l), val(v, l), -1), false)) return { kind: 'equal', letter: l, u, v };
    return null;
  }
}

/* ---- going over a step ---- */
export const statements = (s) => s.diagram.slice(2, 2 + s.diagram[1]).filter((c) => !blank(c[2])).flatMap((c) => { const { elements, object } = splitElements(c[2]); return elements.map((e) => ({ object: normal(object), name: object, links: chain(e) })); });

/**
 * Checks what a step says about elements against what is known. Returns {log, says} or {why}.
 * taken: letters that may not be used as new ones, because an arrow or an object has that name.
 */
export function weighStep(E, s, names) {
  const log = [], says = [], todo = [];
  for (const st of statements(s)) {
    const read1 = st.links.map(read);
    if (read1.some((x) => !x)) return { why: `$${st.links.join(' = ')}$ can not be read as an element.` };
    todo.push({ ...st, sums: read1 });
  }
  // Letters nobody has met: where do they live?
  const fresh = new Map(), readable = (st) => { const f = new Map(fresh), v = st.sums.map((x) => E.value(x, st.object, f)); if (v.some((x) => !x)) return null; f.forEach((o, l) => fresh.set(l, o)); return v; };
  const later = [...todo].sort((a, b) => b.sums.some((x) => x.length === 1 && x[0][1].letter) - a.sums.some((x) => x.length === 1 && x[0][1].letter));
  for (const st of later) if (!readable(st)) return { why: `Nothing before this step shows that $${st.links.find((l, k) => !E.value(st.sums[k], st.object, new Map(fresh))) ?? st.links[0]}$ is an element of $${st.name}$.` };
  for (const l of fresh.keys()) if (names.has(l)) return { why: `The letter $${l}$ is already in use.` };
  const links = todo.flatMap((st) => st.sums.slice(1).map((b, k) => ({ st, object: st.object, a: st.sums[k], b, text: `${st.links[k]} = ${st.links[k + 1]}`, ta: st.links[k], tb: st.links[k + 1] })));
  const has = (x, l) => lettersOf(x.a).has(l) || lettersOf(x.b).has(l), anyNew = (sum) => [...lettersOf(sum)].some((l) => fresh.has(l) && !E.letters.has(l));
  const learn = (x) => { log.push(x); E.learn(x); };
  const nameOf = (list) => [...list].reverse().map((i) => E.know.info[i].name.split('\u0002').map((f) => join(f.split('\u0001').map((t) => ({ t })))).join(' \\circ ')).join(' \\circ ');
  // Old letters first: these equations have to follow. Then new letters, one after the other.
  const settle = () => { for (let go = true; go;) { go = false; for (const x of links) if (!x.done && !anyNew(x.a) && !anyNew(x.b)) { const v = add(E.value(x.a, x.object), E.value(x.b, x.object), -1), ok = E.zero(x.object, v); if (ok) { x.done = true; go = true; const known = !v.size && x.ta !== x.tb ? 'arrows' : !E.rows(x.object).has(v) || ok.inject ? 'inject' : 'known'; says.push({ x, how: ok.inject ? { inject: nameOf(ok.inject), at: ok.inject } : { [known]: true } }); learn({ object: x.object, a: x.a, b: x.b }); } } } };
  settle();
  for (let left = [...fresh.keys()]; left.length;) {
    let did = false;
    for (const l of left) {
      const mine = links.filter((x) => !x.done && has(x, l)), object = fresh.get(l), alone = (sum) => [...lettersOf(sum)].every((y) => y === l), solo = (x) => { const f = new Map([[l, object]]); return [E.value(x.a, x.object, f), E.value(x.b, x.object, f)]; };
      if (mine.some((x) => [...lettersOf(x.a), ...lettersOf(x.b)].some((y) => y !== l && fresh.has(y) && !E.letters.has(y)))) continue;
      const one = (v) => v?.size === 1 && [...v][0][1] === 1 && [...v][0][0].endsWith(`|${l}`) ? [...v][0][0].split('|')[0] : null;
      let reason = null;
      for (const x of mine) { // l = expression, or arrows(l) = expression
        for (const [p, q, tq] of [[x.a, x.b, x.tb], [x.b, x.a, x.ta]]) {
          if (lettersOf(q).has(l)) continue;
          const w = one(E.value(p, x.object, new Map([[l, object]]))), v = E.value(q, x.object);
          if (w === null && v?.size) { const how = E.zeroLift(p, object, v, x.object); if (how) { reason = { ...how, x, of: tq }; break; } }
          if (w === null || !v) continue;
          if (w === '') { reason = { define: true, x }; break; }
          if (!v.size && !lettersOf(q).size) continue; // that is an assumption, not a lift
          const how = E.liftable(w.split(',').map(Number), v, x.object);
          if (how) { reason = { ...how, x, of: tq }; break; }
        }
        if (reason) break;
      }
      if (!reason) { // taken: every equation about it says that arrows send it to 0
        const zero = mine.every((x) => { const [a, b] = solo(x); return alone(x.a) && alone(x.b) && a && b && ((one(a) !== null && one(a) !== '' && !b.size) || (one(b) !== null && one(b) !== '' && !a.size)); });
        if (!zero) continue;
        learn({ letter: l, object, taken: true });
        for (const x of mine) { x.done = true; const [a] = solo(x); learn({ object: x.object, a: a.size ? x.a : x.b, b: a.size ? x.b : x.a, of: l }); }
        says.push({ take: l, name: todo.find((st) => st.object === object)?.name ?? object, with: mine.map((x) => x.text) });
      } else {
        learn({ letter: l, object }); reason.x.done = true; learn({ object: reason.x.object, a: reason.x.a, b: reason.x.b });
        says.push({ lift: l, name: todo.find((st) => st.object === object)?.name ?? object, text: reason.x.text, ...(reason.define ? { define: true } : reason.epi ? { epi: nameOf(reason.epi) } : { exact: nameOf(reason.exact), of: reason.of, at: reason.x.st.name }) });
      }
      left = left.filter((y) => y !== l); did = true; settle(); break;
    }
    if (!did) return { why: `Nothing before this step gives an element $${left[0]}$ like that.` };
  }
  const open = links.find((x) => !x.done);
  if (open) return { why: `$${open.text}$ does not follow from what is known so far.` };
  return { log, says: says.filter((x) => !x.how?.known).map((x) => (x.how ? { text: x.x.text, at: x.x.st.name, ...(x.how.inject && x.how.at ? { inject: x.how.inject } : { arrows: true, text: x.x.st.links.join(' = ') }) } : x)).filter((x, i, l) => !x.arrows || l.findIndex((y) => y.arrows && y.text === x.text) === i) };
}
