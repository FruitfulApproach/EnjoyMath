// The trie on disk, as a Map of path -> text: db_root/node.json is the empty diagram, and every folder below it
// is one step further, named by the start of its state's key. No file access in here: the workflow, the tests and the browser all use it.
import { checkNode, completeNode, rootNode, dirFor, SLUG, DIR } from './node.js';

export const ROOT = 'db_root';
export class Refusal extends Error {}
const refuse = (why) => { throw new Refusal(why); };
export const fileOf = (path) => `${ROOT}/${path ? `${path}/` : ''}node.json`;
export const textOf = (node) => `${JSON.stringify(node, null, 1)}\n`;
const MAX_PATH = 200; // Windows refuses long paths unless git and the system are told otherwise

/** The trie with nothing in it but the empty diagram. */
export const emptyTrie = () => new Map([[fileOf(''), textOf(rootNode())]]);

/**
 * What adding these steps would do: { changes: [{path, before, after}], placed: [path of each step] }.
 * steps: [{at: path of the parent, slug, model, vars, n}], parents before children. A path is made of folder names;
 * a step that is new is taken to be in the folder dirFor(its key). Touches nothing.
 * A step whose state its parent already leads to adds nothing, and later steps go on from the node that is there.
 * If such a step says something about the node (info: title, category, tags), that replaces what was said.
 */
export function planSteps(files, steps) {
  if (!Array.isArray(steps) || !steps.length || steps.length > 200) refuse('A proposal holds between 1 and 200 steps.');
  const now = new Map(), moved = new Map(), placed = [];
  const read = (path) => { const f = fileOf(path); if (now.has(f)) return now.get(f); const text = files.get(f); return text === undefined ? null : JSON.parse(text); };
  for (const [i, s] of steps.entries()) {
    const where = `Step ${i + 1}`;
    if (typeof s?.at !== 'string' || (s.at && !s.at.split('/').every((x) => DIR.test(x))) || !SLUG.test(s.slug ?? '')) refuse(`${where}: that is not a place in the database.`);
    let at = s.at;
    for (const [from, to] of moved) if (at === from || at.startsWith(`${from}/`)) { at = to + at.slice(from.length); break; }
    const parent = read(at) ?? refuse(`${where}: there is no step “${at}” to go on from.`);
    let node;
    try { node = completeNode(parent, s); } catch (e) { refuse(`${where}: ${e.message}.`); }
    const parts = at ? at.split('/') : [];
    for (let k = 0; k < parts.length; k++) if (read(parts.slice(0, k).join('/')).key === node.key) refuse(`${where}: it returns to a state that is already on its own path.`);
    const there = parent.children.find((c) => c.key === node.key);
    const dir = there?.dir ?? dirFor(node.key, parent.children.map((c) => c.dir));
    const path = at ? `${at}/${dir}` : dir, asked = `${s.at ? `${s.at}/` : ''}${node.dir}`;
    if (path !== asked) moved.set(asked, path);
    placed.push(path);
    if (there) {
      const old = read(path);
      if (old && s.info !== undefined && JSON.stringify(old.info ?? null) !== JSON.stringify(node.info ?? null)) { const { info: _, ...rest } = old; now.set(fileOf(path), { ...rest, ...(node.info && { info: node.info }) }); }
      continue;
    }
    if (fileOf(path).length > MAX_PATH) refuse(`${where}: the path is longer than ${MAX_PATH} characters, which Windows cannot hold.`);
    node.dir = dir;
    now.set(fileOf(path), node);
    now.set(fileOf(at), { ...parent, children: [...parent.children, { dir, slug: node.slug, key: node.key }] });
  }
  const changes = [...now].map(([path, node]) => ({ path, before: files.get(path) ?? null, after: textOf(node) })).filter((c) => c.before !== c.after);
  return { changes, placed };
}

/**
 * Everything wrong with a trie: [{path, why}], and the nodes that prove something: [{path, theorem}], for the
 * verifier. Every node must be the canonical form of its own model, one step after its parent; no two children of
 * a node may be in the same state, and no node in the state of one above it.
 */
export function checkTrie(files) {
  const errors = [], proofs = [], seen = new Set();
  let count = 0;
  const walk = (path, parent, above) => {
    const f = fileOf(path);
    seen.add(f);
    let node;
    try {
      node = JSON.parse(files.get(f) ?? refuse('the folder has no node.json'));
      if (files.get(f) !== textOf(node)) refuse('it is not written the way the tools write it');
      const { theorem } = checkNode(parent, node);
      if (theorem) proofs.push({ path, theorem });
      if (node.dir !== (path.split('/').pop() ?? '')) refuse('its folder has another name than it says');
      if (above.includes(node.key)) refuse('it is in the same state as a node above it');
      if (!Array.isArray(node.children) || new Set(node.children.map((c) => c.key)).size !== node.children.length || new Set(node.children.map((c) => c.dir)).size !== node.children.length) refuse('two of its children are the same');
    } catch (e) { errors.push({ path, why: e.message }); return; }
    count++;
    for (const c of node.children) {
      const child = path ? `${path}/${c.dir}` : c.dir, text = files.get(fileOf(child));
      if (text !== undefined) { try { { const n = JSON.parse(text); if (n.key !== c.key || n.slug !== c.slug) errors.push({ path: child, why: 'its parent lists it under another key or name' }); } } catch { /* said below */ } }
      walk(child, node, [...above, node.key]);
    }
  };
  walk('', null, []);
  for (const f of files.keys()) if (f.startsWith(`${ROOT}/`) && !seen.has(f)) errors.push({ path: f, why: 'no node leads to it' });
  return { errors, proofs, count };
}
