// Elements of objects in a concrete category: a label "x, y \in X" says that x and y are elements of X. Shared with the workflow.
// A category is concrete when forgetful functors of the database lead from it to Set.
import { chain, modular } from './modules.js';
import { blank, factors, lex, normal, splitElements, joinElements } from './labels.js';

/** The slugs of all concrete categories, each with the functors that lead to Set. */
export function concrete(functors) {
  const way = new Map([['set', []]]);
  for (let more = true; more;) { more = false; for (const f of functors) if (f.forgetful && !way.has(f.domain) && way.has(f.codomain)) { way.set(f.domain, [f.slug, ...way.get(f.codomain)]); more = true; } }
  return way;
}

const LETTER = /\\(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega)(?![a-zA-Z])/;
/** Every letter in use in these labels, elements included. */
export const used = (labels) => new Set(labels.filter((l) => !blank(l)).flatMap((l) => { const { elements, object } = splitElements(l); return [object, ...elements]; }).flatMap((l) => lex(l).filter((x) => x.v).map((x) => x.t)));
/** A -> a, then b, c, … Letters already in use are passed over. */
export function letterFor(object, taken) {
  const inside = object.match(/^[A-Za-z\\{}]+\(([^()]+)\)$/)?.[1] ?? object; // in U(G) it is G that counts
  const greek = inside.match(LETTER)?.[0], plain = inside.replace(/\\(?:operatorname|mathrm|text\w*)\{[^{}]*\}|\\(?:math\w+|overline|bar|hat|tilde|widetilde|widehat|vec)\b|\\[a-zA-Z]+/g, ' ').match(/[A-Za-z]/)?.[0];
  if (greek && !plain) { let x = greek.replace(/\\([A-Z])/, (_, c) => `\\${c.toLowerCase()}`); while (taken.has(x)) x += "'"; return x; }
  const first = (plain ?? 'x').toLowerCase().charCodeAt(0) - 97;
  for (let primes = ''; ; primes += "'") for (let k = 0; k < 26 - first; k++) { const x = String.fromCharCode(97 + first + k) + primes; if (!taken.has(x)) return x; }
}
/** The label of cell i after taking one more element of it. */
export function take(q, i) {
  const { elements, object } = splitElements(q[2 + i][2]);
  return joinElements([...elements, letterFor(object, used(q.slice(2).map((c) => c[2])))], object);
}
/** f and x give f(x); g \circ f and x give (g \circ f)(x); an identity gives x back. */
export function valueOf(arrow, x) {
  const f = arrow.trim();
  if (/^1_/.test(f) || /^(?:\\mathrm\{id\}|\\id)(?![a-zA-Z])/.test(f)) return x;
  if (f === '0') return '0';
  const parts = factors(lex(f)), simple = parts.length === 1 && !parts[0].some((t) => /^(?:[+\-,/]|\\(?:times|otimes|oplus|cdot))$/.test(t.t)), pair = /^\((.*)\)$/.test(x) && factors(lex(x)).length === 1 && lex(x).some((t) => t.t === ',');
  return `${simple ? f : `(${f})`}${pair ? x : `(${x})`}`;
}
/** Elements at the start of arrow e go to its end: the new label there, or null when there is nothing new to say. */
export function mapped(q, e) {
  const [s, t, f] = q[2 + e], from = splitElements(q[2 + s]?.[2]), to = splitElements(q[2 + t]?.[2]);
  if (!from.elements.length || blank(f) || blank(q[2 + t]?.[2])) return null;
  const have = new Set(to.elements.flatMap(chain).map(normal)), next = [...to.elements];
  // "z = g(y)" goes to "f(z) = f(g(y))"
  for (const x of from.elements) { const y = chain(x).map((t) => (t === '0' ? '0' : valueOf(f, t))); if (!y.every((t) => t === '0' || have.has(normal(t)))) { y.forEach((t) => have.add(normal(t))); next.push(y.join(' = ')); } }
  return next.length > to.elements.length ? joinElements(next, to.object) : null;
}

/** The other way: a new element at the start of arrow e that goes to the last element at its end. {at: label} for both cells, or null. */
export function lifted(q, e) {
  const [s, t, f] = q[2 + e], to = splitElements(q[2 + t]?.[2]), from = splitElements(q[2 + s]?.[2]);
  if (!to.elements.length || blank(f) || blank(q[2 + s]?.[2])) return null;
  const open = to.elements.map((x, i) => [i, chain(x)]).filter(([, c]) => !c.includes('0') && !c.some((x) => x.startsWith(`${f}(`) || x.startsWith(`(${f})(`))).at(-1);
  if (!open) return null;
  const x = letterFor(from.object, used(q.slice(2).map((c) => c[2]))), next = [...to.elements];
  next[open[0]] = [...open[1], valueOf(f, x)].join(' = ');
  return { [s]: joinElements([...from.elements, x], from.object), [t]: joinElements(next, to.object) };
}

/* ---- checking ---- */
const nodes = (s) => s.diagram.slice(2, 2 + s.diagram[1]).map((c) => c[2]).filter((l) => !blank(l)).map((l) => ({ raw: splitElements(l), object: normal(l) })).filter((x) => x.raw.elements.length);
export const mentions = (s) => nodes(s).length > 0;
/** Does step b say everything about elements that a says? Longer chains of equalities will do. */
export const covers = (a, b) => { const said = nodes(b).map((x) => [x.object, x.raw.elements.map((e) => chain(e).map(normal))]); return nodes(a).every((x) => x.raw.elements.every((e) => { const c = chain(e).map(normal); return said.some(([o, l]) => o === x.object && l.some((y) => c.every((z) => y.includes(z)))); })); };
/** Does step b have every element that a writes down? */
export function includes(a, b) {
  const have = new Set(nodes(b).flatMap((x) => x.raw.elements.map((e) => `${normal(e)}|${x.object}`)));
  return nodes(a).every((x) => x.raw.elements.every((e) => have.has(`${normal(e)}|${x.object}`)));
}
/**
 * Goes over the verdicts of a chase. An element is accepted when the hypotheses or an earlier step have it, when it is the
 * value of an arrow at such an element, or when it is a new letter: "let x be an element of X". The last kind is only
 * assumed, since X may be empty, so what is to be proved can not rest on it.
 * carried(i) are diagrams whose elements step i may use: the image under a forgetful functor.
 */
export function weigh(verdicts, steps, theorem, cats, carried = () => []) {
  const last = theorem.steps.length - 1;
  if (![...steps, ...theorem.steps].some(mentions)) return verdicts;
  const known = new Map(), at = (c, o) => { const k = `${c}|${o}`; if (!known.has(k)) known.set(k, new Map()); return known.get(k); };
  const learn = (s, info) => nodes(s).forEach((x) => x.raw.elements.forEach((e) => { const m = at(s.category, x.object); if (!m.has(normal(e))) m.set(normal(e), info(x, e)); }));
  theorem.steps.slice(0, last).forEach((s) => learn(s, (x, e) => ({ text: e, free: false, at: null })));
  const labels = (list) => list.flatMap((s) => s.diagram.slice(2).map((c) => c[2]));
  return verdicts.map((v, i) => {
    const s = steps[i], news = [], uses = new Set(v?.uses);
    if (v?.is === 'premise') learn(s, (x, e) => ({ text: e, free: false, at: i }));
    for (const made of carried(i)) learn(made, (x, e) => ({ text: e, free: true, at: i }));
    if (!mentions(s) || modular(cats(s.category))) return v; // modules have more to say: see modules.js
    if (!cats(s.category)?.concrete) return v && { ...v, is: 'hand', why: 'Only objects of a concrete category have elements.' };
    let open = nodes(s).flatMap((x) => x.raw.elements.map((e) => ({ e, key: normal(e), object: x.object, name: x.raw.object })));
    const arrows = [...steps.slice(0, i), s].filter((t) => t.category === s.category).flatMap((t) => t.diagram.slice(2 + t.diagram[1]).filter((c) => c[0] < t.diagram[1] && c[1] < t.diagram[1] && !blank(c[2]) && !blank(t.diagram[2 + c[0]][2]) && !blank(t.diagram[2 + c[1]][2])).map((c) => ({ f: c[2], from: normal(t.diagram[2 + c[0]][2]), to: normal(t.diagram[2 + c[1]][2]) })));
    // Letters nobody has used yet are taken here.
    const before = used(labels([...theorem.steps, ...steps.slice(0, i)])), fresh = (x) => { const t = lex(x.e); return t.length === 1 && t[0].v && !before.has(t[0].t) && !used(s.diagram.slice(2 + s.diagram[1]).map((c) => c[2])).has(t[0].t); };
    for (let go = true; go;) {
      go = false;
      open = open.filter((x) => {
        const m = at(s.category, x.object), old = m.get(x.key);
        if (old) { if (old.at !== null && old.at < i) uses.add(old.at); go = true; return false; }
        for (const a of arrows) if (a.to === x.object) for (const y of at(s.category, a.from).values()) if (y.text && normal(valueOf(a.f, y.text)) === x.key) { if (y.at !== null && y.at < i) uses.add(y.at); m.set(x.key, { text: x.e, free: y.free, at: i }); go = true; return false; }
        return true;
      });
      if (!go) { const k = open.findIndex(fresh); if (k >= 0) { const [x] = open.splice(k, 1); before.add(lex(x.e)[0].t); at(s.category, x.object).set(x.key, { text: x.e, free: true, at: i }); news.push(joinElements([x.e], x.name)); go = true; } }
    }
    if (!v) return v;
    if (open.length) return { ...v, is: 'hand', uses: [...uses], why: `Nothing before this step shows that $${open[0].e}$ is an element of $${open[0].name}$.` };
    const goal = theorem.steps[last], free = i === steps.length - 1 && mentions(goal) && nodes(goal).some((x) => x.raw.elements.some((e) => at(goal.category, x.object).get(normal(e))?.free));
    if (free) return { ...v, is: 'hand', uses: [...uses], why: 'This rests on an element that was only assumed to exist.' };
    return { ...v, uses: [...uses].sort((a, b) => a - b), ...(news.length && { takes: news }) };
  });
}
