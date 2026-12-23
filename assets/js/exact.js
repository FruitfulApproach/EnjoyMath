// Exactness: a step may say that it is exact at some objects, as pairs [arrow in, arrow out] of cell numbers.
// It includes that the composite of the two arrows is zero. No page code here.
import { blank, normal } from './labels.js';

const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const plain = (q, i) => i >= q[1] && i < q.length - 2 && q[2 + i][0] < q[1] && q[2 + i][1] < q[1] && !/^corner/.test(optsOf(q[2 + i]).style?.name ?? '');
/** Every place where one arrow follows another. */
export function places(q) {
  const out = [];
  for (let i = q[1]; i < q.length - 2; i++) for (let j = q[1]; j < q.length - 2; j++) if (i !== j && plain(q, i) && plain(q, j) && q[2 + i][1] === q[2 + j][0]) out.push([i, j]);
  return out;
}
/** Tidies a claim, or throws. Returns undefined when nothing is claimed. */
export function validateExact(q, exact) {
  if (exact === undefined || (Array.isArray(exact) && !exact.length)) return undefined;
  const can = new Set(places(q).map(String));
  if (!Array.isArray(exact) || exact.length > 200 || !exact.every((p) => Array.isArray(p) && p.length === 2 && can.has(String(p)))) throw new Error('It claims exactness where no arrow follows another.');
  return [...new Map(exact.map((p) => [String(p), [p[0], p[1]]])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}
const has = (s, p) => !!s.exact?.some((e) => e[0] === p[0] && e[1] === p[1]);
const zero = (q, v) => q[2 + v][2]?.trim() === '0';
/** Is step s exact there? 0 -> A -> B is exact at A when the arrow is mono, and A -> B -> 0 at B when it is epi. */
export function exactAt(s, [i, j]) {
  if (has(s, [i, j])) return true;
  const q = s.diagram, a = q[2 + i], b = q[2 + j], tail = optsOf(b).style?.tail?.name, head = optsOf(a).style?.head?.name;
  return (zero(q, a[0]) && ['mono', 'hook'].includes(tail)) || (zero(q, b[1]) && head === 'epi');
}
const nameOf = (q, i) => [i, q[2 + i][0], q[2 + i][1]].map((k) => (blank(q[2 + k][2]) ? `?${k}` : normal(q[2 + k][2]))).join('\u0003');
/** What is left of the claims after the drawing was edited: arrows are recognised by their names. */
export function carryExact(old, q) {
  if (!old?.exact) return undefined;
  const now = new Map(); for (let i = q[1]; i < q.length - 2; i++) if (plain(q, i)) now.set(nameOf(q, i), i);
  const kept = old.exact.map((p) => p.map((i) => now.get(nameOf(old.diagram, i)))).filter((p) => p.every((i) => i !== undefined));
  try { return validateExact(q, kept); } catch { return undefined; }
}
/** The rows (axis 1) or columns (axis 0) on which arrows follow each other. */
export const straight = (q, axis) => places(q).filter((p) => p.every((i) => q[2 + q[2 + i][0]][axis] === q[2 + q[2 + i][1]][axis]) );
/** How the badge puts it; objects are KaTeX. {text, at: [labels]} or null. */
export function exactPhrase(s) {
  if (!s.exact?.length) return null;
  const q = s.diagram, rows = straight(q, 1), cols = straight(q, 0), all = (l) => l.length > 0 && l.every((p) => exactAt(s, p)), only = (l) => s.exact.every((p) => l.some((x) => String(x) === String(p)));
  const lines = (l, axis) => new Set(l.map((p) => q[2 + q[2 + p[0]][0]][axis])).size;
  if (all(rows) && only(rows)) return { text: lines(rows, 1) > 1 ? 'Exact rows' : 'Exact row', at: [] };
  if (all(cols) && only(cols)) return { text: lines(cols, 0) > 1 ? 'Exact columns' : 'Exact column', at: [] };
  if (all(rows) && all(cols) && only([...rows, ...cols])) return { text: 'Exact rows and columns', at: [] };
  const others = s.exact.filter((p) => !rows.some((x) => String(x) === String(p)));
  if (all(rows)) return { text: `Exact ${lines(rows, 1) > 1 ? 'rows' : 'row'}, and at`, at: [...new Set(others.map((p) => q[2 + q[2 + p[0]][1]][2] || '\\bullet'))] };
  return { text: 'Exact at', at: [...new Set(s.exact.map((p) => q[2 + q[2 + p[0]][1]][2] || '\\bullet'))] };
}
