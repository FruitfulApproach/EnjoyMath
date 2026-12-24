// Where else a diagram is drawn: the same one, the same one in other letters, or as a part of a larger one.
// No page code here, so the tests can use it.
import { placements, unify, variables } from './chase.js';
import { blank, normal } from './labels.js';

const plain = (x, y, s) => ((blank(x) && blank(y)) || (!blank(x) && !blank(y) && normal(x) === normal(y)) ? [s] : []);
const first = (gen) => { const r = gen.next(); return r.done ? null : r.value; };

/** Reads b as a with a's letters replaced: the replacements, or null. An unnamed cell of a fits anything. */
function renamed(a, b) {
  const vars = variables([{ diagram: a }]);
  const hit = first(placements(a, b, (x, y, s) => (blank(x) ? [s] : blank(y) ? [] : unify(x, y, vars, s)), new Map()));
  return hit && hit.state;
}
/** Only what really changes, as [letter, what stands for it]. */
const changes = (sub) => [...sub].filter(([k, v]) => normal(k) !== normal(v));

/**
 * How diagram q appears in diagram d: null, or { whole, sub, general }. sub lists the letters to replace.
 * general: d is the more general one, so it is d's letters that are replaced to get q.
 */
export function appears(q, d, { rename = true, parts = false } = {}) {
  const whole = q[1] === d[1] && q.length === d.length;
  if (!whole && (!parts || q.length > d.length || q[1] > d[1])) return null;
  if (first(placements(q, d, plain, 0)) && (!whole || first(placements(d, q, plain, 0)))) return { whole, sub: [], general: false };
  if (!rename) return null;
  const there = renamed(q, d);
  if (there) return { whole, sub: changes(there), general: false };
  const back = whole && renamed(d, q);
  return back ? { whole, sub: changes(back), general: true } : null;
}
