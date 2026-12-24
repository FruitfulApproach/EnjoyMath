// Categories, and the badges every diagram carries: does it commute, and where does it live?
// This half has no page code in it, so the workflow can use it too.
export const SIZES = { '': 'Not specified', small: 'Small', 'essentially small': 'Essentially small', 'locally small': 'Locally small', large: 'Large', 'very large': 'Very large' };
/** The graph of categories is a diagram in BigCat_0. A very large category is no object of that, so it has no point in the graph. */
export const GRAPH_CATEGORY = 'bigcat-0';
export const inGraph = (c) => c.size !== 'very large';
export const STRUCTURES = ['category', 'preadditive category', 'additive category', 'pre-abelian category', 'abelian category', 'triangulated category',
  'monoidal category', 'symmetric monoidal category', 'closed monoidal category', 'cartesian closed category', 'topos', 'model category', 'groupoid', 'preorder', '2-category'];
export const DEFAULT = { commutes: true, category: 'any' };
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Kinds that are never abelian (apart from trivial cases), so the switch is off for them.
const NEVER = ['cartesian closed category', 'topos', 'groupoid', 'preorder', '2-category'];
// Plain additive kinds simply become "abelian category"; a monoidal category, say, stays monoidal and is abelian as well.
const WEAKER = ['category', 'preadditive category', 'additive category', 'pre-abelian category'];
export const canBeAbelian = (structure) => !NEVER.includes(structure);
export const isAbelian = (c) => c.structure === 'abelian category' || c.abelian === true;
const typeOf = (c) => (c.abelian && c.structure !== 'abelian category' ? `abelian ${c.structure}` : c.structure);

/** "abelian category" -> "in the abelian category"; a small plain one says so. */
export const phrase = (c) => `in the ${c.structure === 'category' && c.size === 'small' ? 'small category' : typeOf(c)}`;
/** "large abelian category" for lists. */
export const kindOf = (c) => { const s = [c.size, typeOf(c)].filter(Boolean).join(' '); return s[0].toUpperCase() + s.slice(1); };

/** \mathcal{A} -> "a", R\text{-}\mathbf{Mod} -> "r-mod" */
export const plainName = (tex) => tex.replace(/\\(?:math\w+|text\w*|operatorname)\b/g, '').replace(/\\([a-zA-Z]+)/g, ' $1 ').replace(/[{}$]/g, '').trim();

/** Throws unless c is a well-formed category; returns only the known fields. */
export function validateCategory(c) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(c && typeof c === 'object', 'Not a category.');
  const name = String(c.name ?? '').trim().replace(/^\$+|\$+$/g, '').trim();
  const description = String(c.description ?? '').trim();
  ok(name && name.length <= 80 && !/[\n$]/.test(name), 'The category needs a short name.');
  ok(Object.hasOwn(SIZES, c.size ?? ''), 'Unknown size.');
  ok(STRUCTURES.includes(c.structure), 'Unknown type of category.');
  ok(description && description.length <= 2000, 'The category needs a description of at most 2000 characters.');
  ok(c.abelian !== true || c.structure === 'abelian category' || canBeAbelian(c.structure), `A ${c.structure} is not abelian.`);
  const plain = c.abelian === true && WEAKER.includes(c.structure);
  return { name, size: c.size ?? '', structure: plain ? 'abelian category' : c.structure, ...(c.abelian === true && !plain && c.structure !== 'abelian category' && { abelian: true }), description };
}

export const NAME_MAX = 80;
/** The name a person gave a diagram, on one line, or undefined. */
export function diagramName(x) {
  const n = String(x ?? '').replace(/\s+/g, ' ').trim();
  if (n.length > NAME_MAX) throw new Error(`The name of a diagram can have ${NAME_MAX} characters at most.`);
  return n || undefined;
}
/** {name} to spread into a step or an embed, or nothing. */
export const named = (x) => { const name = diagramName(x?.name); return name ? { name } : {}; };

/** Reads the badges and the name off a Quiver embed. */
export function metaOf(html) {
  const get = (k) => html.match(new RegExp(`\\sdata-${k}="([^"]*)"`))?.[1];
  const category = get('category'), name = (get('name') ?? '').replace(/&(quot|lt|gt|amp);/g, (_, c) => ({ quot: '"', lt: '<', gt: '>', amp: '&' })[c]).slice(0, NAME_MAX);
  return { commutes: get('commutes') !== 'false', category: SLUG.test(category ?? '') ? category : DEFAULT.category, ...(name && { name }) };
}
