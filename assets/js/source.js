// The published site, with the changes made in this browser on top of it.
// A change is shown here from the moment it is sent to GitHub until it is published, declined or taken back. To show exactly what
// will be published, the browser does what the workflow does: plan.js applies the proposal and site.js makes the lists anew.
import './nav.js'; // sets the address that files are read from
import { blobSha } from './blob.js';
import { sha256 } from './sha256.js';
import { PER_PAGE } from './pager.js';
import { isTalk } from './format.js';

const KEY = 'quiverdc.pending';
const stored = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
const keep = () => { try { if (list.length) localStorage.setItem(KEY, JSON.stringify(list)); else localStorage.removeItem(KEY); } catch { /* it lasts until the page is closed */ } };

let list = stored(); // [{id, at, title, meta, blocks, note, route, marks, draft?, issue?}], oldest first
let over = null; // Map of path -> text, or null for a file that is gone. Everything else is read from the site.
let source = null; // what is published: a promise of {files, chases, build}
const wrong = new Map(); // id -> why a change can't be applied any more
/** Changes published since this browser sent them. */
export const landed = [];

export const pending = () => list;
export const whyNot = (id) => wrong.get(id);
const tell = (kind, change) => window.dispatchEvent(new CustomEvent('quiverdc:changed', { detail: { kind, change } }));

/** What is published now: {build, commit, changes}, or null where the site was not built by the workflow. */
export async function published() {
  const r = await fetch(`build.json?t=${Date.now()}`, { cache: 'no-store' });
  return r.ok ? r.json() : null;
}
/** Everything the site is made of. Fetched only by those who change something. */
export function preload() {
  source ??= (async () => {
    const build = await published(), at = `?b=${build?.build ?? Date.now()}`, get = async (path) => { const r = await fetch(path + at, { cache: 'no-cache' }); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
    const [files, chases] = await Promise.all([get('source.json'), get('chase_db/index.json')]);
    return { build, files: new Map(Object.entries(files)), chases: new Map(chases.map((c) => [`chase_db/${c.rule}/${c.slug}.json`, c])) };
  })();
  source.catch(() => { source = null; });
  return source;
}

/** The site was published anew while this page stayed open: work from the new files. */
export const outdated = () => { source = null; };

/** Applies proposals one after another: {files, lists, done: [{p, changes} or {p, error}]}. */
async function work(proposals) {
  const [{ files: base, chases }, { plan, Refusal }, { indexes }] = await Promise.all([preload(), import('./plan.js'), import('./site.js')]);
  const files = new Map(base), names = new Map(), changed = new Set(), done = [];
  for (const p of proposals) {
    const now = files.get(p.meta.path);
    if (now !== undefined) names.set(now, await blobSha(now));
    try {
      // Where a page has moved on, the workflow merges. Here the reader sees the page as they wrote it.
      const changes = plan(files, p, { blob: (t) => names.get(t), merge: (_, proposed) => proposed });
      for (const c of changes) { if (c.after === null) files.delete(c.path); else files.set(c.path, c.after); changed.add(c.path); }
      done.push({ p, changes });
    } catch (e) { if (!(e instanceof Refusal)) throw e; done.push({ p, error: e.message }); }
  }
  // Checking all proofs takes a second. A verdict stands as long as the proof and the rules it uses are the same.
  const all = [...changed].some((p) => /^(cat|fct|adj)_db\//.test(p)), rules = new Set([...changed].filter((p) => p.startsWith('rule_db/')).map((p) => p.slice(8, -5)));
  const settled = (path, c) => {
    const e = chases.get(path);
    if (!e || all || changed.has(path) || [c.rule, ...c.steps.map((s) => s.by?.rule)].some((r) => r && rules.has(r.split('@')[0]))) return null;
    const { finished, reached, needs, hand, premises, length, rules: used, largest } = e;
    return { finished, reached, needs, hand, premises, length, rules: used, largest };
  };
  const { lists } = changed.size ? indexes(files, settled) : { lists: new Map() };
  const out = new Map(lists);
  for (const path of changed) {
    out.set(path, files.get(path) ?? null);
    const shape = path.match(/^(cd_db\/[^/]+)\//)?.[1];
    if (shape && !lists.has(`${shape}/index.json`)) out.set(`${shape}/index.json`, null);
  }
  return { out, lists, done };
}

/** Lays the changes of this browser over the site afresh. */
async function lay() {
  wrong.clear();
  if (!list.length) { over = null; return; }
  try {
    const { files, build } = await preload(), sent = new Set((build?.changes ?? []).map((c) => c.id).filter(Boolean));
    const there = (p) => sent.has(p.id) || (p.marks?.length && p.marks.every(([path, mark]) => (files.has(path) ? sha256(files.get(path)) : null) === mark));
    const [out, still] = [list.filter(there), list.filter((p) => !there(p))];
    if (out.length) { landed.push(...out); list = still; keep(); }
    if (!list.length) { over = null; return; }
    const w = await work(list);
    for (const { p, error } of w.done) if (error) wrong.set(p.id, error);
    over = w.out;
  } catch (e) { console.warn('Your changes can’t be shown right now.', e); over = null; }
}
let ready = lay();

/** Reads a file of the site, as it is with the changes made here. */
export async function siteFetch(path) {
  await ready;
  if (!over?.has(path)) return fetch(path, { cache: 'no-cache' });
  const text = over.get(path);
  return new Response(text ?? 'Not found', { status: text === null ? 404 : 200 });
}

/**
 * What a proposal would do, worked out before it is sent: {error} if the workflow would refuse it,
 * otherwise {commit({id, title, note, draft})}, which shows the change from then on.
 */
export async function prepare({ meta, blocks }) {
  await ready;
  const fit = list.filter((p) => !wrong.has(p.id)), mine = { meta, blocks };
  // Sent all the same, but not shown: a comment changes nothing, and without a connection there is nothing to work it out from.
  const unseen = { commit: (more) => add({ meta, blocks, route: '', marks: [], ...more }) };
  if (isTalk(meta)) return unseen;
  let w;
  try { w = await work([...fit, mine]); } catch (e) {
    if (/^(Failed to fetch|Load failed|NetworkError|source\.json|chase_db\/index\.json)/.test(e.message)) { console.warn('The change can’t be shown before it is published.', e); return unseen; } // not the fault of the change
    return { error: `The site would not build with this change: ${e.message}` };
  }
  const { changes, error } = w.done.at(-1);
  if (error) return { error };
  const { liveRoute } = await import('./plan.js');
  let route = liveRoute(changes);
  if (route === '#/diagrams') { // the page of the gallery it is on
    const file = changes[0].path.split('/').pop(), key = changes[0].path.split('/')[1], n = JSON.parse(w.lists.get('diagrams.json')).findIndex((x) => x.key === key && x.file === file);
    if (n >= PER_PAGE) route += `/${Math.floor(n / PER_PAGE) + 1}`;
  }
  return { commit: (more) => { over = w.out; add({ meta, blocks, route, marks: changes.map((c) => [c.path, c.after === null ? null : sha256(c.after)]), ...more }); } };
}
function add({ draft, ...rest }) {
  const change = { ...rest, at: Date.now(), tried: false };
  if (draft) try { const text = localStorage.getItem(draft); if (text !== null) { change.draft = [draft, text]; localStorage.removeItem(draft); } } catch { /* no draft */ }
  list = [...list, change]; keep();
  tell('added', change);
}
/** Stops showing a change, and gives back the draft it was written from. */
export async function takeBack(id, kind = 'undone') {
  const change = list.find((p) => p.id === id);
  if (!change) return;
  list = list.filter((p) => p !== change); keep();
  if (change.draft) try { if (localStorage.getItem(change.draft[0]) === null) localStorage.setItem(...change.draft); } catch { /* full */ }
  await (ready = lay());
  tell(kind, change);
}
/** Notes how sending a change is going: issue {number, state}, tried, or problem. */
export function update(id, more) { reread(); list = list.map((p) => (p.id === id ? { ...p, ...more } : p)); keep(); }
/** Picks up what other tabs have noted. */
export function reread() { try { if (localStorage.getItem(KEY) !== null) { const now = stored(), have = new Set(list.map((p) => p.id)); if (now.length === list.length && now.every((p) => have.has(p.id))) list = now; } } catch { /* only this tab */ } }

// Another tab of the site changed something.
window.addEventListener('storage', (e) => { if (e.key !== KEY) return; const old = list.map((p) => p.id).join(); list = stored(); if (list.map((p) => p.id).join() === old) tell('status'); else { (ready = lay()).then(() => tell('elsewhere')); } });
