// Categories, and the badges every diagram carries: does it commute, and where does it live?
// This half has no page code in it, so the workflow can use it too.
export const SIZES = { '': 'Not specified', small: 'Small', 'essentially small': 'Essentially small', 'locally small': 'Locally small', large: 'Large' };
export const STRUCTURES = ['category', 'preadditive category', 'additive category', 'pre-abelian category', 'abelian category', 'triangulated category',
  'monoidal category', 'symmetric monoidal category', 'closed monoidal category', 'cartesian closed category', 'topos', 'model category', 'groupoid', 'preorder', '2-category'];
export const DEFAULT = { commutes: true, category: 'any' };
export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** "abelian category" -> "in the abelian category"; a small plain one says so. */
export const phrase = (c) => `in the ${c.structure === 'category' && c.size === 'small' ? 'small category' : c.structure}`;
/** "large abelian category" for lists. */
export const kindOf = (c) => { const s = [c.size, c.structure].filter(Boolean).join(' '); return s[0].toUpperCase() + s.slice(1); };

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
  return { name, size: c.size ?? '', structure: c.structure, description };
}

/** Reads the two badge attributes off a Quiver embed. */
export function metaOf(html) {
  const get = (k) => html.match(new RegExp(`\\sdata-${k}="([^"]*)"`))?.[1];
  const category = get('category');
  return { commutes: get('commutes') !== 'false', category: SLUG.test(category ?? '') ? category : DEFAULT.category };
}
