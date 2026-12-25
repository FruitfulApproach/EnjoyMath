// A diagram rule: J1 => J2 => ... => Jn, read from the right. Shared with the workflow.
import { validate } from './qjson.js';
import { SLUG, named } from './categories.js';
import { validateTags } from './tags.js';
import { validateCitations } from './cite.js';
import { validateExact } from './exact.js';
import { hasCycle } from './cycles.js';
import { validateWhere } from './types.js';
import { links, validateBlocks, validateLogic } from './blocks.js';

/** What a new proof starts from. */
export const PROOF_STUB = `::: exercise
Assume the first diagram. What do you have to work with?
:::

::: exercise
Deduce the last diagram.
:::
`;

export function validateRule(r) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(r && typeof r === 'object', 'Not a rule.');
  const title = String(r.title ?? '').trim(), description = String(r.description ?? '').trim();
  ok(title && title.length <= 120 && !/\n/.test(title), 'The rule needs a title.');
  ok(description.length <= 8000, 'The description is too long.');
  // A proof is written by a person, approved like any change, and given as exercises.
  const proof = String(r.proof ?? '').replace(/\r\n?/g, '\n').trim();
  ok(proof.length <= 20000, 'The proof is too long.');
  ok(proof !== PROOF_STUB.trim(), 'The proof is still the unedited stub. Write it, or clear the box.');
  ok(!proof || /^:{3,} *exercise\b/m.test(proof), 'A proof is given as exercises: it needs at least one “::: exercise” block.');
  ok(Array.isArray(r.steps) && r.steps.length >= 1 && r.steps.length <= 30, 'A rule needs between 1 and 30 diagrams.');
  // About F ⊣ G: F goes from C to D. See adjunctions.js.
  ok(r.adjunction !== true || r.steps.every((s) => ['any', 'd'].includes(s?.category)), 'A rule about an adjunction F ⊣ G has its diagrams in 𝒞, where F starts, or in 𝒟, where F arrives.');
  const steps = r.steps.map((s, i) => {
    try { validate(s.diagram); } catch { throw new Error(`Diagram ${i + 1} is not a Quiver diagram.`); }
    ok(typeof s.commutes === 'boolean' && SLUG.test(s.category ?? ''), `Diagram ${i + 1} is missing its badges.`);
    ok(!s.commutes || !hasCycle(s.diagram), `Diagram ${i + 1} is marked as commuting but contains a cycle.`);
    let exact;
    try { exact = validateExact(s.diagram, s.exact); } catch (e) { throw new Error(`Diagram ${i + 1}: ${e.message}`); }
    return { ...named(s), diagram: s.diagram, commutes: s.commutes, category: s.category, ...(exact && { exact }) };
  });
  const where = validateWhere(r.where), citations = validateCitations(r.citations), tags = validateTags(r.tags);
  // A definition says what a name means, so it has nothing to prove. Blocks: see blocks.js.
  const blocks = validateBlocks(r.blocks, steps.length), logic = validateLogic(r, links({ steps, blocks }).length);
  ok(r.definition !== true || (!proof && r.adjunction !== true), 'A definition has no proof, and is not about an adjunction.');
  return { title, ...(description && { description }), ...(r.definition === true && { definition: true }), ...(blocks && { blocks }), ...logic, ...(r.adjunction === true && { adjunction: true }), ...(where && { where }), ...(proof && { proof }), ...(tags && { tags }), ...(citations && { citations }), steps };
}

/** KaTeX for the reading with every bracket shown, e.g. J_1 => (J_2 => J_3). */
export function bracketed(n) {
  const names = n <= 5 ? Array.from({ length: n }, (_, i) => `J_${i + 1}`) : ['J_1', 'J_2', '\\cdots', `J_{${n}}`];
  return names.reduceRight((rest, j, i) => (i === names.length - 2 ? `${j} \\implies ${rest}` : `${j} \\implies (${rest})`));
}
