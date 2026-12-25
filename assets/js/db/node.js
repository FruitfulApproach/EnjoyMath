// A node of the trie: one state, reached by one step from its parent. Browser and Node use this same file.
//
// db_root/<step>/<step>/…/node.json holds
//   key       the canonical form of the state, hashed
//   dir       the name of its folder: the first letters of key, as many as tell it from its siblings (six or more)
//   slug      the step in words, with variables written (0), (1), … in the order the path met them
//   vars, n   which variable each category and each cell of the model is; n is how many the path has met
//   model     the state, numbered canonically, with the names and layout of whoever drew it first
//   step      what the step added or took away: as MM0, and the same in English. English is headed lists; an
//             item is a sentence, or {text, items} for what hangs under it. A drawing read as a statement
//             says the whole statement here
//   theorem   what the state proves, as MM1, if it proves anything
//   children  [{dir, slug, key}]
//   info      optional, and no part of the state: {title, category, tags} as a reader set them
import { derive } from '../proof/session.js';
import { show, mm1 } from '../proof/mm0.js';
import { sentence, briefly } from '../proof/words.js';
import { styleOf, meanings } from '../proof/styles.js';
import { validateModel } from '../proof/saved.js';
import { statement } from '../proof/statement.js';
import { canonical, skeleton, live } from './state.js';

export const SLUG = /^[a-z0-9_()+~-]{1,80}$/;
export const DIR = /^[0-9a-f]{6,24}$/;
/** The folder for a state among the folders that are there: the shortest start of its key that none of them has. */
export function dirFor(key, taken = []) { for (let n = 6; n < key.length; n++) if (!taken.includes(key.slice(0, n))) return key.slice(0, n); return key; }
const copy = (x) => JSON.parse(JSON.stringify(x));
export const TAG = /^[a-z0-9][a-z0-9 -]{0,30}$/;
/** What a reader may say about a node, tidied: {title?, category?, tags?}, or null when it says nothing. Throws on anything else. */
export function tidyInfo(raw) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error('what is said about it is not readable');
  const text = (x, max, what) => { if (x === undefined || x === '') return ''; if (typeof x !== 'string' || x.length > max || /[\u0000-\u001f<>]/.test(x)) throw new Error(`its ${what} is not plain text of at most ${max} letters`); return x.trim(); };
  const title = text(raw.title, 120, 'title'), category = text(raw.category, 60, 'category'), tags = raw.tags ?? [];
  if (!Array.isArray(tags) || tags.length > 12 || !tags.every((t) => typeof t === 'string' && TAG.test(t)) || new Set(tags).size !== tags.length) throw new Error('its tags are not up to 12 different short words');
  const info = { ...(title && { title }), ...(category && { category }), ...(tags.length && { tags: [...tags].sort() }) };
  return Object.keys(info).length ? info : null;
}
const fail = (why) => { throw new Error(why); };

/** The empty diagram. */
export function rootNode() {
  const c = canonical({ version: 1, title: '', categories: [], current: 'C', cells: {}, next: 1, equations: [], functors: [], log: [] });
  return { v: 1, key: c.key, dir: '', slug: '', vars: { cats: [], ids: {} }, n: 0, model: c.model, step: { mm0: '', english: [] }, theorem: null, children: [] };
}

/** Which variable each thing of a node is: Map of "cat <place>" or id -> number, and the other way round. */
const varsOf = (node) => new Map([...node.vars.cats.map((v, i) => [`cat ${i}`, v]), ...Object.entries(node.vars.ids).map(([id, v]) => [Number(id), v])]);

/** The parent's model, called by the names the child uses for the same variables. */
function inNamesOf(parent, child) {
  const m = copy(parent.model), back = new Map([...varsOf(child)].map(([k, v]) => [v, k]));
  const rename = new Map();
  parent.vars.cats.forEach((v, i) => { const k = back.get(v); if (typeof k === 'string') rename.set(m.categories[i], child.model.categories[Number(k.slice(4))]); });
  const taken = new Set(rename.values());
  for (const c of m.categories) if (!rename.has(c)) rename.set(c, taken.has(c) ? `${c}_0` : c);
  const cat = (c) => rename.get(c) ?? c;
  m.categories = m.categories.map(cat); m.current = cat(m.current);
  for (const c of Object.values(m.cells)) {
    c.cat = cat(c.cat);
    const k = back.get(parent.vars.ids[c.id]);
    if (typeof k === 'number' && child.model.cells[k]) c.label = child.model.cells[k].label;
  }
  for (const F of m.functors) {
    F.from = cat(F.from); F.to = cat(F.to);
    const k = back.get(parent.vars.ids[F.id]), now = typeof k === 'number' && child.model.functors.find((x) => x.id === k);
    if (now) { F.name = now.name; for (const k of ['objects', 'arrows']) if (now[k]) F[k] = now[k]; else delete F[k]; }
  }
  return m;
}

/** What a step added and took away, as MM0 and in English. Both come from the same expressions. brief: the same in fewer words, for the page; no node keeps it. */
export function stepText(parent, child) {
  // Read as a statement, a node says the whole of it, and proves nothing.
  if (child.model.reads === 'statement' || child.model.reads === 'definition') {
    const said = statement(child.model, { define: child.model.reads === 'definition' });
    return said ? { mm0: said.mm0, english: said.english, brief: said.brief, problems: [], theorem: null }
      : { mm0: '-- nothing is stated', english: [{ head: 'It says', items: [`Nothing yet: a ${child.model.reads} needs a dotted or a dashed arrow.`] }], brief: [{ head: 'It says', items: [`Nothing yet: a ${child.model.reads === 'definition' ? 'definition' : 'theorem'} needs a dotted or a dashed arrow.`] }], problems: [], theorem: null };
  }
  const after = derive(child.model), before = parent ? derive(inNamesOf(parent, child)) : { assumed: [], goals: [] };
  const diff = (now, was) => { const had = new Set(was.map((e) => show(e))); return now.filter((e) => !had.has(show(e))); };
  const parts = [
    ['assumed', 'Suppose', diff(after.assumed, before.assumed), (e) => `(h: $ ${show(e)} $)`],
    ['proven', 'Then', diff(after.goals, before.goals), (e) => `$ ${show(e)} $`],
    ['no longer assumed', 'No longer supposed', diff(before.assumed, after.assumed), (e) => `(h: $ ${show(e)} $)`],
    ['no longer proven', 'No longer shown', diff(before.goals, after.goals), (e) => `$ ${show(e)} $`],
  ].filter(([, , list]) => list.length);
  // The names of what was taken away are the parent's.
  const tex = new Map([...(before.texOf ?? []), ...after.texOf]);
  const known = [...after.assumed, ...after.goals, ...before.assumed, ...before.goals].flatMap(clauses);
  return {
    mm0: parts.map(([head, , list, line]) => [`-- ${head}`, ...list.map(line)].join('\n')).join('\n'),
    english: parts.map(([, head, list]) => ({ head, items: list.flatMap((e) => clauses(e)).map((e) => `${sentence(e, tex)}.`) })),
    // Whatever is taken away is named, since the ends of a morphism may well stay.
    brief: parts.map(([what, head, list]) => ({ head, items: briefly(list.flatMap(clauses), known, tex, { all: what.startsWith('no longer') }).map((s) => `${s}.`) })),
    problems: after.problems,
    theorem: after.theorem,
  };
}
/**
 * What a step did to the drawing, as short sentences, however the drawing is read. A drawing read as a theorem says
 * the whole theorem at every step, which does not tell how it was built. Nothing when only the reading changed: that
 * is another view of the same drawing, not a step in building it.
 */
export function changeText(parent, child) {
  const plain = (node) => { const n = copy(node); delete n.model.reads; return n; };
  const out = stepText(parent && plain(parent), plain(child)).brief.flatMap((p) => p.items.map((x) => (p.head === 'Suppose' || p.head === 'Then' ? x : `${p.head}: ${x}`)));
  // Dashed and dotted arrows, which a proof reads differently or not at all.
  const kind = (c) => { const s = meanings(c); return s.some((x) => x.exists) ? 'dashed' : s.some((x) => x.hypExists) ? 'dotted' : 'solid'; };
  const before = new Map(Object.entries(parent?.vars.ids ?? {}).map(([id, v]) => [v, parent.model.cells[id]])), cells = child.model.cells;
  for (const c of Object.values(cells)) {
    if (c.kind !== 'arrow') continue;
    const was = before.get(child.vars.ids[c.id]), now = kind(c);
    if (was ? kind(was) === now : now === 'solid') continue;
    // The arrow is there as before, or it is new and dashed: its look says all of it.
    const typed = `$${c.label} : ${cells[c.src]?.label} \\to ${cells[c.tgt]?.label}$`, told = out.findIndex((x) => x.includes(`${typed} in $`));
    if (told >= 0) out.splice(told, 1);
    out.push(`${typed} is ${now}.`);
  }
  const n = (parent?.model.equations.length ?? 0), k = child.model.equations.length;
  if (!out.length && k !== n) out.push(k > n ? 'The diagram commutes.' : 'The diagram need not commute.');
  return out.length || (parent?.model.reads ?? '') !== (child.model.reads ?? '') ? out : ['The drawing changes.'];
}
/** p ∧ q ∧ … as a list, so that conditions joined by "and" are read as bullets. "Exactly one" stays one sentence. */
const clauses = (e) => (e.t === 'an' && !(e.a[0].t === 'ex' && e.a[1].t === 'al') ? [...clauses(e.a[0]), ...clauses(e.a[1])] : [e]);

/**
 * The node for a drawing. prev says which variables the drawing's own cells and categories already are:
 * { ids: {id: number}, cats: {name: number}, n }. Whatever is not in it is new and gets the next numbers.
 */
export function makeNode(parent, drawing, prev, slug) {
  const c = canonical(drawing), ids = {}, cats = [];
  let n = prev.n;
  for (const name of c.model.categories) { cats[c.cats[name]] = prev.cats[name] ?? n++; }
  for (const old of Object.keys(c.map).map(Number).sort((a, b) => a - b)) ids[c.map[old]] = prev.ids[old] ?? n++;
  const node = { v: 1, key: c.key, dir: dirFor(c.key), slug, vars: { cats, ids }, n, model: c.model, step: null, theorem: null, children: [] };
  const text = stepText(parent, node);
  node.step = { mm0: text.mm0, english: text.english };
  node.theorem = text.theorem ? mm1(text.theorem) : null;
  return node;
}

/** A node from the least that says it: {slug, model, vars, n}. Everything else is worked out again. */
export function completeNode(parent, { slug, model, vars, n, info }) {
  const m = validateModel(model), key = canonical(m).key, node = { v: 1, key, dir: dirFor(key), slug, vars, n, model: m, step: null, theorem: null, children: [] };
  if (!Array.isArray(vars?.cats) || typeof vars.ids !== 'object') fail('its variables are missing');
  const text = stepText(parent, node);
  node.step = { mm0: text.mm0, english: text.english };
  node.theorem = text.theorem ? mm1(text.theorem) : null;
  const said = tidyInfo(info);
  if (said) node.info = said;
  checkNode(parent, node);
  return node;
}

/** For a drawing that is in the state of a node: which variable each of its own cells and categories is. */
export function varsIn(node, drawing) {
  const c = canonical(drawing);
  if (c.key !== node.key) fail('The drawing is not in the state of this node.');
  return {
    n: node.n,
    cats: Object.fromEntries(Object.entries(c.cats).map(([name, place]) => [name, node.vars.cats[place]])),
    ids: Object.fromEntries(Object.entries(c.map).map(([old, id]) => [old, node.vars.ids[id]])),
  };
}

/** Throws unless the node is what its own model makes it, one step after parent (null for the root). */
export function checkNode(parent, node) {
  if (node?.v !== 1) fail('unknown version');
  const model = validateModel(node.model), c = canonical(model);
  if (skeleton(live(model)) !== c.enc) fail('its model is not numbered canonically');
  if (Object.keys(live(model).cells).length !== Object.keys(model.cells).length || model.log.length) fail('its model holds more than the state');
  if (node.key !== c.key) fail('its key is not the canonical form of its model');
  if ('info' in node && JSON.stringify(tidyInfo(node.info)) !== JSON.stringify(node.info)) fail('what is said about it is not tidy');
  if (parent ? !SLUG.test(node.slug) : node.slug !== '') fail('its step has no proper name');
  if (parent ? !(DIR.test(node.dir) && node.key.startsWith(node.dir)) : node.dir !== '') fail('its folder is not named after its key');
  const vars = [...varsOf(node).values()], old = new Set(parent ? varsOf(parent).values() : []);
  const want = model.categories.length + Object.keys(model.cells).length + model.functors.length + (model.properties ?? []).length;
  if (vars.length !== want || new Set(vars).size !== want || node.vars.cats.length !== model.categories.length) fail('its variables are not numbered one to one');
  for (const v of vars) if (!Number.isInteger(v) || v < 0 || v >= node.n || (v < (parent?.n ?? 0) && !old.has(v))) fail('a variable number is used again');
  if (node.n < (parent?.n ?? 0)) fail('it has met fewer variables than its parent');
  if (parent && parent.key === node.key) fail('it is in the same state as its parent');
  const text = stepText(parent, node);
  if (JSON.stringify({ mm0: text.mm0, english: text.english }) !== JSON.stringify(node.step)) fail('its MM0 and English are not what its model says');
  if ((text.theorem ? mm1(text.theorem) : null) !== node.theorem) fail('its theorem is not what its model proves');
  return { theorem: text.theorem };
}

/**
 * A name for the step from one drawing to the next. Both are live models of the same drawing, so a cell keeps its
 * id; v(id) and vcat(name) give variable numbers.
 */
export function stepSlug(before, after, v, vcat) {
  const d0 = derive(before), d1 = derive(after), parts = [], n = (x) => `(${x})`;
  const added = Object.values(after.cells).filter((c) => !before.cells[c.id]), removed = Object.values(before.cells).filter((c) => !after.cells[c.id]);
  const images = new Map();
  for (const c of added) {
    const made = d1.info.get(c.id)?.made;
    if (c.image) { images.set(c.image.F, c.cat); continue; }
    if (c.fold) parts.push(`fold_${n(v(c.id))}`);
    else if (c.kind === 'object') parts.push(`object_${n(v(c.id))}_in_${n(vcat(c.cat))}`);
    else if (made === 'composite') parts.push(`compose_${n(v(c.id))}`);
    else if (made === 'identity') parts.push(`identity_${n(v(c.id))}_on_${n(v(c.src))}`);
    else parts.push(`arrow_${n(v(c.id))}_from_${n(v(c.src))}_to_${n(v(c.tgt))}`);
  }
  for (const [F, cat] of images) parts.push(`${after.functors.find((x) => x.id === F)?.contra ? 'cofunctor' : 'functor'}_${n(v(F))}_to_${n(vcat(cat))}`);
  const P0 = before.properties ?? [], P1 = after.properties ?? [];
  for (const P of P1) if (!P0.some((x) => x.id === P.id)) parts.push(`suppose_${n(v(P.of))}_${P.kind}`);
  for (const P of P0) if (!P1.some((x) => x.id === P.id) && after.cells[P.of]) parts.push(`unsuppose_${P.kind}`);
  if (removed.length) parts.push(`delete_${removed.length > 4 ? `${removed.length}_cells` : removed.map((c) => n(c.image ? `i${c.id}` : c.id)).join('_')}`);
  const look = (m, d, c) => JSON.stringify([c.src, c.tgt, c.kind === 'arrow' ? styleOf(c) : 0, d.info.get(c.id)?.made, d.info.get(c.id)?.of, /!/.test(c.label ?? '')]);
  for (const c of Object.values(after.cells)) if (before.cells[c.id] && look(before, d0, before.cells[c.id]) !== look(after, d1, c)) parts.push(`change_${n(v(c.id))}`);
  if (after.equations.length > before.equations.length && !removed.length) parts.push('commutes');
  else if (after.equations.length < before.equations.length && !removed.length) parts.push('no_longer_commutes');
  if ((before.reads ?? 'proof') !== (after.reads ?? 'proof')) parts.push(`read_as_${after.reads ?? 'proof'}`);
  let slug = parts.join('+') || 'change';
  if (slug.length > 72) slug = `${slug.slice(0, 60).replace(/[+_(]+$/, '')}_etc`;
  return slug;
}
