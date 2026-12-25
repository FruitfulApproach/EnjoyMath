// A drawing read as one statement, with nothing proved: a dotted arrow is "there is", then a solid one is
// "for every", then a dashed one is "there is" (with "!": exactly one). What is drawn is what it says:
//
//   given the things the dotted arrows run between,
//   there are [dotted] such that [what is drawn of them], and
//   for every [solid]: if [what is drawn of those], then there is [dashed] such that [what is drawn of those].
//
// Read as a definition, the dotted arrows are what is being defined: they are given, with what they run between,
// and the rest is what it means for them to be so.
//
// Without dashed arrows, or without dotted ones, the solid things are given too.
//
// A dashed arrow with the name and the ends of another arrow is that arrow, not a new one: it says that the
// equations it is in hold. No DOM in here.
import { derive } from './session.js';
import { t, v, show } from './mm0.js';
import { meanings } from './styles.js';
import { sentence, tex as texOf } from './words.js';
import { conj, rename } from './deduce.js';

const mentioned = (e, out = new Set()) => { if (e.v !== undefined) out.add(e.v); else e.a.forEach((x) => mentioned(x, out)); return out; };

/**
 * null when nothing is dotted or dashed; otherwise {expr, free, bound, mm0, english, brief}. english says every
 * condition as a sentence of its own, and is what a node keeps; brief says the same in fewer words, for the page.
 */
export function statement(m, { define = false } = {}) {
  const d = derive(m), cells = Object.values(m.cells).filter((c) => !c.gone), term = (id) => d.info.get(id)?.term;
  const own = (c) => c.kind === 'arrow' && !c.image && !c.fold && term(c.id)?.v !== undefined;
  const dashed = cells.filter((c) => own(c) && meanings(c).some((s) => s.exists)), dotted = cells.filter((c) => own(c) && meanings(c).some((s) => s.hypExists));
  if (!dashed.length && !dotted.length) return null;
  const three = dashed.length && (dotted.length || define), level = new Map(), outer = new Set(dotted.flatMap((c) => [c.src, c.tgt]).map((id) => term(id)?.v));
  const given = new Set(define ? dotted.map((c) => term(c.id).v) : []);
  const isDashed = new Set(dashed.map((c) => c.id)), others = new Set(cells.filter((c) => own(c) && !isDashed.has(c.id)).map((c) => term(c.id).v)), fresh = dashed.filter((c) => !others.has(term(c.id).v));
  if (!define) for (const c of dotted) level.set(term(c.id).v, 1);
  for (const c of fresh) level.set(term(c.id).v, 3);
  if (three) for (const c of cells) { const x = term(c.id); if (x?.v !== undefined && !level.has(x.v) && !given.has(x.v) && d.info.get(c.id).made === 'assumed' && !(c.kind === 'object' && outer.has(x.v))) level.set(x.v, 2); }
  const of = (e) => Math.max(0, ...[...mentioned(e)].map((n) => level.get(n) ?? 0));

  // What is drawn: the assumptions the logic reads, and for the dashed arrows their ends and their equations.
  const facts = d.assumed.filter((e) => e.t !== 'ex'), catOf = (c) => d.info.get(c.kind === 'object' ? c.id : c.src)?.typing?.says.a[1];
  const path = (p, C) => p.map(term).reduceRight((acc, f) => (acc ? t('comp', C, acc, f) : f), null);
  const claims = [], hom = (c) => { const C = catOf(m.cells[c.src]); return C && term(c.src) && term(c.tgt) ? [t('hom', term(c.id), term(c.src), term(c.tgt), C)] : []; };
  claims.push(...fresh.flatMap(hom));
  for (const q of m.equations) {
    const ids = [...q.l, ...q.r];
    if (!ids.some((id) => isDashed.has(id)) || !ids.every((id) => m.cells[id] && !m.cells[id].gone && term(id))) continue;
    const C = catOf(m.cells[m.cells[q.l[0]].src]);
    if (C) claims.push(t('eq', path(q.l, C), path(q.r, C)));
  }
  if (dashed.length && !claims.length) claims.push(...dashed.flatMap(hom));
  const seen = new Set(), L = [[], [], [], []];
  const place = (list, at) => { for (const e of list) if (!seen.has(show(e))) { seen.add(show(e)); L[at(e)].push(e); } };
  place(claims, () => 3); place(facts, of);

  const tex = new Map(d.texOf), names = (n) => [...level].filter(([, l]) => l === n).map(([x]) => x);
  const wrap = (op, vars, body) => vars.reduceRight((acc, x) => t(op, v(x), acc), body);
  const only = fresh.some((c) => /!/.test(c.label ?? ''));
  let core = null;
  if (dashed.length) {
    const P = conj(L[3]), us = names(3);
    core = wrap('ex', us, P);
    if (only) {
      // Any two that fit are equal.
      const again = (mark, ticks) => us.reduce((e, u) => { tex.set(`${u}_${mark}`, `${tex.get(u) ?? u}${ticks}`); return rename(e, u, `${u}_${mark}`); }, P);
      const same = conj(us.map((u) => t('eq', v(`${u}_1`), v(`${u}_2`))));
      core = t('an', core, wrap('al', [...us.map((u) => `${u}_1`), ...us.map((u) => `${u}_2`)], t('im', t('an', again(1, "'"), again(2, "''")), same)));
    }
  }
  const mid = core && wrap('al', names(2), L[2].length ? t('im', conj(L[2]), core) : core);
  const said = define ? mid : dotted.length ? wrap('ex', names(1), conj([...L[1], ...(mid ? [mid] : [])])) : mid;
  const expr = define ? conj([...L[0], ...(said ? [said] : [])]) : L[0].length ? t('im', conj(L[0]), said) : said;

  const free = [...mentioned(expr)].filter((n) => !level.has(n) && !/_[12]$/.test(n) || (!level.has(n) && !tex.has(n)));
  const bound = [...mentioned(expr)].filter((n) => !free.includes(n));
  const mm0 = `def ${define ? 'defined' : 'says'} (${free.join(' ')}: set)${bound.length ? ` {${bound.map((n) => `.${n}`).join(' ')}: set}` : ''}: wff =\n$ ${show(expr)} $;`;

  const s = (e) => `${sentence(e, tex)}.`, list = (ns) => ns.map((n) => `$${tex.get(n) ?? n}$`).join(', ');
  let tree = [];
  if (dashed.length) {
    const there = fresh.length ? `there is ${only ? 'exactly one ' : ''}${list(names(3))} such that` : '', items = L[3].map(s);
    tree = L[2].length ? [{ text: 'if', items: L[2].map(s) }, { text: there ? `then ${there}` : 'then', items }] : there ? [{ text: there, items }] : items;
    if (names(2).length) tree = [{ text: `for every ${list(names(2))}`, items: tree }];
  }
  if (dotted.length && !define) tree = [{ text: `there ${names(1).length > 1 ? 'are' : 'is'} ${list(names(1))} such that`, items: [...L[1].map(s), ...tree] }];
  const english = [...(L[0].length ? [{ head: 'Given', items: L[0].map(s) }] : []), { head: define ? 'This is defined to mean' : 'It says', items: tree.length ? tree : ['Nothing more.'] }];
  return { expr, free, bound, mm0, english, brief: brief({ L, names, define, only, tex }) };
}

const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0] ?? '');
/** The statement with every variable introduced together with what it is: "for every object Y and f : X → Y, …". */
function brief({ L, names, define, only, tex }) {
  const say = (e) => sentence(e, tex), end = (e) => `${say(e)}.`, m = (e) => texOf(e, tex);
  const arrow = (e) => `$${m(e.a[0])} : ${m(e.a[1])} \\to ${m(e.a[2])}$`, cats = L[0].filter((e) => e.t === 'cat');
  // The things of one level as they are introduced, and the conditions that are left.
  const intro = (n) => {
    const mine = new Set(names(n)), typing = (e) => (e.t === 'obj' || e.t === 'hom') && mine.has(e.a[0].v);
    const objects = L[n].filter((e) => e.t === 'obj' && typing(e)), homs = L[n].filter((e) => e.t === 'hom' && typing(e)), where = (e) => (cats.length > 1 ? ` of $${m(e.a[1])}$` : '');
    return { many: objects.length + homs.length > 1, things: and([...objects.map((e) => `object $${m(e.a[0])}$${where(e)}`), ...homs.map(arrow)]), rest: L[n].filter((e) => !typing(e)) };
  };
  // Given: the things of each category, then whatever else is supposed.
  const given = cats.map((e) => `a category $${m(e.a[0])}$`);
  for (const [t, at, one, more] of [['obj', 1, 'an object', 'objects'], ['hom', 3, 'a morphism', 'morphisms']]) {
    const by = new Map();
    for (const e of L[0].filter((x) => x.t === t)) by.set(m(e.a[at]), [...(by.get(m(e.a[at])) ?? []), t === 'obj' ? `$${m(e.a[0])}$` : arrow(e)]);
    for (const [C, list] of by) given.push(`${list.length > 1 ? more : one} ${and(list)}${cats.length > 1 || t === 'obj' ? ` of $${C}$` : ''}`);
  }
  given.push(...L[0].filter((e) => !['cat', 'obj', 'hom'].includes(e.t)).map(say));
  const there = (n, one, items) => { const { many, things } = intro(n), text = `there ${many && !one ? 'are' : 'is'} ${one ? 'exactly one ' : ''}${things}`; return items.length ? { text: `${text} such that`, items } : `${text}.`; };
  let tree = L[3].length ? (names(3).length ? [there(3, only, intro(3).rest.map(end))] : L[3].map(end)) : [];
  if (tree.length && (names(2).length || L[2].length)) {
    const { things, rest } = intro(2), head = `${things ? `for every ${things}` : 'if'}${rest.length ? `${things ? ' such that ' : ' '}${and(rest.map(say))}` : ''}`;
    const [x, ...others] = tree;
    tree = others.length ? [{ text: head, items: tree }] : typeof x === 'string' ? [`${head}, ${x}`] : [{ ...x, text: `${head}, ${x.text}` }];
  }
  if (names(1).length && !define) tree = [there(1, false, [...intro(1).rest.map(end), ...tree])];
  return [...(given.length ? [{ head: 'Given', items: given }] : []), { head: define ? 'This is defined to mean' : 'It says', items: tree.length ? tree : ['Nothing more.'] }];
}
