// Canonical form of a commutative diagram: graph -> string.
//
// Two diagrams get the same string exactly when their underlying directed
// multigraphs are isomorphic. Labels, arrow styles and grid positions are
// ignored, and so are 2-cells and pullback corners: the string is a *shape*.
//
//   commutative square   n4m4_0-1.2_1-3_2-3
//   (4 objects, 4 arrows; 0 -> 1,2; 1 -> 3; 2 -> 3)
//
// Method: colour refinement seeded by topological depth, then
// individualise-and-refine for remaining ties, keeping the least encoding.
// Automorphisms found on the way prune symmetric branches. Because depth comes
// first, every arrow of a DAG runs from a smaller number to a larger one.
// Cyclic diagrams (F left adjoint to G, loops) work too: depth is then taken on
// strongly connected components.

import { sha256 } from './sha256.js';

const MAX_KEY = 120; // keeps folder names portable (Windows path limits)

/** Quiver JSON -> { n, edges } using only objects and the arrows between them. */
export function shapeOf(q) {
  const n = q[1] ?? 0;
  const edges = [];
  for (const cell of q.slice(2 + n)) {
    const [s, t] = cell;
    const style = cell.find((x) => x && typeof x === 'object' && !Array.isArray(x))?.style;
    if (s >= n || t >= n) continue; // arrow between arrows: a 2-cell
    if (/^corner/.test(style?.name ?? '')) continue; // pullback / pushout corner
    edges.push([s, t]);
  }
  return { n, edges };
}

/** What people see instead of the key: "4 objects, 4 arrows". */
export function describeKey(key) {
  const [, n, m] = key.match(/^n(\d+)m(\d+)/).map(Number);
  return `${n} ${n === 1 ? 'object' : 'objects'}, ${m} ${m === 1 ? 'arrow' : 'arrows'}`;
}

/** Quiver JSON -> folder name in cd_db/. Internal: never shown on the site. */
export function canonicalKey(q) {
  const { n, edges } = shapeOf(q);
  return canonicalForm(n, edges);
}

export function canonicalForm(n, edges) {
  const parts = components(n, edges).map(({ size, arrows }) => canonComponent(size, arrows));
  // Components are canonised separately, then placed largest first.
  parts.sort((a, b) => b.size - a.size || b.enc.length - a.enc.length || cmp(a.enc, b.enc));
  let base = 0;
  const all = [];
  for (const p of parts) {
    for (const [s, t] of p.enc) all.push([s + base, t + base]);
    base += p.size;
  }
  const bySource = new Map();
  for (const [s, t] of all) bySource.set(s, [...(bySource.get(s) ?? []), t]);
  const head = `n${n}m${edges.length}`;
  const full = [head, ...[...bySource].map(([s, ts]) => `${s}-${ts.join('.')}`)].join('_');
  return full.length <= MAX_KEY ? full : `${head}_h${sha256(full).slice(0, 40)}`;
}

function components(n, edges) {
  const root = Array.from({ length: n }, (_, i) => i);
  const find = (x) => (root[x] === x ? x : (root[x] = find(root[x])));
  for (const [s, t] of edges) root[find(s)] = find(t);
  const groups = new Map();
  for (let v = 0; v < n; v++) {
    const r = find(v);
    if (!groups.has(r)) groups.set(r, new Map());
    groups.get(r).set(v, groups.get(r).size);
  }
  return [...groups].map(([r, ids]) => ({
    size: ids.size,
    arrows: edges.filter(([s]) => find(s) === r).map(([s, t]) => [ids.get(s), ids.get(t)]),
  }));
}

function cmp(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const d = a[i][0] - b[i][0] || a[i][1] - b[i][1];
    if (d) return d;
  }
  return a.length - b.length;
}

function canonComponent(n, edges) {
  const out = Array.from({ length: n }, () => []);
  const inn = Array.from({ length: n }, () => []);
  for (const [s, t] of edges) { out[s].push(t); inn[t].push(s); }

  const refine = (colour) => {
    let count = new Set(colour).size;
    for (;;) {
      const sig = colour.map((c, v) => [
        c,
        out[v].map((w) => colour[w]).sort((a, b) => a - b),
        inn[v].map((w) => colour[w]).sort((a, b) => a - b),
      ]);
      const order = [...sig.keys()].sort((a, b) => cmpSig(sig[a], sig[b]));
      const next = Array(n);
      order.forEach((v, i) => {
        next[v] = i && cmpSig(sig[order[i - 1]], sig[v]) === 0 ? next[order[i - 1]] : i;
      });
      const c2 = new Set(next).size;
      colour = next;
      if (c2 === count) return colour;
      count = c2;
    }
  };

  let best = null; // { enc, lab, path }
  let first = null;
  const autos = [];

  // Returns the depth to resume at: an automorphism makes the rest of the
  // current subtree a copy of one already searched.
  const search = (colour, path) => {
    const cells = new Map();
    colour.forEach((c, v) => cells.set(c, [...(cells.get(c) ?? []), v]));
    const target = [...cells].filter(([, vs]) => vs.length > 1).sort((a, b) => a[0] - b[0])[0];

    if (!target) {
      const enc = edges.map(([s, t]) => [colour[s], colour[t]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const leaf = { enc, lab: colour, path };
      if (!first) { first = best = leaf; return path.length; }
      for (const known of [first, best]) {
        if (cmp(enc, known.enc) === 0) {
          const inverse = Array(n);
          known.lab.forEach((l, v) => (inverse[l] = v));
          autos.push(colour.map((l) => inverse[l]));
          let d = 0;
          while (path[d] === known.path[d]) d++;
          return d;
        }
      }
      if (cmp(enc, best.enc) < 0) best = leaf;
      return path.length;
    }

    const [c, members] = target;
    const tried = [];
    for (const v of members) {
      if (tried.length && sameOrbit(v, tried, path)) continue;
      tried.push(v);
      // Give v the smallest number of its cell and move its cellmates up one.
      const split = colour.map((x, w) => (x === c && w !== v ? c + 1 : x));
      const back = search(refine(split), [...path, v]);
      if (back < path.length) return back;
    }
    return path.length;
  };

  const sameOrbit = (v, tried, path) => {
    const root = Array.from({ length: n }, (_, i) => i);
    const find = (x) => (root[x] === x ? x : (root[x] = find(root[x])));
    for (const g of autos) {
      if (path.every((p) => g[p] === p)) g.forEach((w, u) => (root[find(u)] = find(w)));
    }
    return tried.some((t) => find(t) === find(v));
  };

  search(refine(depths(n, out)), []);
  return { size: n, enc: best.enc };
}

function cmpSig(a, b) {
  if (a[0] !== b[0]) return a[0] - b[0];
  for (const k of [1, 2]) {
    if (a[k].length !== b[k].length) return a[k].length - b[k].length;
    for (let i = 0; i < a[k].length; i++) if (a[k][i] !== b[k][i]) return a[k][i] - b[k][i];
  }
  return 0;
}

/** Strongly connected components, in reverse topological order: { comp: vertex -> index, comps }. */
export function strong(n, out) {
  const index = Array(n).fill(-1), low = Array(n), comp = Array(n).fill(-1);
  const stack = [], comps = [];
  let t = 0;
  const visit = (v) => {
    index[v] = low[v] = t++;
    stack.push(v);
    for (const w of out[v]) {
      if (index[w] < 0) { visit(w); low[v] = Math.min(low[v], low[w]); }
      else if (comp[w] < 0) low[v] = Math.min(low[v], index[w]);
    }
    if (low[v] === index[v]) {
      const members = [];
      let w;
      do { w = stack.pop(); comp[w] = comps.length; members.push(w); } while (w !== v);
      comps.push(members);
    }
  };
  for (let v = 0; v < n; v++) if (index[v] < 0) visit(v);
  return { comp, comps };
}

/** Longest-path depth of each vertex's strongly connected component. */
function depths(n, out) {
  const { comp, comps } = strong(n, out);
  const d = Array(comps.length).fill(0);
  for (let c = comps.length - 1; c >= 0; c--)
    for (const v of comps[c]) for (const w of out[v])
      if (comp[w] !== c) d[comp[w]] = Math.max(d[comp[w]], d[c] + 1);
  return comp.map((c) => d[c]);
}
