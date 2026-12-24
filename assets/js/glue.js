// Gluing two diagrams along a shared side. No page code here: the workflow uses this too.
//
// The right side of one diagram is the path along its outer edge from its top right corner to its
// bottom right corner, and so on for the other sides. When the right side of A and the left side of
// B are the same directed path p, name by name, A and B can be glued along p. If both commute, so
// does the result: any route that crosses p can be pushed along p, back into one of the two.
import { joinElements, normal, splitElements } from './labels.js';

const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const isCorner = (c) => /^corner/.test(optsOf(c).style?.name ?? '');
const blank = (l) => typeof l !== 'string' || !l.trim() || l.trim() === '\\bullet';

// Each side becomes the right side after turning or reflecting the plane; `hand` is -1 for a reflection.
const TURN = { right: [(x, y) => [x, y], 1], left: [(x, y) => [-x, y], -1], bottom: [(x, y) => [y, x], -1], top: [(x, y) => [-y, x], 1] };

/** The directed path along one side: {vertices, arrows} as cell numbers, in the direction of the arrows. Or null. */
export function sidePath(q, side) {
  const n = q[1], cells = q.slice(2), [turn, hand] = TURN[side], at = cells.slice(0, n).map((c) => turn(c[0], c[1]));
  const pick = (better) => at.reduce((best, p, i) => (better(p, at[best]) ? i : best), 0);
  const start = pick((a, b) => a[1] < b[1] || (a[1] === b[1] && a[0] > b[0])), end = pick((a, b) => a[1] > b[1] || (a[1] === b[1] && a[0] > b[0]));
  const near = Array.from({ length: n }, () => []);
  cells.forEach((c, i) => {
    if (i < n || c[0] >= n || c[1] >= n || c[0] === c[1] || isCorner(c)) return;
    const o = optsOf(c), bend = -((o.offset ?? 0) * 4 + (o.curve ?? 0) * 11) * hand; // to the left of travel
    near[c[0]].push({ i, to: c[1], ahead: true, bend }); near[c[1]].push({ i, to: c[0], ahead: false, bend: -bend });
  });
  const vertices = [start], arrows = [], ways = new Set();
  let v = start, back = [0, -1], came = null;
  while (v !== end) {
    // Keep the outside on the left: take the first arrow clockwise from the way we came.
    const angle = ({ to }) => { const d = [at[to][0] - at[v][0], at[to][1] - at[v][1]], a = Math.atan2(back[0] * d[1] - back[1] * d[0], back[0] * d[0] + back[1] * d[1]); return a <= 1e-9 ? a + 2 * Math.PI : a; };
    const next = near[v].filter((e) => e.i !== came).sort((a, b) => angle(a) - angle(b) || b.bend - a.bend)[0];
    if (!next || vertices.includes(next.to)) return null;
    ways.add(next.ahead);
    back = [at[v][0] - at[next.to][0], at[v][1] - at[next.to][1]];
    arrows.push(next.i); vertices.push(next.to); came = next.i; v = next.to;
  }
  if (ways.size > 1) return null; // arrows pointing against each other are not a path
  return ways.has(false) ? { vertices: vertices.reverse(), arrows: arrows.reverse() } : { vertices, arrows };
}

const claims = (c) => { const s = optsOf(c).style ?? {}; return { tail: s.tail, head: s.head }; };
/** One arrow drawn twice: keep what either drawing says about it. */
function merged(a, b) {
  const o = structuredClone(optsOf(a)), other = claims(b), s = o.style ?? {};
  if (!s.tail && other.tail) s.tail = other.tail;
  if (!s.head && other.head) s.head = other.head;
  if (!optsOf(b).style?.body) delete s.body; // solid wins over dashed
  if (Object.keys(s).length) o.style = s; else delete o.style;
  const colour = a.find((x, i) => i > 3 && Array.isArray(x));
  return [a[0], a[1], a[2] ?? '', typeof a[3] === 'number' ? a[3] : 0, ...(Object.keys(o).length || colour ? [o] : []), ...(colour ? [colour] : [])];
}

/** The shared side of two neighbours, or null. b sits to the right of a (side "right") or below it ("bottom"). */
export function seam(a, b, side) {
  if (a.category !== b.category) return null;
  const p = sidePath(a.diagram, side), r = sidePath(b.diagram, { right: 'left', bottom: 'top' }[side]);
  if (!p || !r || p.vertices.length !== r.vertices.length) return null;
  const A = a.diagram.slice(2), B = b.diagram.slice(2), text = (cells, i) => (blank(cells[i][2]) ? null : normal(cells[i][2]));
  if (!p.vertices.every((v, k) => text(A, v) !== null && text(A, v) === text(B, r.vertices[k]))) return null;
  // Two unnamed arrows need not be equal, unless they start or end at 0.
  const zero = (k) => [k, k + 1].some((x) => text(A, p.vertices[x]) === '0');
  if (!p.arrows.every((e, k) => text(A, e) === text(B, r.arrows[k]) && (text(A, e) !== null || zero(k)))) return null;
  const size = p.vertices.length + p.arrows.length;
  if (size === A.length || size === B.length) return null; // one of them would add nothing
  return { a: p, b: r };
}
/** KaTeX for the path, e.g. A \xrightarrow{f} B. */
export const pathTex = (q, p) => p.vertices.map((v, k) => `${k ? `\\xrightarrow{${q[2 + p.arrows[k - 1]][2] ?? ''}}` : ''}${splitElements(q[2 + v][2]).object}`).join(' ');

/** Both diagrams as one, or null when they do not share that side. */
export function glue(a, b, side) {
  const s = seam(a, b, side);
  if (!s) return null;
  const A = a.diagram.slice(2), B = b.diagram.slice(2), nA = a.diagram[1], nB = b.diagram[1];
  // Work with (across, along): "along" runs down the seam for left-right, and across the page for top-bottom.
  const flip = side === 'bottom', put = ([u, w]) => (flip ? [w, u] : [u, w]);
  const pa = A.slice(0, nA).map((c) => put(c)), pb = B.slice(0, nB).map((c) => put(c));
  const knots = s.b.vertices.map((v, k) => [pb[v][1], pa[s.a.vertices[k]][1]]).sort((x, y) => x[0] - y[0]);
  const turned = knots.length > 1 && knots[0][1] > knots.at(-1)[1]; // B is drawn the other way up
  const slope = turned ? -1 : 1;
  const along = (w) => {
    if (w <= knots[0][0]) return knots[0][1] + slope * (w - knots[0][0]);
    if (w >= knots.at(-1)[0]) return knots.at(-1)[1] + slope * (w - knots.at(-1)[0]);
    const i = knots.findIndex((k) => k[0] >= w), [w0, z0] = knots[i - 1], [w1, z1] = knots[i];
    return w1 === w0 ? z1 : z0 + ((w - w0) / (w1 - w0)) * (z1 - z0);
  };
  const shared = new Map(s.b.vertices.map((v, k) => [v, s.a.vertices[k]])), own = [...pb.keys()].filter((v) => !shared.has(v));
  const key = (u, w) => `${u},${Math.round(w * 1e6)}`, taken = new Set(pa.map(([u, w]) => key(u, w)));
  let shift = Math.max(...s.b.vertices.map((v, k) => pa[s.a.vertices[k]][0] - pb[v][0]));
  while (own.some((v) => taken.has(key(pb[v][0] + shift, along(pb[v][1]))))) shift++;
  const spots = [...pa, ...own.map((v) => [pb[v][0] + shift, along(pb[v][1])])];
  const tidy = (k) => { // whole numbers from 0, as Quiver wants
    const xs = spots.map((p) => p[k]), low = Math.min(...xs);
    if (xs.every((x) => Number.isInteger(x))) return (x) => x - low;
    const ranks = [...new Set(xs.map((x) => Math.round(x * 1e6)))].sort((x, y) => x - y);
    return (x) => ranks.indexOf(Math.round(x * 1e6));
  };
  const fu = tidy(0), fw = tidy(1), cellsV = [...A.slice(0, nA), ...own.map((v) => B[v])].map((c, i) => [...put([fu(spots[i][0]), fw(spots[i][1])]), ...c.slice(2)]);
  // Elements written on either drawing of a shared object are kept.
  for (const [v, w] of shared) { const x = splitElements(cellsV[w][2]), y = splitElements(B[v][2]), more = y.elements.filter((e) => !x.elements.some((z) => normal(z) === normal(e))); if (more.length) cellsV[w] = [cellsV[w][0], cellsV[w][1], joinElements([...x.elements, ...more], x.object), ...cellsV[w].slice(3)]; }
  const n = cellsV.length, fromA = (i) => (i < nA ? i : i - nA + n), nextB = new Map(own.map((v, k) => [v, nA + k]));
  for (const [v, w] of shared) nextB.set(v, w);
  s.b.arrows.forEach((e, k) => nextB.set(e, fromA(s.a.arrows[k])));
  const twin = new Map(s.a.arrows.map((e, k) => [e, B[s.b.arrows[k]]]));
  const out = A.slice(nA).map((c, i) => { const m = twin.has(i + nA) ? merged(c, twin.get(i + nA)) : c; return [fromA(m[0]), fromA(m[1]), ...m.slice(2)]; });
  B.slice(nB).forEach((c, i) => {
    if (nextB.has(i + nB)) return;
    nextB.set(i + nB, n + out.length);
    let rest = c.slice(2);
    if (turned) { // seen in a mirror, left of an arrow is right of it
      const o = structuredClone(optsOf(c));
      for (const k of ['curve', 'offset']) if (o[k]) o[k] = -o[k];
      rest = [c[2] ?? '', { 0: 2, 2: 0 }[typeof c[3] === 'number' ? c[3] : 0] ?? c[3], ...(Object.keys(o).length ? [o] : []), ...c.slice(4).filter(Array.isArray)];
    }
    out.push([nextB.get(c[0]), nextB.get(c[1]), ...rest]);
  });
  if (n + out.length > 400) return null;
  const exact = [...(a.exact ?? []).map((p) => p.map(fromA)), ...(b.exact ?? []).map((p) => p.map((i) => nextB.get(i)))].filter((p, k, all) => all.findIndex((x) => String(x) === String(p)) === k).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return { diagram: [0, n, ...cellsV, ...out], commutes: a.commutes && b.commutes, category: a.category, ...(exact.length && { exact }) };
}
