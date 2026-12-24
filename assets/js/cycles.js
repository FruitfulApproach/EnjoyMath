// On this site a commuting diagram is acyclic by definition. Arrows may be parallel (and then
// commuting says they are equal), but a directed cycle in a diagram marked as commuting is a mistake,
// and is drawn in red until it is broken. Shared with the workflow.
import { strong } from './canon.js';

const optsOf = (e) => e.find((o) => o && typeof o === 'object' && !Array.isArray(o));

/** Positions in the Quiver array's cell list (objects first, then arrows) that lie on a directed cycle. */
export function onCycle(q) {
  const n = q[1], cells = q.slice(2), hit = new Set(), out = Array.from({ length: n }, () => []);
  const arrows = [];
  cells.forEach((e, i) => {
    if (i < n || e[0] >= n || e[1] >= n || /^corner/.test(optsOf(e)?.style?.name ?? '')) return;
    arrows.push(i);
    out[e[0]].push(e[1]);
  });
  const { comp } = strong(n, out);
  // An arrow is on a cycle exactly when there is a way back from its target to its source.
  for (const i of arrows) if (comp[cells[i][0]] === comp[cells[i][1]]) { hit.add(i); hit.add(cells[i][0]); hit.add(cells[i][1]); }
  return hit;
}
export const hasCycle = (q) => onCycle(q).size > 0;

export const RED = [10, 70, 43, 1];
/** A copy for display only, with every cycle coloured red using Quiver's own colours. */
export function withRed(q, commutes) {
  const hit = commutes ? onCycle(q) : new Set();
  if (!hit.size) return q;
  return [q[0], q[1], ...q.slice(2).map((c, i) => {
    if (!hit.has(i)) return c;
    if (i < q[1]) return c[2] ? [c[0], c[1], c[2], RED] : c;
    const label = typeof c[2] === 'string' ? c[2] : '', side = typeof c[3] === 'number' ? c[3] : 0;
    return [c[0], c[1], label, side, { ...optsOf(c), colour: RED }, ...(label ? [RED] : [])];
  })];
}
export const CYCLE_NOTE = 'It is marked as commuting but contains a cycle. Commuting diagrams are acyclic here.';
