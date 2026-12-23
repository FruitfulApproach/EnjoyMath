import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matches, consequences, check, summary, substitute, same, within, validateChase, freshName } from '../assets/js/chase.js';
const file = (d, s) => JSON.parse(readFileSync(new URL(`../${d}/${s}.json`, import.meta.url)));
const rule = (s) => file('rule_db', s), cats = (s) => ({ slug: s, ...file('cat_db', s) });
const S = (diagram, commutes = true, category = 'any') => ({ diagram, commutes, category });
const mono = { style: { tail: { name: 'mono' } } };
const sub = (o) => new Map(Object.entries(o));

test('substitution brackets only where it must', () => {
  assert.equal(substitute('g \\circ f', sub({ f: 'k \\circ h', g: 'f' })), 'f \\circ k \\circ h');
  assert.equal(substitute("g'\\circ f'", sub({ g: 'x', f: 'y' })), "g'\\circ f'");
  assert.equal(substitute('1_A', sub({ A: 'X' })), '1_X'.replace('X', '{X}'));
  assert.equal(substitute('\\alpha\\circ\\beta', sub({ '\\beta': 'f' })), '\\alpha\\circ f');
  assert.equal(substitute('g f', sub({ g: 'a \\circ b' })), '(a \\circ b) f');
  assert.equal(substitute('F(f)', sub({ f: 'a \\circ b' })), 'F(a \\circ b)');
  assert.equal(substitute('f \\circ u', sub({ f: 'a + b' })), '(a + b) \\circ u');
  assert.equal(freshName('T', new Set(['T', "T'"])), "T''");
});
test('a rule applies to a whole diagram, in our variables', () => {
  const r = rule('compose-two-arrows'), D = S([0, 3, [0, 0, 'P'], [1, 0, 'Q'], [2, 0, 'R'], [0, 1, 'a'], [1, 2, 'c \\circ b']]);
  const found = matches(r, [D], 0, cats);
  assert.equal(found.length, 1);
  assert.equal(found[0].whole, true);
  const [out] = consequences('compose-two-arrows', r, found[0].sub, 0, 'any');
  assert.deepEqual(out.diagram.slice(2).map((c) => c[2]), ['P', 'R', 'Q', 'a', 'c \\circ b', 'c \\circ b\\circ a']);
});
test('a rule applies to parts, respects monos, commutativity and categories', () => {
  const r = rule('monomorphisms-compose'), chain = (a, b, c) => [0, 4, [0, 0, 'A'], [1, 0, 'B'], [2, 0, 'C'], [3, 0, 'D'], [0, 1, 'f', 0, a], [1, 2, 'g', 0, b], [2, 3, 'h', 0, c]];
  assert.equal(matches(r, [S(chain(mono, mono, mono))], 0, cats).length, 2);
  assert.equal(matches(r, [S(chain(mono, mono, {}))], 0, cats).length, 1);
  assert.equal(matches(r, [S(chain(mono, {}, mono))], 0, cats).length, 0);
  assert.equal(matches(r, [S(chain(mono, mono, mono), false)], 0, cats).length, 0);
  assert.equal(matches(r, [S(chain(mono, mono, mono), true, 'ab')], 0, cats)[0].whole, false);
  const only = { ...r, steps: r.steps.map((s) => ({ ...s, category: 'ab' })) };
  assert.equal(matches(only, [S(chain(mono, mono, mono))], 0, cats).length, 0);
});
test('repeated and composite labels must agree', () => {
  const r = rule('cancelling-a-monomorphism'), sq = { steps: [r.steps[1], r.steps[2]] };
  const D = (a, b) => S([0, 4, [0, 0, 'X'], [1, 0, 'M'], [0, 1, 'M'], [1, 1, 'N'], [0, 1, 'p'], [0, 2, 'q'], [1, 3, a], [2, 3, b]]);
  assert.ok(matches(sq, [D('m', 'm')], 0, cats).length);
  assert.equal(matches(sq, [D('m', 'n')], 0, cats).length, 0);
  const comp = { steps: [S([0, 2, [0, 0, 'A'], [1, 0, 'C'], [0, 1, 'g \\circ f']]), S([0, 1, [0, 0, 'A']])] };
  const t = S([0, 2, [0, 0, 'X'], [1, 0, 'Y'], [0, 1, 'c \\circ (b \\circ a)']]);
  assert.deepEqual(matches(comp, [t], 0, cats).map((m) => [m.sub.get('g'), m.sub.get('f')]), [['c', 'b \\circ a'], ['c \\circ b', 'a']]);
});
test('further hypotheses stay open until an earlier step gives them', () => {
  const r = rule('cancelling-a-monomorphism'), rules = (s) => (s === 'c' ? r : null);
  const f = S([0, 2, [0, 0, 'X'], [1, 0, 'Y'], [0, 1, 'm', 0, mono]]);
  const sq = S([0, 4, [0, 0, 'W'], [1, 0, 'X'], [0, 1, 'X'], [1, 1, 'Y'], [0, 1, 'p'], [0, 2, 'q', 2], [1, 3, 'm'], [2, 3, 'm', 2]]);
  const goal = S([0, 2, [0, 0, 'W'], [1, 0, 'X'], [0, 1, 'p', 0, { offset: -1 }], [0, 1, 'q', 2, { offset: 1 }]]);
  const thm = { steps: [sq, f, goal] };
  const [open] = matches(r, [f], 0, cats);
  assert.deepEqual(open.choose, ['T', 'u', 'v']);
  const bad = [f, ...consequences('c', r, open.sub, 0, 'any')];
  assert.deepEqual(check(bad, { steps: [f, goal] }, rules, cats).map((v) => v.is), ['hand', 'need', 'rule']);
  const given = [{ ...sq, by: { given: 0 } }, { ...f, by: { given: 1 } }];
  const [m] = matches(r, given, 1, cats);
  assert.deepEqual(m.choose, []);
  const chase = validateChase({ rule: 'x', title: 'T', steps: [...given, ...consequences('c', r, m.sub, 1, 'any')] });
  assert.deepEqual(check(chase.steps, thm, rules, cats).map((v) => v.is), ['given', 'given', 'part', 'rule']);
  assert.equal(summary(chase, thm, rules, cats).finished, true);
  assert.throws(() => validateChase({ ...chase, rule: 'c' }), /being proved/);
  const forged = structuredClone(chase); forged.steps.splice(2, 2, { ...goal, by: { rule: 'c', from: 1, at: 2, with: { ...chase.steps[3].by.with, u: 'z' } } });
  assert.equal(check(forged.steps, thm, rules, cats)[2].is, 'hand');
  assert.equal(check([{ ...goal, by: { given: 2 } }], thm, rules, cats)[0].is, 'hand'); // the conclusion is not a given
});
test('a new name must be new', () => {
  const r = { steps: [S([0, 1, [0, 0, 'A']]), S([0, 2, [0, 0, 'A'], [1, 0, 'I'], [0, 1, 'i', 0, mono]])] };
  const D = S([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'i']]), at = (w) => check([D, { ...S([0, 2, [0, 0, 'A'], [1, 0, w.I], [0, 1, w.i, 0, mono]]), by: { rule: 'r', from: 0, at: 1, with: w } }], { steps: [D, D] }, () => r, cats)[1].is;
  assert.equal(at({ A: 'A', I: 'I', i: "i'" }), 'rule');
  assert.equal(at({ A: 'A', I: 'I', i: 'i' }), 'hand');
});
test('parts and sameness ignore layout but not names', () => {
  const a = S([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f']]), b = S([0, 3, [5, 5, 'C'], [2, 2, 'B'], [0, 3, 'A'], [2, 1, 'f'], [1, 0, 'g']]);
  assert.ok(within(a, b)); assert.ok(!within(b, a)); assert.ok(!same(a, b));
  assert.ok(same(a, S([0, 2, [3, 1, 'B'], [0, 0, 'A'], [1, 0, 'f']])));
  assert.ok(!same(a, S([0, 2, [3, 1, 'B'], [0, 0, 'A'], [1, 0, 'g']])));
});
test('large symmetric diagrams stop in reasonable time', () => {
  const n = 14, q = [0, n, ...Array.from({ length: n }, (_, i) => [i, 0])];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) q.push([i, j]);
  const p = [0, 9, ...Array.from({ length: 9 }, (_, i) => [i, 0]), ...Array.from({ length: 8 }, (_, i) => [i + 1, 0])], t = Date.now();
  matches({ steps: [S(p, false), S(p, false)] }, [S(q)], 0, cats); within(S(p, false), S(q));
  assert.ok(Date.now() - t < 5000);
});
