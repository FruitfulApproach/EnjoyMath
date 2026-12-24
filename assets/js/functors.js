// Functors, and what they do to a diagram. No page code here: the workflow uses this too.
//
// A notation marks its argument with a full stop: \operatorname{Hom}_{\mathcal{C}}(A, .)
// sends X to Hom(A, X) and f to Hom(A, f). With no full stop, F means F(.).
import { SLUG, hasProducts, isAbelian } from './categories.js';
import { validateWhere } from './types.js';
import { joinElements, splitElements } from './labels.js';

// A functor out of "an arbitrary abelian category" can be used in every abelian category, and so on.
const GENERIC = {
  any: () => true,
  additive: (c) => isAbelian(c) || ['additive category', 'pre-abelian category', 'abelian category', 'triangulated category'].includes(c.structure),
  abelian: isAbelian,
  triangulated: (c) => c.structure === 'triangulated category',
  'with-finite-products': (c) => hasProducts(c),
  'with-products': (c) => hasProducts(c, 'all'),
  'product-of-two-categories': (c) => c.product?.kind === 'binary',
  'product-of-finitely-many-categories': (c) => c.product?.kind === 'finite',
  'product-of-a-family-of-categories': (c) => c.product?.kind === 'family',
};
// The arrows between two objects of a very large category need not form a set in Set, so only its endofunctors carry over.
export const applies = (f, c) => f.domain === c.slug || (!!GENERIC[f.domain]?.(c) && (c.size !== 'very large' || !f.codomain || f.codomain === f.domain));
/** Where the image lives. An endofunctor of "any category" stays where it is used. */
/** The factor that a projection out of a product of categories lands in. */
const factor = (f, c) => (f.onto === undefined ? undefined : c?.product?.of[f.onto]);
export const target = (f, c) => factor(f, c) ?? (f.codomain === f.domain && GENERIC[f.domain] ? c.slug : f.codomain);

const SLOT = /(?<!\\left|\\right|\\[bB]igg?[lr]?|\\|\d)\.(?!\d)/g;
const compound = (s) => /\\(?:circ|times|otimes|oplus|sqcup|cup|cap|cdot)(?![a-zA-Z])|[+\-,]|\S\s+\S/.test(s.replace(/\{[^{}]*\}/g, ''));

export function applyTo(notation, arg) {
  if (!notation.match(SLOT)) return `${notation}(${arg})`;
  return notation.replace(SLOT, (_, at) => {
    const before = notation.slice(0, at).trimEnd().at(-1), after = notation.slice(at + 1).trimStart()[0];
    const enclosed = ('([{,|'.includes(before ?? 'x')) && (')]},|'.includes(after ?? 'x'));
    return !enclosed && compound(arg) ? `(${arg})` : `{${arg}}`;
  });
}
// The fixed object in Hom(A, .) or M \otimes . must not be mistaken for an object of the diagram
// that happens to have the same name, so it is renamed when they clash.
const FIXED = /((?:^|[(,])\s*)([A-Z])(?=\s*(?:[,)]|\\otimes|\\times))/;
export function fresh(f, q) {
  const p = f.notation.match(FIXED)?.[2];
  if (!p || !q) return f;
  const labels = q.slice(2).map((c) => c[2]).filter((l) => typeof l === 'string');
  const used = (x) => labels.some((l) => new RegExp(`(?<![A-Za-z\\\\{])${x}(?![A-Za-z_'}])`).test(l));
  const free = [p, 'T', 'M', 'K', 'S', 'P', 'Q', 'W'].find((x) => !used(x)) ?? p;
  return free === p ? f : { ...f, notation: f.notation.replace(FIXED, (_, before) => before + free) };
}

/** How a functor is written on its own. In a particular category, 𝒞 is replaced by that category's name. */
export function display(f, c = null, generic = null) {
  return inPlace(f, c, generic).replace(SLOT, '{\\cdot}');
}
const inPlace = (f, c, generic) => (c && generic && c.slug !== generic.slug && GENERIC[f.domain] ? f.notation.replaceAll(generic.name, () => c.name) : f.notation);

/**
 * The image of a Quiver diagram living in category c.
 * Objects stay put; a contravariant functor turns every arrow round. Marks that functors do not
 * respect in general (monos, epis, pullback corners) survive only where the functor preserves them.
 */
export function image(q, functor, c, generic = null) {
  const f = fresh(functor, q);
  const n = q[1], notation = inPlace(f, c, generic), contra = f.variance === 'contravariant';
  const keeps = (what) => !!f.preserves?.includes(what);
  // A projection takes (X, Y) to X: there is no need to write pr_1(X, Y).
  const pick = (label) => {
    const m = factor(f, c) && label.match(/^\((.*)\)(_\{i \\in I\})?$/);
    if (!m) return null;
    if (c.product.kind !== 'binary') return m[2] && c.product.kind === 'family' ? m[1].trim() : null;
    const parts = ['']; let depth = 0;
    for (const x of m[2] ? '' : m[1]) { if ('([{'.includes(x)) depth++; if (')]}'.includes(x)) depth--; if (depth < 0) return null; if (x === ',' && !depth) parts.push(''); else parts[parts.length - 1] += x; }
    return parts.length === 2 ? parts[f.onto].trim() : null;
  };
  const on = (label) => (!label || label === '\\bullet' || (label === '0' && f.additive) ? label ?? '' : pick(label) ?? applyTo(notation, label));
  const vertices = q.slice(2, 2 + n).map(([x, y, label = '', ...rest]) => {
    // Forgetting structure keeps the elements. Any other functor may move them.
    const { elements, object } = splitElements(label), name = on(object);
    return label ? [x, y, f.forgetful && elements.length ? joinElements(elements, name) : name, ...rest] : [x, y];
  });
  const out = [], next = Array.from({ length: n }, () => []);
  const optsOf = (e) => e.find((o) => o && typeof o === 'object' && !Array.isArray(o));
  const isCorner = (e) => /^corner/.test(optsOf(e)?.style?.name ?? '');
  const arrows = q.slice(2 + n).filter((e) => e[0] < n && e[1] < n); // 2-cells need a 2-functor
  for (const e of arrows) if (!isCorner(e)) next[e[0]].push(e[1]);
  const reaches = (s, t, seen = new Set()) => s === t || next[s].some((v) => !seen.has(v) && seen.add(v) && reaches(v, t, seen));
  for (const e of arrows) {
    const [s, t] = e, options = structuredClone(optsOf(e) ?? {});
    if (isCorner(e)) { if (keeps(reaches(s, t) ? 'pullbacks' : 'pushouts')) out.push([s, t, '', 0, options]); continue; }
    const colour = e.find((x, i) => i > 3 && Array.isArray(x));
    let label = typeof e[2] === 'string' ? e[2] : '', side = typeof e[3] === 'number' ? e[3] : 0;
    label = /^\\exists/.test(label) ? '' : on(label);
    const style = options.style ?? {};
    const mono = ['mono', 'hook'].includes(style.tail?.name), epi = style.head?.name === 'epi';
    if (mono) delete style.tail;
    if (epi) delete style.head;
    if (mono && keeps('monos')) contra ? (style.head = { name: 'epi' }) : (style.tail = { name: 'mono' });
    if (epi && keeps('epis')) contra ? (style.tail = { name: 'mono' }) : (style.head = { name: 'epi' });
    if (Object.keys(style).length) options.style = style; else delete options.style;
    if (contra) { // the same picture, read from the other end
      side = { 0: 2, 2: 0 }[side] ?? side;
      if (options.curve) options.curve = -options.curve;
      if (options.offset) options.offset = -options.offset;
      if (options.shorten) options.shorten = { source: options.shorten.target ?? 0, target: options.shorten.source ?? 0 };
    }
    const cell = contra ? [t, s] : [s, t];
    if (label || Object.keys(options).length || colour) cell.push(label, side);
    if (Object.keys(options).length || colour) cell.push(options);
    if (colour) cell.push(colour);
    out.push(cell);
  }
  return [0, n, ...vertices, ...out];
}
/** Badges of the image. Functors carry commuting diagrams to commuting diagrams; nothing more is claimed. */
export const imageMeta = (meta, f, c) => ({ commutes: meta.commutes, category: target(f, c) });

export function validateFunctor(f) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(f && typeof f === 'object', 'Not a functor.');
  const text = (k) => String(f[k] ?? '').trim();
  const notation = text('notation').replace(/^\$+|\$+$/g, '').trim();
  ok(text('name') && text('name').length <= 80 && !/\n/.test(text('name')), 'The functor needs a short name.');
  ok(notation && notation.length <= 160 && !/[\n$]/.test(notation), 'The functor needs a notation.');
  ok(SLUG.test(f.domain ?? '') && SLUG.test(f.codomain ?? ''), 'Choose a domain and a codomain.');
  ok(['covariant', 'contravariant'].includes(f.variance), 'Say whether it is covariant or contravariant.');
  ok(f.forgetful !== true || f.variance === 'covariant', 'A forgetful functor is covariant.');
  ok(text('description') && text('description').length <= 2000, 'The functor needs a description of at most 2000 characters.');
  const where = validateWhere(f.where), preserves = ['monos', 'epis', 'pullbacks', 'pushouts'].filter((p) => f.preserves?.includes?.(p));
  return { name: text('name'), notation, domain: f.domain, codomain: f.codomain, variance: f.variance, ...(f.additive === true && { additive: true }), ...(f.forgetful === true && { forgetful: true }), ...([0, 1].includes(f.onto) && { onto: f.onto }), ...(where && { where }), ...(preserves.length && { preserves }), description: text('description') };
}
