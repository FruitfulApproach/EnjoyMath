// Categories, and the badges every diagram carries: does it commute, and where does it live?
// This half has no page code in it, so the workflow can use it too.
import { validateWhere } from './types.js';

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
export const plainName = (tex) => tex.replace(/\\(?:math\w+|text\w*|operatorname)\b/g, '').replace(/\\(times|prod|in|cdots|dots|ldots)(?![a-zA-Z])/g, (_, x) => SIGNS[x] ?? '⋯').replace(/_\{([^{}]{2,})\}/g, '_($1)').replace(/\\([a-zA-Z]+)/g, ' $1 ').replace(/[{}$]/g, '').trim();

const SIGNS = { times: '×', prod: '∏', in: '∈' };

/* ---- products ---- */
export const PRODUCTS = { '': 'Not stated', finite: 'Finite products', all: 'All products' };
const FINITE = ['additive category', 'pre-abelian category', 'abelian category', 'triangulated category', 'cartesian closed category', 'topos'];
/** Does it have finite products, or products over any set ("all")? */
export const hasProducts = (c, which = 'finite') => c.products === 'all' || (which === 'finite' && (c.products === 'finite' || isAbelian(c) || FINITE.includes(c.structure)));

export const PRODUCT_KINDS = { binary: 'Product of two categories', finite: 'Product of finitely many categories', family: 'Product over an index set' };
const ADDITIVE = ['preadditive category', 'additive category', 'pre-abelian category', 'abelian category'];
/** A product of categories, ready for the form or the database. of: the two factors, or the one that stands for every factor. */
export function productCategory(kind, of) {
  const wrap = (c, power) => (c.product || (power && /[_^]/.test(c.name)) ? `(${c.name})` : c.name), [a, b] = of, generic = a.slug === 'c-i';
  const name = kind === 'binary' ? `${wrap(a)} \\times ${wrap(b)}` : kind === 'finite' ? (generic ? '\\mathcal{C}_1 \\times \\cdots \\times \\mathcal{C}_n' : `${wrap(a, true)}^{n}`) : generic ? '\\prod_{i \\in I} \\mathcal{C}_i' : `${wrap(a, true)}^{I}`;
  const kinds = of.map((c) => (isAbelian(c) ? 'abelian category' : c.structure)), steps = kinds.map((k) => ADDITIVE.indexOf(k));
  const structure = kinds.every((k) => k === kinds[0]) ? kinds[0] : steps.every((x) => x >= 0) ? ADDITIVE[Math.min(...steps)] : 'category';
  const products = of.every((c) => hasProducts(c, 'all')) ? 'all' : of.every((c) => hasProducts(c)) ? 'finite' : '';
  const own = kind === 'finite' ? [{ name: 'n', type: '\\mathbb{N}' }, ...(generic ? [{ name: 'i', type: '\\{1, \\dots, n\\}' }] : [])] : kind === 'family' ? [{ name: 'I', type: 'a set' }, ...(generic ? [{ name: 'i', type: 'I' }] : [])] : [];
  const where = [...own, ...of.flatMap((c) => c.where ?? [])].filter((x, i, all) => all.findIndex((y) => y.name === x.name) === i && (kind !== 'binary' || x.name !== 'i' || !generic));
  const each = generic ? '\\mathcal{C}_i' : a.name;
  const description = kind === 'binary' ? `Pairs. An object is a pair $(X, Y)$ of an object $X$ of $${a.name}$ and an object $Y$ of $${b.name}$. An arrow $(X, Y) \\to (X', Y')$ is a pair of arrows $X \\to X'$ and $Y \\to Y'$, and pairs are composed one side at a time.`
    : kind === 'finite' ? `Lists of length $n$. An object is a list $(X_1, \\dots, X_n)$ with $X_i$ an object of $${each}$. An arrow is a list of arrows $X_i \\to Y_i$, and lists are composed one place at a time. For $n = 0$ there is one object and one arrow.`
      : `Families. An object is a family $(X_i)_{i \\in I}$ with $X_i$ an object of $${each}$. An arrow is a family of arrows $X_i \\to Y_i$, and families are composed one index at a time.`;
  return { name, size: '', structure, ...(products && { products }), product: { kind, of: of.map((c) => c.slug) }, ...(where.length && { where }), description };
}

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
  ok(Object.hasOwn(PRODUCTS, c.products ?? ''), 'Unknown kind of products.');
  let product;
  if (c.product) {
    const { kind, of } = c.product;
    ok(Object.hasOwn(PRODUCT_KINDS, kind ?? '') && Array.isArray(of) && of.length === (kind === 'binary' ? 2 : 1) && of.every((s) => SLUG.test(s)), 'The factors of the product are malformed.');
    product = { kind, of: [...of] };
  }
  const where = validateWhere(c.where), more = { ...(c.products && { products: c.products }), ...(product && { product }), ...(where && { where }) };
  return { name, size: c.size ?? '', structure: plain ? 'abelian category' : c.structure, ...(c.abelian === true && !plain && c.structure !== 'abelian category' && { abelian: true }), ...more, description };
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
