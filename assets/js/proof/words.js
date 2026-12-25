// The proof tree in English. Math is between $ signs, for the page to typeset.
import { show } from './mm0.js';
import { arrowFor } from './styles.js';

/** The LaTeX of a category: a script letter, or a name such as Set upright. */
export const catTex = (c) => (/^[A-Z]$/.test(c) ? `\\mathcal{${c}}` : /^[A-Za-z-]{2,}$/.test(c) ? `\\mathrm{${c}}` : c);
const GROUPS = /\{[^{}]*\}|\([^()]*\)|\[[^[\]]*\]/g;
/** Is this more than one piece, so that it needs brackets beside something else? */
function loose(s) {
  let was; do { was = s; s = s.replace(GROUPS, ''); } while (s !== was);
  return /\\(?:circ|times|otimes|oplus|sqcup|cup|cap|cdot|to)(?![A-Za-z])|[-+*∘×⊗⊕]/.test(s);
}
/** A pattern such as F(.), F. or \\operatorname{Hom}(., X) with something put for the point. */
export function fill(pattern, what) {
  return pattern.replace(/(\S?)(\s*)\.(\s*)(\S?)/g, (_, before, s1, s2, after, at) => {
    const held = /[([{,]/.test(before) && /[)\]},]/.test(after), x = !held && loose(what) ? `(${what})` : what;
    const word = !s1 && /\\[A-Za-z]+$/.test(pattern.slice(0, at + before.length)) && /^[A-Za-z]/.test(x), run = !s2 && /\\[A-Za-z]+$/.test(x) && /[A-Za-z]/.test(after);
    return `${before}${s1}${word ? ' ' : ''}${x}${run ? ' ' : ''}${s2}${after}`;
  });
}
/** How a functor writes what it does: {objects, arrows}, each with a point for what it is applied to. */
export const written = (F) => ({ objects: F.objects ?? `${F.name}(.)`, arrows: F.arrows ?? `${F.name}(.)` });

/** latex: the name of each variable; for a functor F also "F obj" and "F map", how it is written. */
export function tex(e, latex, inner = false) {
  if (e.v !== undefined) return latex.get(e.v) ?? e.v;
  const x = (i, nested = true) => tex(e.a[i], latex, nested);
  if (e.t === 'comp') { const s = `${x(1)} \\circ ${x(2)}`; return inner ? `(${s})` : s; }
  if (e.t === 'idm') return `1_{${x(1, false)}}`;
  if (e.t === 'fold') return `\\mathrm{fold}_{${x(1, false)}}(${x(2, false)})`;
  if (e.t === 'fob' || e.t === 'fmap') {
    const pattern = latex.get(`${e.a[0].v} ${e.t === 'fob' ? 'obj' : 'map'}`), s = pattern ? fill(pattern, x(1, false)) : `${x(0)}(${x(1, false)})`;
    return inner && loose(s) ? `(${s})` : s;
  }
  return show(e);
}
export function sentence(e, latex) {
  const x = (i) => tex(e.a[i], latex);
  switch (e.t) {
    case 'cat': return `$${x(0)}$ is a category`;
    case 'obj': return `$${x(0)}$ is an object of $${x(1)}$`;
    case 'hom': return `$${x(0)} : ${x(1)} \\to ${x(2)}$ is a morphism of $${x(3)}$`;
    case 'eq': return `$${x(0)} = ${x(1)}$`;
    case 'fun': return `$${x(0)} : ${x(1)} \\to ${x(2)}$ is a functor`;
    case 'cof': return `$${x(0)} : ${x(1)}^{\\mathrm{op}} \\to ${x(2)}$ is a functor`;
    case 'mono': return `$${x(0)}$ is monic in $${x(1)}$`;
    case 'epi': return `$${x(0)}$ is epic in $${x(1)}$`;
    case 'init': return `$${x(0)}$ is an initial algebra of $${x(1)}$`;
    case 'conc': return `$${x(0)}$ is concrete: its objects are sets with structure, and its morphisms are maps`;
    case 'incl': return `$${x(0)}$ is the inclusion of a subset`;
    case 'ex': return `there is $${x(0)}$ such that ${sentence(e.a[1], latex)}`;
    case 'im': return `if ${sentence(e.a[0], latex)}, then ${sentence(e.a[1], latex)}`;
    case 'al': return `for every $${x(0)}$, ${sentence(e.a[1], latex)}`;
    case 'an': if (e.a[0].t === 'ex' && e.a[1].t === 'al') return `there is exactly one $${tex(e.a[0].a[0], latex)}$ such that ${sentence(e.a[0].a[1], latex)}`;
      return `${sentence(e.a[0], latex)}, and ${sentence(e.a[1], latex)}`;
    default: return `$${tex(e, latex)}$`;
  }
}
const KIND = { mono: 'a monomorphism', epi: 'an epimorphism', incl: 'an inclusion' };
/**
 * The assumptions, with a morphism and what kind of morphism it is said together: "f : X ↠ Y is an epimorphism of C"
 * for a morphism and its epi assumption. An assumed morphism is a variable, so this reads "for every epimorphism f".
 */
export function assumptions(hyps, latex) {
  const key = (e) => show(e), kinds = new Map();
  for (const e of hyps) if (KIND[e.t]) kinds.set(key(e.a[0]) + ' ' + key(e.a[1]), e);
  const told = new Set();
  const out = [];
  for (const e of hyps) {
    if (e.t === 'hom') {
      const k = kinds.get(key(e.a[0]) + ' ' + key(e.a[3]));
      if (k) {
        told.add(k);
        out.push(`$${tex(e.a[0], latex)} : ${tex(e.a[1], latex)} ${arrowFor(k.t)} ${tex(e.a[2], latex)}$ is ${KIND[k.t]} of $${tex(e.a[3], latex)}$`);
        continue;
      }
    }
    out.push(e);
  }
  return out.filter((e) => !told.has(e)).map((e) => (typeof e === 'string' ? e : sentence(e, latex)));
}
/**
 * What a step says, in few words: "f : X \\to Y in C", without a line for each end and for the category, and
 * "f : X \\twoheadrightarrow Y is epic in C". known: everything supposed or shown, to find the ends of a morphism.
 * all: name the objects too, even where a morphism beside them has them as its ends.
 */
export function briefly(list, known, latex, { all = false } = {}) {
  const x = (e) => tex(e, latex), same = (a, b) => show(a) === show(b);
  const homs = list.filter((e) => e.t === 'hom'), kinds = list.filter((e) => KIND[e.t]);
  const uses = (e, c) => (e.v !== undefined ? e.v === c.v : e.a.some((y) => uses(y, c)));
  const typed = (h, arrow) => `$${x(h.a[0])} : ${x(h.a[1])} ${arrow} ${x(h.a[2])}$`, of = (k, h) => same(k.a[0], h.a[0]) && same(k.a[1], h.a[3]);
  return list.flatMap((e) => {
    if (e.t === 'cat' && list.some((o) => o.t !== 'cat' && uses(o, e.a[0]))) return [];
    if (e.t === 'obj' && !all && homs.some((h) => same(h.a[3], e.a[1]) && (same(h.a[1], e.a[0]) || same(h.a[2], e.a[0])))) return [];
    if (e.t === 'hom') return kinds.some((k) => of(k, e)) ? [] : [`${typed(e, '\\to')} in $${x(e.a[3])}$`];
    const h = KIND[e.t] && known.find((o) => o.t === 'hom' && of(e, o));
    return [h ? sentence(e, latex).replace(`$${x(e.a[0])}$`, () => typed(h, arrowFor(e.t))) : sentence(e, latex)];
  });
}
const WHY = {
  eq_refl: 'everything equals itself', eq_sym: 'equality is symmetric', eq_trans: 'equality is transitive',
  id_hom: 'every object has an identity', comp_hom: 'composable morphisms have a composite', comp_cong: 'composing equals gives equals',
  comp_assoc: 'composition is associative', id_left: 'identities do nothing', id_right: 'identities do nothing',
  fun_obj: 'a functor sends objects to objects', fun_hom: 'a functor sends morphisms to morphisms',
  cof_obj: 'a functor sends objects to objects', cof_hom: 'this functor reverses morphisms', cof_comp: 'it preserves composition, in the other order', cof_id: 'a functor preserves identities',
  mono_cancel: 'a monic can be cancelled on the left', epi_cancel: 'an epic can be cancelled on the right',
  incl_cancel: 'an inclusion is injective, so it can be cancelled on the left', incl_unique: 'two objects have at most one inclusion between them',
  fold_hom: 'an initial algebra has an arrow to every algebra', fold_square: 'that arrow is a homomorphism', fold_unique: 'it is the only homomorphism',
  hom_cong: 'equal morphisms have the same ends', ex_intro: 'here is one, so there is one', al_gen: 'this holds whatever it is',
  ex_elim: 'there is such an arrow, and this follows whichever it is',
  ctx_id: 'suppose this', ctx_k: 'this holds anyway', ctx_and_intro: 'both hold', ctx_eq_refl: 'everything equals itself',
  ctx_eq_sym: 'equality is symmetric', ctx_eq_trans: 'equality is transitive', ctx_comp_cong: 'composing equals gives equals',
  ctx_fun_cong: 'applying a functor to equals gives equals', ctx_hom_cong: 'equal morphisms have the same ends',
  fun_comp: 'a functor preserves composition', fun_id: 'a functor preserves identities', fun_cong: 'applying a functor to equals gives equals',
};
/** The lines of the proof, each said once: [{n, text, why, from: [numbers]}]. */
export function steps(theorem, latex) {
  if (!theorem) return [];
  const lines = [], number = new Map();
  theorem.hyps.forEach((h) => { number.set(show(h), lines.length + 1); lines.push({ n: lines.length + 1, text: sentence(h, latex), why: 'assumed', from: [] }); });
  const walk = (p) => {
    if (number.has(show(p.says))) return number.get(show(p.says));
    const from = p.of.map(walk);
    if (p.ax === 'and_intro') return from.at(-1);
    // The bookkeeping of reasoning under a supposition is not a step a reader would write.
    if (/^(ax_|im_id|imp_curry|and_l|and_r|ctx_)|_c$/.test(p.ax)) return from.filter(Boolean).at(-1) ?? null;
    const n = lines.length + 1;
    number.set(show(p.says), n);
    lines.push({ n, text: sentence(p.says, latex), why: WHY[p.ax] ?? p.ax, from: [...new Set(from.filter(Boolean))] });
    return n;
  };
  walk(theorem.proof);
  return lines;
}
/** The log of what was done, as the sentences a mathematician would write. */
export function story(m, d) {
  const cat = (c) => `$${catTex(c)}$`;
  const name = (id) => d.name.get(id);
  const made = (c) => d.info.get(c.id)?.made;
  const out = [], seen = new Set();
  const category = (c) => { if (!seen.has(c)) { seen.add(c); out.push(`Let ${cat(c)} be a category.`); } };
  for (const e of m.log) {
    if (e.add !== undefined) {
      const c = m.cells[e.add];
      if (c.image || c.fold) continue;
      category(c.cat);
      if (c.kind === 'object') out.push(`Let $${name(c.id)}$ be an object of ${cat(c.cat)}.`);
      else if (c.kind === 'arrow') {
        const ends = `$${name(c.id)} : ${name(c.src)} \\to ${name(c.tgt)}$`;
        out.push(made(c) === 'composite' ? `Form the composite ${ends}; composable morphisms have one.` : made(c) === 'identity' ? `Take the identity ${ends}.` : `Let ${ends} be a morphism of ${cat(c.cat)}.`);
      }
    } else if (e.property !== undefined) {
      const P = (m.properties ?? []).find((x) => x.id === e.property);
      if (!P) continue;
      const f = name(P.of);
      out.push(P.kind === 'mono' ? `Suppose $${f}$ is monic: for every $x$ and $y$ with $${f} \\circ x = ${f} \\circ y$, $x = y$.`
        : P.kind === 'epi' ? `Suppose $${f}$ is epic: for every $x$ and $y$ with $x \\circ ${f} = y \\circ ${f}$, $x = y$.`
          : `Suppose $${f}$ is an initial algebra: for every algebra $b$ there is exactly one homomorphism from $${f}$ to $b$.`);
    } else if (e.fold !== undefined) {
      const c = m.cells[e.fold];
      if (c) out.push(`Take the homomorphism $${name(c.id)} : ${name(c.src)} \\to ${name(c.tgt)}$ that the initial algebra has into $${name(c.fold.to)}$.`);
    } else if (e.commute) out.push('Suppose the paths drawn so far commute.');
    else if (e.functor) {
      const F = m.functors.find((x) => x.id === e.functor);
      category(F.from); category(F.to);
      out.push(`Let $${F.name} : ${cat(F.from).slice(1, -1)}${F.contra ? '^{\\mathrm{op}}' : ''} \\to ${cat(F.to).slice(1, -1)}$ be a functor, and apply it. Functors preserve sources, targets and composites, so the image of a commuting diagram commutes.`);
    } else if (e.remove !== undefined) out.push(`Delete $${name(e.remove)}$. What is left of a commutative diagram still commutes.`);
    else if (e.back !== undefined) out.push(`Restore $${name(e.back)}$.`);
    else if (e.moved !== undefined) out.push(`Redraw $${name(e.moved)}$ with other ends.`);
  }
  return out;
}
