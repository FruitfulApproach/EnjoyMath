// Lays categories and functors out on Quiver's grid, so the picture is itself a diagram
// that opens in the editor: categories are objects, functors are arrows.
import { display } from './functors.js';

export function functorGraph(cats, functors) {
  const at = new Map(cats.map((c, i) => [c.slug, i]));
  const fs = functors.filter((f) => at.has(f.domain) && at.has(f.codomain));
  const pairs = new Map(), loops = new Map();
  fs.forEach((f, i) => {
    const s = at.get(f.domain), t = at.get(f.codomain);
    const [m, k] = s === t ? [loops, s] : [pairs, `${Math.min(s, t)},${Math.max(s, t)}`];
    m.set(k, [...(m.get(k) ?? []), i]);
  });
  const pos = place(cats.length, [...pairs.keys()].map((k) => k.split(',').map(Number)), loops);
  const cell = fs.map((f) => [at.get(f.domain), at.get(f.codomain), display(f), 0, f.variance === 'contravariant' ? { style: { body: { name: 'dashed' } } } : {}]);
  // Functors between the same two categories fan out; the sign follows the arrow's own direction.
  for (const list of pairs.values()) list.forEach((i, k) => {
    const slot = k - (list.length - 1) / 2, bend = slot * (list.length > 3 ? 4 : 5), forward = cell[i][0] < cell[i][1];
    if (list.length > 1) cell[i][4].label_position = Math.round(50 + slot * (forward ? 1 : -1) * Math.min(18, 50 / list.length));
    cell[i][3] = 1;
    if (bend) cell[i][4].curve = Math.round(bend) * (forward ? 1 : -1);
  });
  // Endofunctors loop out through the sides with the fewest neighbours.
  for (const [v, list] of loops) {
    const busy = [...pairs.keys()].map((k) => k.split(',').map(Number)).filter((p) => p.includes(v)).map(([a, b]) => { const w = a === v ? b : a; return Math.atan2(pos[w][0] - pos[v][0], -(pos[w][1] - pos[v][1])) * 180 / Math.PI; });
    const used = [...busy], taken = new Set();
    for (const i of list) {
      const gap = (a) => Math.min(181, ...used.map((b) => Math.abs(((a - b + 540) % 360) - 180)));
      const best = [0, 45, 90, 135, 180, -135, -90, -45].sort((a, b) => taken.has(a) - taken.has(b) || gap(b) - gap(a))[0];
      taken.add(best);
      used.push(best);
      Object.assign(cell[i][4], { shape: 'arc', radius: 3, ...(best && { angle: best }) });
    }
  }
  const x0 = Math.min(...pos.map((p) => p[0])), y0 = Math.min(...pos.map((p) => p[1]));
  // One empty square of the grid between neighbours, so the labels have room.
  const arrows = cell.map((c) => (Object.keys(c[4]).length ? c : c.slice(0, 4)));
  return { q: [0, cats.length, ...cats.map((c, i) => [(pos[i][0] - x0) * 2, (pos[i][1] - y0) * 2, c.name]), ...arrows], functors: fs };
}

// Simulated annealing with a fixed seed: short edges, no edge through a node, few crossings.
function place(n, edges, loops) {
  if (n === 1) return [[0, 0]];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cols = Math.max(2, Math.ceil(Math.sqrt(n * 2))), rows = Math.max(2, Math.ceil(n / cols) + 1);
  const spots = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) spots.push([x, y]);
  const degree = Array(n).fill(0);
  for (const [a, b] of edges) { degree[a]++; degree[b]++; }
  const centre = [(cols - 1) / 2, (rows - 1) / 2];
  const order = [...Array(n).keys()].sort((a, b) => degree[b] - degree[a]);
  const near = [...spots.keys()].sort((a, b) => Math.hypot(spots[a][0] - centre[0], spots[a][1] - centre[1]) - Math.hypot(spots[b][0] - centre[0], spots[b][1] - centre[1]));
  const at = Array(n), who = Array(spots.length).fill(-1);
  order.forEach((v, i) => { at[v] = near[i]; who[near[i]] = v; });
  const P = (v) => spots[at[v]];
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const cost = () => {
    let total = 0;
    edges.forEach(([a, b], i) => {
      const p = P(a), q = P(b), dx = q[0] - p[0], dy = q[1] - p[1];
      total += dx * dx + dy * dy * 1.3;
      for (let v = 0; v < n; v++) {
        if (v === a || v === b) continue;
        const r = P(v), t = ((r[0] - p[0]) * dx + (r[1] - p[1]) * dy) / (dx * dx + dy * dy);
        if (t > 0 && t < 1 && Math.hypot(p[0] + t * dx - r[0], p[1] + t * dy - r[1]) < 0.35) total += 14;
      }
      for (let j = i + 1; j < edges.length; j++) {
        const [c, d] = edges[j];
        if (c === a || c === b || d === a || d === b) continue;
        const r = P(c), s = P(d);
        if (side(p, q, r) * side(p, q, s) < 0 && side(r, s, p) * side(r, s, q) < 0) total += 5;
      }
    });
    return total;
  };
  let now = cost(), best = now, keep = [...at];
  const steps = Math.min(9000, 900 * n);
  for (let i = 0; i < steps; i++) {
    const heat = 6 * (1 - i / steps) ** 2 + 0.01;
    const v = Math.floor(rnd() * n), s = Math.floor(rnd() * spots.length), w = who[s], old = at[v];
    if (s === old) continue;
    const swap = () => { at[v] = s; who[s] = v; who[old] = w; if (w >= 0) at[w] = old; };
    swap();
    const next = cost();
    if (next <= now || rnd() < Math.exp((now - next) / heat)) { now = next; if (now < best) { best = now; keep = [...at]; } }
    else { at[v] = old; who[old] = v; who[s] = w; if (w >= 0) at[w] = s; }
  }
  return keep.map((s) => spots[s]);
}
