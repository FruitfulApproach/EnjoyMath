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
// Without dashed arrows, or without dotted ones, the solid things are given too. No DOM in here.
import { derive } from './session.js';
import { t, v, show } from './mm0.js';
import { meanings } from './styles.js';
import { sentence } from './words.js';
import { conj, rename } from './deduce.js';

const mentioned = (e, out = new Set()) => { if (e.v !== undefined) out.add(e.v); else e.a.forEach((x) => mentioned(x, out)); return out; };

/** null when nothing is dotted or dashed; otherwise {expr, free, bound, mm0, english}. */
export function statement(m, { define = false } = {}) {
  const d = derive(m), cells = Object.values(m.cells).filter((c) => !c.gone), term = (id) => d.info.get(id)?.term;
  const own = (c) => c.kind === 'arrow' && !c.image && !c.fold && term(c.id)?.v !== undefined;
  const dashed = cells.filter((c) => own(c) && meanings(c).some((s) => s.exists)), dotted = cells.filter((c) => own(c) && meanings(c).some((s) => s.hypExists));
  if (!dashed.length && !dotted.length) return null;
  const three = dashed.length && (dotted.length || define), level = new Map(), outer = new Set(dotted.flatMap((c) => [c.src, c.tgt]));
  const given = new Set(define ? dotted.map((c) => c.id) : []);
  if (!define) for (const c of dotted) level.set(term(c.id).v, 1);
  for (const c of dashed) level.set(term(c.id).v, 3);
  if (three) for (const c of cells) { const x = term(c.id); if (x?.v !== undefined && !level.has(x.v) && !given.has(c.id) && d.info.get(c.id).made === 'assumed' && !(c.kind === 'object' && outer.has(c.id))) level.set(x.v, 2); }
  const of = (e) => Math.max(0, ...[...mentioned(e)].map((n) => level.get(n) ?? 0));

  // What is drawn: the assumptions the logic reads, and for the dashed arrows their ends and their equations.
  const facts = d.assumed.filter((e) => e.t !== 'ex'), catOf = (c) => d.info.get(c.kind === 'object' ? c.id : c.src)?.typing?.says.a[1];
  const path = (p, C) => p.map(term).reduceRight((acc, f) => (acc ? t('comp', C, acc, f) : f), null);
  const isDashed = new Set(dashed.map((c) => c.id));
  for (const c of dashed) { const C = catOf(m.cells[c.src]); if (C && term(c.src) && term(c.tgt)) facts.push(t('hom', term(c.id), term(c.src), term(c.tgt), C)); }
  for (const q of m.equations) {
    const ids = [...q.l, ...q.r];
    if (!ids.some((id) => isDashed.has(id)) || !ids.every((id) => m.cells[id] && !m.cells[id].gone && term(id))) continue;
    const C = catOf(m.cells[m.cells[q.l[0]].src]);
    if (C) facts.push(t('eq', path(q.l, C), path(q.r, C)));
  }
  const seen = new Set(), L = [[], [], [], []];
  for (const e of facts) { if (!seen.has(show(e))) { seen.add(show(e)); L[of(e)].push(e); } }

  const tex = new Map(d.texOf), names = (n) => [...level].filter(([, l]) => l === n).map(([x]) => x);
  const wrap = (op, vars, body) => vars.reduceRight((acc, x) => t(op, v(x), acc), body);
  const only = dashed.some((c) => /!/.test(c.label ?? ''));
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
    const there = { text: `there is ${only ? 'exactly one ' : ''}${list(names(3))} such that`, items: L[3].map(s) };
    tree = L[2].length ? [{ text: 'if', items: L[2].map(s) }, { ...there, text: `then ${there.text}` }] : [there];
    if (names(2).length) tree = [{ text: `for every ${list(names(2))}`, items: tree }];
  }
  if (dotted.length && !define) tree = [{ text: `there ${names(1).length > 1 ? 'are' : 'is'} ${list(names(1))} such that`, items: [...L[1].map(s), ...tree] }];
  const english = [...(L[0].length ? [{ head: 'Given', items: L[0].map(s) }] : []), { head: define ? 'This is defined to mean' : 'It says', items: tree.length ? tree : ['Nothing more.'] }];
  return { expr, free, bound, mm0, english };
}
