import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { concrete, letterFor, lifted, mapped, take, valueOf } from '../assets/js/elements.js';
import { normal, splitElements } from '../assets/js/labels.js';
import { check, matches, summary, within } from '../assets/js/chase.js';
import { image } from '../assets/js/functors.js';
const load = (d) => JSON.parse(readFileSync(new URL(`../${d}/index.json`, import.meta.url)));
const cats = load('cat_db'), at = (s) => cats.find((c) => c.slug === s), rules = load('rule_db'), rule = (s) => rules.find((r) => r.slug === s), fs = load('fct_db');
const S = (diagram, by, category = 'set') => ({ diagram, commutes: true, category, ...(by && { by }) });
const arrow = (a, b, f = 'f') => [0, 2, [0, 0, a], [1, 0, b], [0, 1, f]];

test('elements in front of an object', () => {
  assert.deepEqual(splitElements('f(x, y), z \\in X'), { elements: ['f(x, y)', 'z'], object: 'X' });
  for (const l of ['X', '\\prod_{i \\in I} A_i', '\\{x \\in X\\}', '\\int']) assert.deepEqual(splitElements(l), { elements: [], object: l });
  assert.equal(normal('x, y \\in X'), normal('X'));
});
test('taking elements: a, then b, passing over letters in use', () => {
  const q = arrow('A', 'B', 'c'); let l = take(q, 0); assert.equal(l, 'a \\in A');
  q[2] = [0, 0, l]; l = take(q, 0); assert.equal(l, 'a, b \\in A'); q[2] = [0, 0, l]; assert.equal(take(q, 0), 'a, b, d \\in A');
  assert.equal(take(arrow('X', 'Y'), 0), 'x \\in X');
  assert.deepEqual(['Z', '\\Gamma', 'U(G)', 'G/N', '\\ker f', '\\mathbb{Z}'].map((o) => letterFor(o, new Set())), ['z', '\\gamma', 'g', 'g', 'f', 'z']);
  assert.equal(letterFor('Z', new Set(['z'])), "z'");
});
test('mapping elements along an arrow', () => {
  assert.equal(mapped(arrow('x, y, z \\in X', 'Y'), 2), 'f(x), f(y), f(z) \\in Y');
  assert.equal(mapped(arrow('x, y \\in X', 'f(x), w \\in Y'), 2), 'f(x), w, f(y) \\in Y');
  assert.equal(mapped(arrow('x \\in X', 'f(x) \\in Y'), 2), null); assert.equal(mapped(arrow('X', 'Y'), 2), null);
  assert.deepEqual([valueOf('g \\circ f', 'x'), valueOf('1_X', 'x'), valueOf('0', 'x'), valueOf("f'", 'g(x)'), valueOf('f + g', 'x')], ['(g \\circ f)(x)', 'x', '0', "f'(g(x))", '(f + g)(x)']);
});
test('concrete categories are found through forgetful functors', () => {
  assert.deepEqual([...concrete(fs).keys()].sort(), ['ab', 'cring', 'grp', 'pos', 'r-mod', 'ring', 'set', 'top', 'vect']);
  assert.ok(at('grp').concrete && !at('any').concrete && !at('cat').concrete);
  const U = fs.find((f) => f.slug === 'elements-of-a-group'), F = fs.find((f) => f.slug === 'abelianization');
  assert.equal(image(arrow('g \\in G', 'H'), U, at('grp'))[2][2], 'g \\in U({G})'); assert.equal(image(arrow('g \\in G', 'H'), F, at('grp'))[2][2], '{G}^{\\mathrm{ab}}');
});
test('rules see the object, and the checker looks after the elements', () => {
  const two = [0, 3, [0, 0, 'x \\in X'], [1, 0, 'Y'], [2, 0, 'Z'], [0, 1, 'f'], [1, 2, 'g']], bare = [0, 3, [0, 0, 'X'], [1, 0, 'Y'], [2, 0, 'Z'], [0, 1, 'f'], [1, 2, 'g']];
  assert.ok(matches(rule('compose-two-arrows'), [S(two)], 0, at).length); assert.ok(within(S(bare), S(two)));
  const goal = S([0, 2, [0, 0, 'X'], [1, 0, 'Z'], [0, 1, 'g \\circ f']]), thm = { steps: [S(bare), goal] }, run = (steps, t = thm, c = at) => check(steps, t, rule, c);
  const [g, m] = run([S(two, { given: 0 }), S(arrow('x \\in X', 'f(x) \\in Y'), { from: 0 })]);
  assert.deepEqual([g.is, g.takes, m.is, m.takes], ['given', ['x \\in X'], 'part', undefined]); assert.deepEqual(m.uses, [0]);
  // A value that comes from nowhere, or an element of something else, is not accepted.
  assert.equal(run([S(two, { given: 0 }), S(arrow('X', 'h(x) \\in Y'), { from: 0 })])[1].is, 'hand');
  assert.equal(run([S(two, { given: 0 }), S(arrow('X', 'x \\in Y'), { from: 0 })])[1].is, 'hand');
  // Elements need a concrete category.
  assert.equal(run([S(two, { given: 0 }, 'any')], { steps: [S(bare, null, 'any'), S(goal.diagram, null, 'any')] })[0].is, 'hand');
  // That X has an element can not be proved by assuming one. Its value can, from one that is given.
  const claim = S(arrow('X', 'y \\in Y')), t2 = { steps: [S(arrow('X', 'Y')), claim] };
  assert.equal(run([S(arrow('X', 'Y'), { given: 0 }), S(claim.diagram, { from: 0 })], t2)[1].is, 'hand');
  const t3 = { steps: [S(arrow('x \\in X', 'Y')), S(arrow('X', 'f(x) \\in Y'))] }, c3 = [S(t3.steps[0].diagram, { given: 0 }), S(t3.steps[1].diagram, { from: 0 })];
  assert.equal(run(c3, t3)[1].is, 'part');
  // Leaving the element out does not reach the goal.
  assert.ok(summary({ steps: c3 }, t3, rule, at).finished); assert.ok(!summary({ steps: [c3[0], S(arrow('X', 'Y'), { from: 0 })] }, t3, rule, at).finished);
});
test('an element chase in modules is followed step by step', async () => {
  const { placed } = await import('../assets/js/chase.js'), four = rule('four-lemma-for-monomorphisms'), T = placed(four, 'r-mod', at), base = T.steps[0];
  const on = (o) => ({ ...base, diagram: base.diagram.map((c, i) => (i > 1 && i < 2 + base.diagram[1] && o[c[2]] ? [c[0], c[1], `${o[c[2]]} \\in ${c[2]}`] : c)) });
  const steps = [on({}), on({ C: 'z', "C'": 'c(z) = 0' }), on({ "D'": "d(h(z)) = h'(c(z)) = 0" }), on({ D: 'h(z) = 0' }), on({ B: 'y', C: 'g(y) = z' }), on({ "A'": "x'", "B'": "f'(x') = b(y)" }), on({ A: 'x', "A'": "a(x) = x'" }), on({ B: 'f(x) = y' }), on({ C: 'z = g(f(x)) = 0' }), T.steps.at(-1)].map((s, i) => ({ ...s, by: i ? { from: i - 1 } : { given: 0 } }));
  const v = check(steps, T, rule, at); assert.ok(v.every((x) => x.is !== 'hand'), JSON.stringify(v)); assert.deepEqual(v.at(-1).told, [{ kind: 'mono', letter: 'z' }]);
  assert.ok(summary({ in: 'r-mod', steps }, four, rule, at).finished); assert.ok(!summary({ steps }, four, rule, at).finished);
  // Nothing may be skipped, and nothing false is let through.
  for (const o of [{ C: 'z = 0' }, { C: '2z = 0' }, { A: 'x', C: 'g(f(x)) = z' }, { "A'": 'c(z)' }, { A: 'f' }, { B: 'y', "B'": 'b(y) = w' }, { D: 'h(z) = 1' }]) assert.equal(check([steps[0], steps[1], { ...on(o), by: { from: 1 } }], T, rule, at)[2].is, 'hand', JSON.stringify(o));
  assert.equal(check([steps[0], steps[1], { ...T.steps.at(-1), by: { from: 1 } }], T, rule, at)[2].is, 'hand');
  // An element with more known about it than the claim allows proves nothing.
  const extra = [steps[0], { ...on({ C: 'z', D: 'h(z) = 0', "C'": 'c(z) = 0' }), by: { from: 0 } }, { ...on({ B: 'y', C: 'g(y) = z' }), by: { from: 1 } }, steps[5], steps[6], steps[7], steps[8], steps[9]].map((s, i) => ({ ...s, by: i ? { from: i - 1 } : { given: 0 } }));
  assert.equal(check(extra, T, rule, at).at(-1).is, 'hand');
});
test('the element chases on the site are finished, and leave nothing to the reader', () => {
  const list = load('chase_db').filter((c) => c.in), defines = ['universal-property-of-the-kernel']; assert.ok(list.length >= 50);
  // Only one of them has to define an arrow by what it does to elements, and why that is a homomorphism is for the reader.
  for (const c of list) assert.ok(c.finished && c.hand === (defines.includes(c.rule) ? 1 : 0) && !c.premises && c.in === 'r-mod', c.rule);
});
test('mapping and lifting equations', () => {
  assert.equal(mapped(arrow('z = g(y), h(z) = 0 \\in X', 'Y'), 2), 'f(z) = f(g(y)), f(h(z)) = 0 \\in Y');
  assert.deepEqual(lifted(arrow('X', 'y \\in Y'), 2), { 0: 'x \\in X', 1: 'y = f(x) \\in Y' });
  assert.equal(lifted(arrow('x \\in X', 'y = f(x) \\in Y'), 2), null); assert.equal(lifted(arrow('X', 'Y'), 2), null);
});
