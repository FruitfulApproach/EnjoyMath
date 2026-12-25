// What the look of an arrow means. Quiver keeps an arrow's style in its options:
// {style: {name: 'arrow', tail: {name}, body: {name}, head: {name}}, level} or {style: {name: 'adjunction' | 'corner' | 'corner-inverse'}}.
// Each style is either part of the logic (it adds an assumption), not a morphism at all (it is left out), or a
// decoration whose meaning the logic does not know yet (the arrow is read as a plain morphism, and the page says so).

/** The style of a drawn arrow, with Quiver's defaults filled in. */
export function styleOf(c) {
  const o = (c.options ?? []).find((x) => x && typeof x === 'object' && !Array.isArray(x)) ?? {}, s = o.style ?? {};
  return { name: s.name ?? 'arrow', tail: s.tail?.name ?? 'none', body: s.body?.name ?? (c.dashed ? 'dashed' : 'cell'), head: s.head?.name ?? 'arrowhead', level: o.level ?? 1 };
}

/**
 * Every style Quiver offers. property: what the logic assumes about the arrow. notArrow: it is not a morphism.
 * plain: a morphism whose decoration the logic does not read. say: what it means, for the page.
 */
export const STYLES = [
  { is: (s) => s.tail === 'mono', property: 'mono', tex: '\\rightarrowtail', say: 'a monomorphism' },
  { is: (s) => s.tail === 'hook', property: 'incl', tex: '\\hookrightarrow', say: 'an inclusion of a subset' },
  { is: (s) => s.head === 'epi', property: 'epi', tex: '\\twoheadrightarrow', say: 'an epimorphism' },
  { is: (s) => s.name === 'corner', notArrow: true, say: 'a pullback corner: it says the square is a pullback. Pullbacks are not part of the logic yet' },
  { is: (s) => s.name === 'corner-inverse', notArrow: true, say: 'a pushout corner: it says the square is a pushout. Pushouts are not part of the logic yet' },
  { is: (s) => s.name === 'adjunction', notArrow: true, say: 'an adjunction $\\dashv$ between functors. Adjunctions are not part of the logic yet' },
  { is: (s) => s.body === 'none', notArrow: true, say: 'an arrow without a body, which only places its label, such as $\\cong$ in a square' },
  { is: (s) => s.tail === 'maps to', notArrow: true, say: 'an element going to its image, $x \\mapsto f(x)$, not a morphism' },
  { is: (s) => s.level > 1, notArrow: true, say: 'a 2-cell, such as a natural transformation. These are not part of the logic yet' },
  { is: (s) => s.body === 'dashed', plain: true, say: '“there is”: a morphism that exists. That is not part of the logic yet, so it is read as given' },
  { is: (s) => s.body === 'dotted', plain: true, say: 'dotted, often a morphism that is induced or exists. It is read as a plain morphism' },
  { is: (s) => s.body === 'squiggly', plain: true, say: 'squiggly, often a weak equivalence. It is read as a plain morphism' },
  { is: (s) => s.body === 'barred' || s.body === 'double barred', plain: true, say: 'barred, often a profunctor or a relation. It is read as a plain morphism' },
  { is: (s) => s.body === 'bullet solid' || s.body === 'bullet hollow', plain: true, say: 'marked with a bullet. It is read as a plain morphism' },
  { is: (s) => s.head === 'harpoon', plain: true, say: 'a harpoon, often a partial map. It is read as a plain morphism' },
  { is: (s) => s.head === 'multimap', plain: true, say: 'a multimap $\\multimap$. It is read as a plain morphism' },
  { is: (s) => s.head === 'none', plain: true, say: 'without a head. It is read as a plain morphism from its start to its end' },
  { is: (s) => s.tail === 'arrowhead', plain: true, say: 'two-way. It is read as a plain morphism from its start to its end' },
  { is: (s) => s.tail === 'coil', plain: true, say: 'coiled. It is read as a plain morphism' },
];

/** The meanings that apply to a drawn arrow. */
export const meanings = (c) => { const s = styleOf(c); return STYLES.filter((x) => x.is(s)); };
/** The arrow LaTeX for a morphism with this property: f : X ↣ Y for a monomorphism, and so on. */
export const arrowFor = (property) => STYLES.find((x) => x.property === property)?.tex ?? '\\to';
