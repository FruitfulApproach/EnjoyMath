import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { derive } from '../assets/js/derive.js';
import { check, summary, matches } from '../assets/js/chase.js';
import { validateExact, exactPhrase, carryExact, places } from '../assets/js/exact.js';
import { validateCitation } from '../assets/js/cite.js';
const file = (d, s) => JSON.parse(readFileSync(new URL(`../${d}/${s}.json`, import.meta.url)));
const m = { style: { tail: { name: 'mono' } } }, e = { style: { head: { name: 'epi' } } };
const S = (names, arrows, exact, category = 'abelian') => ({ diagram: [0, names.length, ...names.map((x, i) => [i, i % 2, x]), ...arrows.map(([s, t, l, o]) => [names.indexOf(s), names.indexOf(t), l, 0, ...(o ? [o] : [])])], commutes: true, category, ...(exact && { exact }) });
const yes = (s, from, z = true) => assert.ok(derive(s, from, z)), no = (s, from, z = true) => assert.equal(derive(s, from, z), null);

test('follows arrows round commuting diagrams, and only those', () => {
  const a = S(['A', 'B', 'C', 'D'], [['A', 'B', 'f'], ['B', 'D', 'g'], ['A', 'C', 'h'], ['C', 'D', 'k']]), b = S(['D', 'E', 'C'], [['D', 'E', 'u'], ['C', 'E', 'v'], ['C', 'D', 'k']]);
  const big = S(['A', 'B', 'D', 'E', 'C'], [['A', 'B', 'f'], ['B', 'D', 'g'], ['D', 'E', 'u'], ['A', 'C', 'h'], ['C', 'E', 'v']]);
  yes(big, [a, b]); no(big, [a]); no(big, [{ ...a, commutes: false }, b]);
  no(S(['A', 'B'], [['A', 'B', 'f'], ['A', 'B', 'x']]), [a]);
  yes(S(['A', 'D'], [['A', 'D', 'g \\circ f'], ['A', 'D', 'k \\circ h']]), [a]); no(S(['A', 'D'], [['A', 'D', 'f \\circ g']]), [a]);
});
test('cancels monomorphisms on the left and epimorphisms on the right, never the other way', () => {
  const sq = (o) => S(['T', 'A', 'B'], [['T', 'A', 'u'], ['A', 'B', 'm', o]]), eq = S(['T', 'B'], [['T', 'B', 'm \\circ u'], ['T', 'B', 'm \\circ v']]), other = S(['T', 'A'], [['T', 'A', 'v']]), goal = S(['T', 'A'], [['T', 'A', 'u'], ['T', 'A', 'v']]);
  yes(goal, [sq(m), other, eq]); no(goal, [sq(e), other, eq]); no(goal, [sq(), other, eq]);
  const pre = (o) => S(['S', 'T', 'A'], [['S', 'T', 'c', o], ['T', 'A', 'u']]), eq2 = S(['S', 'A'], [['S', 'A', 'u \\circ c'], ['S', 'A', 'v \\circ c']]);
  yes(goal, [pre(e), other, eq2]); no(goal, [pre(m), other, eq2]);
});
test('zero, kernels and exactness mean what they should', () => {
  const ex = S(['A', 'B', 'C'], [['A', 'B', 'f'], ['B', 'C', 'g']], [[3, 4]]), plain = S(['A', 'B', 'C'], [['A', 'B', 'f'], ['B', 'C', 'g']]), zero = S(['A', 'B', 'C'], [['A', 'B', 'f'], ['B', 'C', 'g'], ['A', 'C', '0']]);
  yes(zero, [ex]); no(zero, [plain]); no(zero, [ex], false); no(ex, [zero]); // zero composite is not exactness
  const k = S(['\\ker a', 'A', 'B'], [['\\ker a', 'A', '\\mathrm{i}_a'], ['A', 'B', 'a'], ['\\ker a', 'B', '0']]);
  yes(k, [S(['\\ker a', 'A'], [['\\ker a', 'A', '\\mathrm{i}_a']]), S(['A', 'B'], [['A', 'B', 'a']])]);
  no(S(['\\ker a', 'A', 'B'], [['\\ker a', 'A', '\\mathrm{i}_a'], ['A', 'B', 'b'], ['\\ker a', 'B', '0']]), [k, S(['A', 'B'], [['A', 'B', 'b']])]);
  yes(S(['0', 'A', 'B'], [['0', 'A', ''], ['A', 'B', 'f', m]], [[3, 4]]), [S(['A', 'B'], [['A', 'B', 'f', m]])]);
  no(S(['0', 'A', 'B'], [['0', 'A', ''], ['A', 'B', 'f']], [[3, 4]]), [S(['A', 'B'], [['A', 'B', 'f']])]);
});
test('mono and epi pass to factors in the right direction', () => {
  const t = (o) => S(['A', 'B', 'C'], [['A', 'B', 'f'], ['B', 'C', 'g'], ['A', 'C', 'h', o]]);
  yes(S(['A', 'B'], [['A', 'B', 'f', m]]), [t(m)]); no(S(['B', 'C'], [['B', 'C', 'g', m]]), [t(m)]);
  yes(S(['B', 'C'], [['B', 'C', 'g', e]]), [t(e)]); no(S(['A', 'B'], [['A', 'B', 'f', e]]), [t(e)]);
});
test('the snake lemma needs every one of its hypotheses', () => {
  const rules = (s) => file('rule_db', s), cats = (s) => ({ slug: s, ...file('cat_db', s) }), thm = file('rule_db', 'snake-lemma');
  const chase = file('chase_db/snake-lemma', readdirSync(new URL('../chase_db/snake-lemma/', import.meta.url))[0].slice(0, -5));
  assert.deepEqual([summary(chase, thm, rules, cats).finished, summary(chase, thm, rules, cats).hand], [true, 0]);
  const weaker = (change) => { const t = structuredClone(thm), c = structuredClone(chase); change(t.steps[0]); c.steps[0] = { ...t.steps[0], by: { given: 0 } }; return check(c.steps, t, rules, cats).some((v) => v.is === 'hand' || v.is === 'need'); };
  const arrow = (s, l) => s.diagram.slice(2).find((c) => c[2] === l);
  assert.ok(weaker((s) => { arrow(s, 'g')[4] = {}; s.exact = s.exact.filter(([i]) => s.diagram[2 + i][2] !== 'g'); }), 'g epi');
  assert.ok(weaker((s) => { arrow(s, "f'")[4] = {}; s.exact = s.exact.filter(([, j]) => s.diagram[2 + j][2] !== "f'"); }), "f' mono");
  assert.ok(weaker((s) => { s.exact = s.exact.filter(([i]) => s.diagram[2 + i][2] !== 'f'); }), 'exact at B');
  assert.ok(weaker((s) => { s.exact = s.exact.filter(([i]) => s.diagram[2 + i][2] !== "f'"); }), "exact at B'");
  assert.ok(weaker((s) => { s.commutes = false; }), 'commutes');
});
test('exactness survives edits by name, and is described briefly', () => {
  const s = S(['A', 'B', 'C'], [['A', 'B', 'f'], ['B', 'C', 'g']], [[3, 4]]);
  s.diagram[3][1] = 0; assert.equal(exactPhrase(s).text, 'Exact row');
  assert.deepEqual(places(s.diagram), [[3, 4]]);
  assert.deepEqual(carryExact(s, [0, 3, [0, 0, 'C'], [1, 0, 'B'], [2, 0, 'A'], [1, 0, 'g'], [2, 1, 'f']]), [[4, 3]]);
  assert.equal(carryExact(s, [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f']]), undefined);
  for (const bad of [[[4, 3]], [[3]], 'x', [[3, 9]]]) assert.throws(() => validateExact(s.diagram, bad));
});
test('citations are plain and safe', () => {
  assert.deepEqual(validateCitation({ source: 'weibel', where: ' 1.3.2 ' }), { source: 'weibel', where: '1.3.2' });
  for (const bad of [{}, { source: '../x' }, { text: '<b>' }, { text: 'a', url: 'javascript:alert(1)' }, { text: 'a\nb' }, null]) assert.throws(() => validateCitation(bad));
});

test('rules match labels with primes and composites inside, whichever arrow comes first', () => {
  const r = file('rule_db', 'zero-kernel-means-monomorphism'), cats = () => ({ slug: 'abelian', structure: 'abelian category' });
  for (const [f, k, i] of [["f'", "\\ker f'", "\\mathrm{i}_{f'}"], ['g \\circ f', '\\ker (g \\circ f)', '\\mathrm{i}_{g \\circ f}']]) {
    const s = { diagram: [0, 3, [0, 0, k], [1, 0, 'X'], [2, 0, 'Y'], [0, 1, i], [0, 1, '0'], [1, 2, f]], commutes: true, category: 'abelian' };
    assert.equal(matches(r, [s], 0, cats, 9)[0]?.sub.get('a'), f);
  }
});
test('an object whose identity is zero has only zero arrows', () => {
  const nil = { diagram: [0, 2, [0, 0, 'X'], [1, 0, 'X'], [0, 1, '1_X'], [0, 1, '0']], commutes: true, category: 'abelian' }, f = S(['A', 'X'], [['A', 'X', 'f']]), claim = S(['A', 'X'], [['A', 'X', 'f'], ['A', 'X', '0']]);
  yes(claim, [f, nil]); no(claim, [f]);
});
