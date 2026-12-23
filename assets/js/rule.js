// A diagram rule: J1 => J2 => ... => Jn, read from the right. Shared with the workflow.
import { validate } from './qjson.js';
import { SLUG } from './categories.js';
import { hasCycle } from './cycles.js';

export function validateRule(r) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(r && typeof r === 'object', 'Not a rule.');
  const title = String(r.title ?? '').trim(), description = String(r.description ?? '').trim();
  ok(title && title.length <= 120 && !/\n/.test(title), 'The rule needs a title.');
  ok(description.length <= 8000, 'The description is too long.');
  ok(Array.isArray(r.steps) && r.steps.length >= 1 && r.steps.length <= 30, 'A rule needs between 1 and 30 diagrams.');
  const steps = r.steps.map((s, i) => {
    try { validate(s.diagram); } catch { throw new Error(`Diagram ${i + 1} is not a Quiver diagram.`); }
    ok(typeof s.commutes === 'boolean' && SLUG.test(s.category ?? ''), `Diagram ${i + 1} is missing its badges.`);
    ok(!s.commutes || !hasCycle(s.diagram), `Diagram ${i + 1} is marked as commuting but contains a cycle.`);
    return { diagram: s.diagram, commutes: s.commutes, category: s.category };
  });
  return { title, ...(description && { description }), steps };
}

/** KaTeX for the reading with every bracket shown, e.g. J_1 => (J_2 => J_3). */
export function bracketed(n) {
  const names = n <= 5 ? Array.from({ length: n }, (_, i) => `J_${i + 1}`) : ['J_1', 'J_2', '\\cdots', `J_{${n}}`];
  return names.reduceRight((rest, j, i) => (i === names.length - 2 ? `${j} \\implies ${rest}` : `${j} \\implies (${rest})`));
}
