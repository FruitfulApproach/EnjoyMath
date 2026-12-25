// Canonical form of a coloured, edge-labelled directed graph. The same file runs in the browser and in Node.
//
// canonGraph(colours, edges) -> { order, enc }
//   colours: one string per vertex. edges: [from, to, label].
//   order[i] is the vertex that gets place i; enc is a string that two graphs share exactly when there is a
//   bijection of their vertices that keeps every colour and every labelled edge.
//
// Method: colour refinement, then individualise-and-refine for the ties that remain, keeping the least encoding.
// Automorphisms found on the way prune branches that are copies of ones already searched.

const pad = (n) => String(n).padStart(5, '0');

export function canonGraph(colours, edges) {
  const n = colours.length;
  if (!n) return { order: [], enc: '' };
  const out = Array.from({ length: n }, () => []), inn = Array.from({ length: n }, () => []);
  for (const [s, t, l] of edges) { out[s].push([l, t]); inn[t].push([l, s]); }

  // A colouring gives every vertex the first place of its cell, so cells are numbered in a way that does not
  // depend on how the vertices came in.
  const number = (sig) => {
    const order = [...sig.keys()].sort((a, b) => (sig[a] < sig[b] ? -1 : sig[a] > sig[b] ? 1 : 0));
    const next = Array(n);
    order.forEach((v, i) => { next[v] = i && sig[order[i - 1]] === sig[v] ? next[order[i - 1]] : i; });
    return next;
  };
  const refine = (colour) => {
    let count = new Set(colour).size;
    for (;;) {
      const side = (list) => list.map(([l, w]) => `${l}:${pad(colour[w])}`).sort().join(',');
      colour = number(colour.map((c, v) => `${pad(c)}|${side(out[v])}|${side(inn[v])}`));
      const now = new Set(colour).size;
      if (now === count) return colour;
      count = now;
    }
  };
  const encode = (place) => {
    const at = Array(n);
    place.forEach((p, v) => { at[p] = colours[v]; });
    return `${at.join(';')}#${edges.map(([s, t, l]) => `${pad(place[s])}>${pad(place[t])}:${l}`).sort().join(';')}`;
  };

  let best = null, first = null;
  const autos = [];
  const sameOrbit = (v, tried, path) => {
    const root = Array.from({ length: n }, (_, i) => i);
    const find = (x) => (root[x] === x ? x : (root[x] = find(root[x])));
    for (const g of autos) if (path.every((p) => g[p] === p)) g.forEach((w, u) => { root[find(u)] = find(w); });
    return tried.some((t) => find(t) === find(v));
  };
  // Returns the depth to go on from: an automorphism makes the rest of the subtree a copy of one searched before.
  const search = (colour, path) => {
    const cells = new Map();
    colour.forEach((c, v) => cells.set(c, [...(cells.get(c) ?? []), v]));
    const target = [...cells].filter(([, vs]) => vs.length > 1).sort((a, b) => a[0] - b[0])[0];
    if (!target) {
      const leaf = { enc: encode(colour), lab: colour, path };
      if (!first) { first = best = leaf; return path.length; }
      for (const known of [first, best]) {
        if (leaf.enc === known.enc) {
          const inverse = Array(n);
          known.lab.forEach((l, v) => { inverse[l] = v; });
          autos.push(colour.map((l) => inverse[l]));
          let d = 0;
          while (d < path.length && path[d] === known.path[d]) d++;
          return d;
        }
      }
      if (leaf.enc < best.enc) best = leaf;
      return path.length;
    }
    const [c, members] = target, tried = [];
    for (const v of members) {
      if (tried.length && sameOrbit(v, tried, path)) continue;
      tried.push(v);
      const back = search(refine(colour.map((x, w) => (x === c && w !== v ? c + 1 : x))), [...path, v]);
      if (back < path.length) return back;
    }
    return path.length;
  };
  search(refine(number(colours)), []);
  const order = Array(n);
  best.lab.forEach((p, v) => { order[p] = v; });
  return { order, enc: best.enc };
}
