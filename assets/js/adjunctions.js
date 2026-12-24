// Adjunctions F ⊣ G between functors of the database. No page code here: the workflow uses this too.
// The rules about adjunctions are written once, for F from C ("any") to D ("d") and G back, with the unit \mathrm{\eta}
// and the counit \mathrm{\varepsilon}. For each adjunction they are read again with its own functors and categories.
import { SLUG } from './categories.js';
import { applyTo, display } from './functors.js';
import { validateCitations } from './cite.js';

export function validateAdjunction(a) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(a && typeof a === 'object', 'Not an adjunction.');
  const name = String(a.name ?? '').trim(), description = String(a.description ?? '').trim();
  ok(name && name.length <= 80 && !/[\n$]/.test(name), 'The adjunction needs a short name.');
  ok(SLUG.test(a.left ?? '') && SLUG.test(a.right ?? ''), 'Choose the left and the right adjoint.');
  ok(description && description.length <= 4000, 'The adjunction needs a description of at most 4000 characters.');
  const citations = validateCitations(a.citations);
  return { name, left: a.left, right: a.right, ...(citations && { citations }), description };
}
/** Do the two functors run between the same categories in opposite directions? Returns what is wrong, or null. */
export function mismatch(F, G) {
  if (!F || !G) return 'One of the two functors is not in the database. Add it first.';
  if (F.variance !== 'covariant' || G.variance !== 'covariant') return 'Both functors have to be covariant.';
  if (F.domain !== G.codomain || F.codomain !== G.domain) return 'The right adjoint has to go back from where the left adjoint arrives to where it starts.';
  return null;
}
export const symbol = (F, G) => `${display(F)} \\dashv ${display(G)}`;

/** Reads F(…) and G(…) in a label as two given functors. */
export function rewrite(label, F, G) {
  let out = '';
  for (let i = 0; i < label.length; i++) {
    const f = label[i + 1] === '(' && !/[A-Za-z\\]/.test(label[i - 1] ?? '') ? { F, G }[label[i]] : null;
    if (!f) { out += label[i]; continue; }
    let depth = 0, j = i + 1;
    do { if (label[j] === '(') depth++; if (label[j] === ')') depth--; j++; } while (depth && j < label.length);
    out += applyTo(f.notation, rewrite(label.slice(i + 2, j - 1), F, G));
    i = j - 1;
  }
  return out;
}
export const specialise = (rule, adj, F, G) => ({
  slug: `${rule.slug}@${adj.slug}`, title: `${rule.title}: ${adj.name}`, adjunction: adj.slug, ...(rule.tags && { tags: rule.tags }),
  steps: rule.steps.map((s) => ({ ...s, category: s.category === 'd' ? F.codomain : F.domain, diagram: [s.diagram[0], s.diagram[1], ...s.diagram.slice(2).map((c) => (typeof c[2] === 'string' ? [c[0], c[1], rewrite(c[2], F, G), ...c.slice(3)] : c))] })),
});
/** Every rule about adjunctions, for every adjunction there is. functor(slug) finds a functor. */
export const instances = (rules, adjs, functor) => adjs.flatMap((a) => { const F = functor(a.left), G = functor(a.right); return mismatch(F, G) ? [] : rules.filter((r) => r.adjunction === true).map((r) => specialise(r, a, F, G)); });
