// Reading nodes: from the published database, and from this browser, which keeps the steps that are not saved yet.
import { BASE } from '../base.js';
import { ROOT } from './trie.js';

const KEY = 'quiverdb.steps';
let local = {};
try { local = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { local = {}; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* lasts for this visit */ } };
const disk = new Map(); // path -> node, or null where there is none
// What this reader said about published nodes (title, category, tags) and has not been published yet.
const SAID = 'quiverdb.info';
let edits = {};
try { edits = JSON.parse(localStorage.getItem(SAID)) ?? {}; } catch { edits = {}; }
const keepEdits = () => { try { localStorage.setItem(SAID, JSON.stringify(edits)); } catch { /* lasts for this visit */ } };
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** What is said about a node, with this reader's own changes: {title?, category?, tags?}. */
export const infoOf = (path, node) => (local[path] ? local[path].info : edits[path] ?? node?.info) ?? {};
/** info: tidied, or null for nothing. */
export function setInfo(path, info) {
  if (local[path] && !disk.get(path)) { if (info) local[path].info = info; else delete local[path].info; keep(); return; }
  if (same(info, disk.get(path)?.info)) delete edits[path]; else edits[path] = info ?? {};
  keepEdits();
}
/** Has this reader said something about a published node that is not published? */
export const hasEdit = (path) => path in edits;
/** Asks the site again: is this node published, saying this? */
export async function isPublished(path, info) {
  disk.delete(path);
  const node = await published(path, true); // past the site's cache, which remembers for minutes that a file was not there
  return !!node && (info === undefined || same(info && Object.keys(info).length ? info : null, node.info));
}

export const urlOf = (path) => `${BASE}prover/${path ? `${path.split('/').map(encodeURIComponent).join('/')}/` : ''}`;
/** The path in an address, or null for an address that is no step. Steps used to be under db/, and those links still work. */
export function pathOf(pathname) {
  let rest; try { rest = decodeURIComponent(pathname); } catch { return null; }
  if (!rest.startsWith(BASE) || !/^(prover|db)(\/|$)/.test(rest.slice(BASE.length))) return null;
  return rest.slice(BASE.length).replace(/^(prover|db)/, '').replace(/^\/+|\/+$/g, '').replace(/\/index\.html$/, '');
}
async function published(path, fresh = false) {
  if (!disk.has(path)) {
    let node = null;
    try { const r = await fetch(`${BASE}${ROOT}/${path ? `${path.split('/').map(encodeURIComponent).join('/')}/` : ''}node.json${fresh ? `?t=${Date.now()}` : ''}`, { cache: 'no-cache' }); if (r.ok) node = await r.json(); } catch { /* offline: what this browser has */ }
    disk.set(path, node);
    if (node && local[path]) { delete local[path]; keep(); } // it has been published
    if (node && path in edits && same(Object.keys(edits[path]).length ? edits[path] : null, node.info)) { delete edits[path]; keepEdits(); }
  }
  return disk.get(path);
}
/** {node, local} or null. */
export async function getNode(path) {
  const node = await published(path);
  return node ? { node, local: false } : local[path] ? { node: local[path], local: true } : null;
}
/** The steps on from a node: [{dir, slug, key, local}], the published ones first. */
export function childrenOf(path, node) {
  const mine = Object.keys(local).filter((p) => p.includes('/') ? p.slice(0, p.lastIndexOf('/')) === path : path === '').map((p) => ({ dir: local[p].dir, slug: local[p].slug, key: local[p].key, local: true }));
  return [...node.children.map((c) => ({ ...c, local: false })), ...mine.filter((c) => !node.children.some((x) => x.key === c.key))];
}
export function putLocal(path, node) { local[path] = node; keep(); }
/** A step of this browser, and those after it, go to another folder: node is what it is there. */
export function moveLocal(from, to, node) {
  const had = Object.entries(local).filter(([p]) => p === from || p.startsWith(`${from}/`));
  for (const [p] of had) delete local[p];
  for (const [p, x] of had) local[to + p.slice(from.length)] ??= p === from ? node : x;
  keep();
}
export const isLocal = (path) => !!local[path] && !disk.get(path);
/** Marks steps as sent: {issue}. */
export function noteSent(paths, issue) { for (const p of paths) if (local[p]) local[p].sent = issue; keep(); }
