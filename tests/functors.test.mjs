import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { applyTo, applies, target, image, display } from '../assets/js/functors.js';
import { functorGraph } from '../assets/js/graph.js';
import { hasCycle, withRed, onCycle, RED } from '../assets/js/cycles.js';
import { bracketed, validateRule } from '../assets/js/rule.js';
import { validate } from '../assets/js/qjson.js';
const load = (d) => JSON.parse(readFileSync(new URL(`../${d}/index.json`, import.meta.url)));
const cats = load('cat_db'), fs = load('fct_db');
const C = (s) => cats.find((c) => c.slug === s), F = (s) => fs.find((f) => f.slug === s);
const mono = { style: { tail: { name: 'mono' } } }, epi = { style: { head: { name: 'epi' } } };

test('the full stop is where the argument goes', () => {
  assert.equal(applyTo('\\operatorname{Hom}_{C}(A, .)', 'X'), '\\operatorname{Hom}_{C}(A, {X})');
  assert.equal(applyTo('\\text{Hom}_{C}(A, .)', 'g \\circ f'), '\\text{Hom}_{C}(A, {g \\circ f})');
  assert.equal(applyTo('.^{*}', 'g \\circ f'), '(g \\circ f)^{*}');
  assert.equal(applyTo('M \\otimes .', 'A \\oplus B'), 'M \\otimes (A \\oplus B)');
  assert.equal(applyTo('F', 'X'), 'F(X)');
  assert.equal(applyTo('\\left. x \\right. .', 'X'), '\\left. x \\right. {X}');
});
test('generic functors apply in particular categories', () => {
  assert.ok(applies(F('hom-out'), C('grp')) && applies(F('ab-hom-out'), C('r-mod')) && !applies(F('ab-hom-out'), C('grp')) && !applies(F('dual-space'), C('set')));
  assert.equal(target(F('identity'), C('grp')), 'grp');
  assert.equal(display(F('hom-out'), C('grp'), C('any')), '\\operatorname{Hom}_{\\mathbf{Grp}}(A, {\\cdot})');
  for (const c of cats) assert.ok(fs.some((f) => applies(f, c)), c.slug);
});
test('a covariant image keeps directions and only the marks the functor preserves', () => {
  const q = [0, 3, [0, 0, 'X'], [1, 0, 'Y'], [2, 0, 'Z'], [0, 1, 'f', 0, mono], [1, 2, 'g', 0, epi]];
  assert.deepEqual(image(q, F('hom-out'), C('set'), C('any')).slice(5), [
    [0, 1, '\\operatorname{Hom}_{\\mathbf{Set}}(A, {f})', 0, mono], [1, 2, '\\operatorname{Hom}_{\\mathbf{Set}}(A, {g})', 0]]);
});
test('a contravariant image reverses arrows, sides and curves, and turns epis into monos', () => {
  const q = [0, 2, [0, 0, 'X'], [1, 0, 'Y'], [0, 1, 'f', 0, { ...epi, curve: 2 }]];
  const [, , x, , e] = image(q, F('dual-space'), C('vect'));
  assert.equal(x[2], '{X}^{*}');
  assert.deepEqual(e, [1, 0, '{f}^{*}', 2, { curve: -2, style: { tail: { name: 'mono' } } }]);
});
test('corners, zero objects, 2-cells and uniqueness marks', () => {
  const corner = { style: { name: 'corner' } };
  const pull = [0, 4, [0, 0, 'P'], [1, 0, 'B'], [0, 1, 'A'], [1, 1, 'C'], [0, 1], [0, 2], [1, 3], [2, 3], [0, 3, '', 0, corner]];
  assert.equal(image(pull, F('hom-out'), C('any')).length, 11);
  assert.equal(image(pull, F('abelianization'), C('grp')).length, 10);
  assert.equal(image([0, 1, [0, 0, '0']], F('ab-hom-out'), C('ab'))[2][2], '0');
  const two = [0, 2, [0, 0, 'C'], [1, 0, 'D'], [0, 1, 'F'], [0, 1, 'G'], [2, 3, 'a']];
  assert.equal(image(two, F('hom-out'), C('any')).length, 6);
  assert.deepEqual(image([0, 2, [0, 0, 'T'], [1, 0, 'P'], [0, 1, '\\exists!', 1, { style: { body: { name: 'dashed' } } }]], F('hom-out'), C('any'))[4], [0, 1, '', 1, { style: { body: { name: 'dashed' } } }]);
});
test('every functor gives a valid diagram on every stored diagram it applies to', () => {
  let n = 0;
  for (const shape of load('cd_db')) for (const { file, categories } of shape.files) {
    const q = JSON.parse(readFileSync(new URL(`../cd_db/${shape.key}/${file}`, import.meta.url)));
    for (const s of categories) for (const f of fs.filter((f) => applies(f, C(s)))) { validate(image(q, f, C(s), C(f.domain))); assert.ok(C(target(f, C(s)))); n++; }
  }
  assert.ok(n > 100);
});
test('the graph of all categories is a valid diagram with nothing on top of anything', () => {
  const { q, functors } = functorGraph(cats, fs);
  validate(q);
  assert.equal(functors.length, fs.length);
  assert.equal(new Set(q.slice(2, 2 + q[1]).map(([x, y]) => `${x},${y}`)).size, cats.length);
});
test('rules bracket to the right', () => {
  assert.equal(bracketed(2), 'J_1 \\implies J_2');
  assert.equal(bracketed(4), 'J_1 \\implies (J_2 \\implies (J_3 \\implies J_4))');
});
test('cycles are found, marked in red for display, and gone once broken', () => {
  const tri = [0, 4, [0, 0, 'A'], [1, 0, 'B'], [1, 1, 'C'], [2, 0, 'D'], [0, 1, 'f'], [1, 2, 'g'], [2, 0, 'h'], [1, 3, 'k'], [0, 1, 'e', 2]];
  assert.deepEqual([...onCycle(tri)].sort(), [0, 1, 2, 4, 5, 6, 8]);
  const m = withRed(tri, true);
  validate(m);
  assert.deepEqual(m[7], [1, 2, 'g', 0, { colour: RED }, RED]);
  assert.equal(m[9], tri[9]);
  assert.equal(withRed(tri, false), tri);
  assert.ok(!hasCycle(tri.filter((_, i) => i !== 8)));
  assert.ok(hasCycle([0, 1, [0, 0, 'A'], [0, 0, 'l']]));
  assert.ok(!hasCycle([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f'], [0, 1, 'g']]));
  assert.ok(!hasCycle([0, 2, [0, 0, 'P'], [1, 1, 'C'], [0, 1, 'f'], [1, 0, '', 0, { style: { name: 'corner' } }]]));
  assert.throws(() => validateRule({ title: 'x', steps: [{ diagram: tri, commutes: true, category: 'any' }] }), /cycle/);
});
test('the fixed object is renamed when the diagram already uses its letter', () => {
  const q = [0, 2, [0, 0, 'A'], [1, 0, 'B_1'], [0, 1, 'f']];
  assert.equal(image(q, F('hom-out'), C('any'))[2][2], '\\operatorname{Hom}_{\\mathcal{C}}(T, {A})');
  assert.equal(image([0, 1, [0, 0, 'A_1']], F('hom-out'), C('any'))[2][2], '\\operatorname{Hom}_{\\mathcal{C}}(A, {A_1})');
  assert.equal(image([0, 1, [0, 0, 'M']], F('tensor-modules'), C('r-mod'))[2][2], 'T \\otimes_R {M}');
  assert.equal(image([0, 1, [0, 0, 'F']], F('free-group'), C('set'))[2][2], 'F({F})');
});
test('a rule proof is optional and is given as exercises', () => {
  const r = { title: 'T', steps: [{ diagram: [0, 1, [0, 0, 'A']], commutes: true, category: 'any' }] };
  assert.equal(validateRule(r).proof, undefined);
  assert.equal(validateRule({ ...r, proof: '::: exercise\r\nDo it.\r\n:::\n' }).proof, '::: exercise\nDo it.\n:::');
  assert.throws(() => validateRule({ ...r, proof: 'It is obvious.' }), /exercise/);
  assert.throws(() => validateRule({ ...r, proof: '::: exercise\nAssume the first diagram. What do you have to work with?\n:::\n\n::: exercise\nDeduce the last diagram.\n:::\n' }), /stub/);
});
test('"is abelian" opens a category to abelian rules', async () => {
  const { validateCategory, isAbelian, phrase, kindOf } = await import('../assets/js/categories.js');
  const { matches } = await import('../assets/js/chase.js');
  const { applies } = await import('../assets/js/functors.js');
  const cat = (structure, abelian) => validateCategory({ name: 'X', size: '', structure, description: 'x', abelian });
  assert.deepEqual([cat('category', true).structure, cat('category', true).abelian], ['abelian category', undefined]);
  const m = cat('closed monoidal category', true);
  assert.ok(isAbelian(m) && applies({ domain: 'abelian' }, m) && applies({ domain: 'additive' }, m));
  assert.equal(phrase(m), 'in the abelian closed monoidal category'); assert.equal(kindOf(m), 'Abelian closed monoidal category');
  assert.deepEqual(validateCategory(m), m);
  assert.throws(() => cat('topos', true)); assert.ok(!isAbelian(cat('category', false)));
  const s = (category) => ({ diagram: [0, 1, [0, 0, 'A']], commutes: true, category }), rule = { steps: [s('abelian'), s('abelian')] };
  assert.equal(matches(rule, [s('m')], 0, () => m).length, 1);
  assert.equal(matches(rule, [s('m')], 0, () => cat('category', false)).length, 0);
});
test('the graph of categories is a diagram in BigCat_0, which is not one of its points', async () => {
  const { GRAPH_CATEGORY, inGraph } = await import('../assets/js/categories.js'), its = cats.find((c) => c.slug === GRAPH_CATEGORY);
  assert.equal(its.name, '\\textbf{BigCat}_0'); assert.ok(!inGraph(its));
  assert.ok(cats.filter((c) => !c.slug.startsWith('bigcat')).every(inGraph));
  assert.ok(!applies(F('hom-out'), its)); assert.ok(applies(F('hom-out'), C('set')));
});
test('products of categories know their factors, and projections land in them', async () => {
  const { productCategory, validateCategory } = await import('../assets/js/categories.js');
  const p = productCategory('binary', [C('set'), C('ab')]), v = { slug: 'x', ...validateCategory(p) };
  assert.equal(v.name, '\\mathbf{Set} \\times \\mathbf{Ab}'); assert.equal(v.structure, 'category'); assert.equal(v.products, 'all');
  assert.equal(productCategory('binary', [C('ab'), C('r-mod')]).structure, 'abelian category');
  assert.equal(productCategory('binary', [C('ab'), C('additive')]).structure, 'additive category');
  assert.equal(productCategory('finite', [C('vect')]).name, '(\\mathbf{Vect}_k)^{n}');
  assert.equal(productCategory('family', [C('c-i')]).name, C('product-of-a-family-of-categories').name);
  const one = F('projection-onto-the-first-factor'), two = F('projection-onto-the-second-factor');
  assert.ok(applies(one, v) && !applies(one, C('set')) && !applies(one, { ...v, product: { kind: 'finite', of: ['set'] } }));
  assert.deepEqual([target(one, v), target(two, v)], ['set', 'ab']);
  assert.deepEqual(image([0, 2, [0, 0, '(A, (B, C))'], [1, 0, 'X'], [0, 1, '(f, g)']], two, v).slice(2).map((c) => c[2]), ['(B, C)', '\\mathrm{pr}_2({X})', 'g']);
  assert.throws(() => validateCategory({ ...p, product: { kind: 'binary', of: ['set'] } }));
});
test('rules about products need a category that has them', () => {
  const fits = (r, c) => applies({ domain: r }, C(c));
  for (const c of ['set', 'ab', 'abelian', 'additive', 'with-products']) assert.ok(fits('with-finite-products', c), c);
  for (const c of ['simplex', 'any']) assert.ok(!fits('with-finite-products', c), c);
  assert.ok(fits('with-products', 'set') && !fits('with-products', 'abelian') && fits('any', 'bigcat-0'));
});
test('a variable without a type is an integer', async () => {
  const { typesOf, parseWhere, validateWhere, whereText, UNTYPED } = await import('../assets/js/types.js'), { variables } = await import('../assets/js/chase.js');
  const line = 'n : \\mathbb{N}; k : \\{1, \\dots, n\\}; m', w = validateWhere(parseWhere(line));
  assert.equal(whereText(w), line);
  assert.deepEqual(typesOf(['H_{n+j}(X^k)'], w).map((x) => [x.name, x.type]), [['n', '\\mathbb{N}'], ['k', '\\{1, \\dots, n\\}'], ['m', UNTYPED], ['j', UNTYPED]]);
  assert.throws(() => validateWhere(parseWhere('two words : x'))); assert.throws(() => validateWhere(parseWhere('n; n')));
  assert.deepEqual(typesOf([F('homology').notation], F('homology').where), [{ name: 'n', type: UNTYPED }]);
  // No rule mentions an index whose type is left open.
  for (const r of load('rule_db')) assert.deepEqual(typesOf(r.steps.flatMap((s) => s.diagram.slice(2).map((c) => (typeof c[2] === 'string' ? c[2] : ''))), r.where, variables(r.steps)).filter((x) => x.type === UNTYPED), [], r.slug);
  for (const x of [...cats, ...fs]) for (const t of typesOf([x.name && !x.notation ? x.name : x.notation], x.where)) if (t.type === UNTYPED) assert.equal(t.name, 'n', x.slug);
});
test('adjunctions: functors that go back and forth, and rules read with them', async () => {
  const { instances, mismatch, rewrite } = await import('../assets/js/adjunctions.js'), { check, consequences, matches } = await import('../assets/js/chase.js');
  const adjs = load('adj_db'), rules = load('rule_db'), at = (s) => C(s);
  for (const a of adjs) assert.equal(mismatch(F(a.left), F(a.right)), null, a.slug);
  assert.ok(mismatch(F('free-group'), F('points')) && mismatch(F('dual-space'), F('dual-space')));
  assert.equal(rewrite('G(F(f)) \\circ \\mathrm{\\eta}_{F(X)}', F('free-group'), F('elements-of-a-group')), 'U({F({f})}) \\circ \\mathrm{\\eta}_{F({X})}');
  const all = instances(rules, adjs, F), own = rules.filter((r) => r.adjunction);
  assert.equal(all.length, adjs.length * own.length);
  for (const r of all) validateRule({ title: 'x', steps: r.steps });
  // A function on X, written by hand, gives a homomorphism out of the free group on X.
  const r = all.find((x) => x.slug === 'transposing-back-across-an-adjunction@free-groups'), f = { diagram: [0, 2, [0, 0, 'S'], [1, 0, 'U(H)'], [0, 1, 'a']], commutes: true, category: 'set' };
  const [m] = matches(r, [f], 0, at), [out] = consequences(r.slug, r, m.sub, 0, 'set');
  assert.equal(out.category, 'grp'); assert.deepEqual([m.sub.get('X'), m.sub.get('Y'), m.sub.get('f')], ['S', 'H', 'a']);
  const goal = { diagram: [0, 1, [0, 0, 'Z']], commutes: true, category: 'set' }, find = (s) => [...all, ...rules].find((x) => x.slug === s);
  assert.deepEqual(check([{ ...f, by: { given: 0 } }, out], { steps: [f, goal] }, find, at).map((v) => v.is), ['given', 'rule']);
  // The rule about F and G as such proves nothing about sets and groups.
  const bare = { ...out, by: { ...out.by, rule: 'transposing-back-across-an-adjunction' } };
  assert.equal(check([{ ...f, by: { given: 0 } }, bare], { steps: [f, goal] }, find, at)[1].is, 'hand');
});
