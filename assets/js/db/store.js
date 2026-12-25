// Reading nodes: from the published database, and from this browser, which keeps the steps that are not saved yet.
import { BASE } from '../base.js';
import { ROOT } from './trie.js';

const KEY = 'quiverdb.steps';
let local = {};
try { local = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { local = {}; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* lasts for this visit */ } };
const disk = new Map(); // path -> node, or null where there is none

export const urlOf = (path) => `${BASE}db/${path ? `${path.split('/').map(encodeURIComponent).join('/')}/` : ''}`;
/** The path in an address, or null for an address that is no step. */
export function pathOf(pathname) {
  let rest; try { rest = decodeURIComponent(pathname); } catch { return null; }
  if (!rest.startsWith(`${BASE}db`)) return null;
  return rest.slice(BASE.length + 2).replace(/^\/+|\/+$/g, '').replace(/\/index\.html$/, '');
}
async function published(path) {
  if (!disk.has(path)) {
    let node = null;
    try { const r = await fetch(`${BASE}${ROOT}/${path ? `${path.split('/').map(encodeURIComponent).join('/')}/` : ''}node.json`, { cache: 'no-cache' }); if (r.ok) node = await r.json(); } catch { /* offline: what this browser has */ }
    disk.set(path, node);
    if (node && local[path]) { delete local[path]; keep(); } // it has been published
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
export const isLocal = (path) => !!local[path] && !disk.get(path);
/** Marks steps as sent: {issue}. */
export function noteSent(paths, issue) { for (const p of paths) if (local[p]) local[p].sent = issue; keep(); }
