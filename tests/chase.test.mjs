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

/* gluing, functors, swapping */
import { seam, glue, sidePath, pathTex } from '../assets/js/glue.js';
import { canSwap, swapped, functorImage } from '../assets/js/chase.js';
const functorOf = (s) => file('fct_db', s);
const square = (a, b, c, d, t, l, r, u) => S([0, 4, [0, 0, a], [1, 0, b], [0, 1, c], [1, 1, d], [0, 1, t], [0, 2, l], [1, 3, r], [2, 3, u]]);
const names = (q) => q.slice(2, 2 + q[1]).map((c) => `${c[2]}@${c[0]},${c[1]}`).sort();
test('sides are read off the drawing', () => {
  const { diagram: q } = square('A', 'B', 'C', 'D', 'f', 'g', 'h', 'k'), at = (s) => pathTex(q, sidePath(q, s));
  assert.deepEqual(['right', 'left', 'top', 'bottom'].map(at), ['B \\xrightarrow{h}D', 'A \\xrightarrow{g}C', 'A \\xrightarrow{f}B', 'C \\xrightarrow{k}D']);
  const diamond = [0, 4, [1, 0, 'A'], [0, 1, 'L'], [2, 1, 'R'], [1, 2, 'Z'], [0, 1, 'a'], [0, 2, 'b'], [1, 3, 'c'], [2, 3, 'd']];
  assert.equal(pathTex(diamond, sidePath(diamond, 'right')), 'A \\xrightarrow{b}R \\xrightarrow{d}Z');
  assert.equal(pathTex(diamond, sidePath(diamond, 'left')), 'A \\xrightarrow{a}L \\xrightarrow{c}Z');
  const cospan = [0, 3, [0, 0, 'A'], [0, 1, 'B'], [0, 2, 'C'], [0, 1, 'f'], [2, 1, 'g']];
  assert.equal(sidePath(cospan, 'right'), null);
  const pair = [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'u', 0, { offset: -1 }], [0, 1, 'v', 2, { offset: 1 }]];
  assert.equal(pathTex(pair, sidePath(pair, 'top')), 'A \\xrightarrow{u}B');
  assert.equal(pathTex(pair, sidePath(pair, 'bottom')), 'A \\xrightarrow{v}B');
});
test('glues along equal sides only', () => {
  const L = square('A', 'B', 'C', 'D', 'f', 'a', 'b', 'g'), R = square('B', 'X', 'D', 'Y', 'h', 'b', 'c', 'k');
  const g = glue(L, R, 'right');
  assert.deepEqual(names(g.diagram), ['A@0,0', 'B@1,0', 'C@0,1', 'D@1,1', 'X@2,0', 'Y@2,1']);
  assert.equal(g.diagram.length, 2 + 6 + 7);
  assert.equal(g.commutes, true);
  assert.equal(glue(L, { ...R, commutes: false }, 'right').commutes, false);
  assert.equal(glue(R, L, 'right'), null);
  assert.equal(glue(L, R, 'bottom'), null);
  assert.equal(glue(L, { ...R, category: 'ab' }, 'right'), null);
  assert.equal(glue(L, square('B', 'X', 'D', 'Y', 'h', 'z', 'c', 'k'), 'right'), null);
  assert.equal(glue(L, square('B', 'X', 'D', 'Y', 'h', '', 'c', 'k'), 'right'), null);
  const below = square('C', 'D', 'P', 'Q', 'g', 'm', 'n', 'o');
  assert.deepEqual(names(glue(L, below, 'bottom').diagram), ['A@0,0', 'B@1,0', 'C@0,1', 'D@1,1', 'P@0,2', 'Q@1,2']);
});
test('glues a longer path drawn at another scale, keeping what each drawing says', () => {
  const L = S([0, 4, [0, 0, 'T'], [1, 0, 'A'], [1, 1, 'B'], [1, 2, 'C'], [0, 1, 't'], [1, 2, 'f', 0, mono], [2, 3, 'g', 0, { style: { body: { name: 'dashed' } } }]]);
  const R = S([0, 4, [0, 0, 'A'], [0, 1, 'B'], [0, 3, 'C'], [2, 2, 'Z'], [0, 1, 'f'], [1, 2, 'g'], [1, 3, 'z']]);
  const { diagram: q } = glue(L, R, 'right');
  assert.ok(q.slice(2, 2 + q[1]).every((c) => Number.isInteger(c[0]) && Number.isInteger(c[1]) && c[0] >= 0 && c[1] >= 0));
  assert.equal(new Set(q.slice(2, 2 + q[1]).map((c) => `${c[0]},${c[1]}`)).size, 5);
  const by = (l) => q.slice(2 + q[1]).find((c) => c[2] === l);
  assert.deepEqual(by('f')[4].style, mono.style); assert.equal(by('g')[4], undefined);
  assert.deepEqual([q[2 + by('z')[0]][2], q[2 + by('z')[1]][2]], ['B', 'Z']);
});
test('functor steps are checked, and keep "commutes" as it was', () => {
  const f = functorOf('hom-into'), q = [0, 2, [0, 0, 'X'], [1, 0, 'Y'], [0, 1, 'f']];
  for (const commutes of [true, false]) {
    const D = S(q, commutes), made = functorImage(D, f, cats), steps = [{ ...D, by: {} }, { ...made, by: { functor: 'hom-into', from: 0 } }];
    assert.equal(made.commutes, commutes);
    assert.equal(check(steps, { steps: [D, D, D] }, () => null, cats, functorOf)[1].is, 'functor');
    assert.equal(check([steps[0], { ...steps[1], commutes: !commutes }], { steps: [D, D, D] }, () => null, cats, functorOf)[1].is, 'hand');
  }
  assert.equal(functorImage(S(q, true, 'top'), functorOf('underlying-abelian-group'), cats), null);
});
test('neighbours swap only when neither depends on the other', () => {
  const a = square('A', 'B', 'C', 'D', 'f', 'a', 'b', 'g'), b = square('B', 'X', 'D', 'Y', 'h', 'b', 'c', 'k'), thm = { steps: [a, b, a] };
  const ctx = [thm, () => null, cats, functorOf];
  const steps = [{ ...a, by: { given: 0 } }, { ...b, by: { given: 1 } }, { ...glue(a, b, 'right'), by: { glue: [0, 1], side: 'right' } }, { ...functorImage(b, functorOf('hom-out'), cats), by: { functor: 'hom-out', from: 1 } }];
  assert.deepEqual(check(steps, ...ctx).map((v) => v.is), ['given', 'given', 'glue', 'functor']);
  assert.deepEqual([0, 1, 2, 3].map((i) => canSwap(steps, i, ...ctx)), [true, false, true, false]);
  const s = swapped(swapped(steps, 0), 2);
  assert.deepEqual(check(s, ...ctx).map((v) => v.is), ['given', 'given', 'functor', 'glue']);
  assert.deepEqual(s[3].by.glue, [1, 0]);
  assert.deepEqual(validateChase({ rule: 'x', title: 'T', steps: s }).steps[2].by, { functor: 'hom-out', from: 0 });
  const hand = [steps[0], { ...b, by: { from: 0 } }];
  assert.equal(canSwap(hand, 0, { steps: [a, a, a] }, () => null, cats), false);
  assert.throws(() => validateChase({ rule: 'x', title: 'T', steps: [steps[2]] }));
});

/* hypotheses brought along by a rule: goals and premises */
import { settle } from '../assets/js/chase.js';
test('a hypothesis is proved in any order that is not circular, or assumed openly', () => {
  const n = (l, o) => S([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, l, 0, ...(o ? [o] : [])]]), one = (x) => S([0, 1, [0, 0, x]]);
  const P = n('p'), Q = n('q'), G = n('g'), W = S([0, 1, [0, 0, 'A']]);
  const R = { two: { steps: [P, Q, G] }, pq: { steps: [P, Q] }, gq: { steps: [G, Q] } }, thm = { steps: [P, G] }, ctx = [thm, (s) => R[s], cats];
  const id = { p: 'p', q: 'q', g: 'g', A: 'A', B: 'B' }, by = (rule, from, at, as) => ({ rule, from, at, with: id, ...(as && { as }) });
  const steps = [{ ...P, by: { given: 0 } }, { ...Q, by: by('two', 0, 1, 'goal') }, { ...G, by: by('two', 0, 2) }];
  const kinds = (x) => check(x, ...ctx).map((v) => v.is);
  assert.deepEqual(kinds(steps), ['given', 'need', 'rule']);
  // q follows from p: proving it at the end is fine, and its proof moves up.
  const good = settle([...steps, { ...Q, by: { from: 0 } }], ...ctx);
  assert.deepEqual(good.order, [0, 3, 1, 2]); assert.deepEqual(good.proved, [2]);
  assert.deepEqual(kinds(good.steps), ['given', 'hand', 'part', 'rule']);
  assert.equal(summary({ steps: good.steps }, ...ctx).finished, true);
  // q from g, where g needed q: circular, so it stays open.
  const circular = settle([...steps, { ...Q, by: by('gq', 2, 1) }], ...ctx);
  assert.equal(circular.proved.length, 0); assert.equal(kinds(circular.steps)[1], 'need');
  const viaHand = settle([...steps, { ...S([0, 2, [0, 0, 'A'], [1, 0, 'C'], [0, 1, 'z']]), by: { from: 2 } }, { ...Q, by: { from: 3 } }], ...ctx);
  assert.equal(viaHand.proved.length, 0);
  const assumed = steps.map((s, i) => (i === 1 ? { ...s, by: { ...s.by, as: 'premise' } } : s)), sum = summary({ steps: assumed }, ...ctx);
  assert.deepEqual([kinds(assumed)[1], sum.finished, sum.premises], ['premise', true, 1]);
  assert.equal(validateChase({ rule: 'x', title: 'T', steps: assumed }).steps[1].by.as, 'premise');
  // The theorem's own conclusion may not be assumed.
  const cheat = [steps[0], { ...G, by: by('c', 0, 1, 'premise') }];
  R.c = { steps: [P, G, W] };
  assert.equal(check(cheat, ...ctx)[1].is, 'need');
});
test('a derived step may lose parts but not gain any', () => {
  const a = square('A', 'B', 'C', 'D', 'f', 'a', 'b', 'g'), b = square('B', 'X', 'D', 'Y', 'h', 'b', 'c', 'k'), thm = { steps: [a, b, a] }, ctx = [thm, () => null, cats, functorOf];
  const g = glue(a, b, 'right'), lost = { ...g, diagram: g.diagram.slice(0, -1) }, by = { glue: [0, 1], side: 'right' };
  const base = [{ ...a, by: { given: 0 } }, { ...b, by: { given: 1 } }], last = (s) => check([...base, s], ...ctx).at(-1);
  assert.deepEqual([last({ ...lost, by }).is, last({ ...lost, by }).trimmed], ['glue', true]);
  const more = { ...g, diagram: [...g.diagram, [0, 5, 'new']], by };
  assert.equal(last(more).is, 'hand');
  const cutGiven = { ...a, diagram: a.diagram.slice(0, -1), by: { given: 0 } };
  assert.equal(check([cutGiven], ...ctx)[0].is, 'given');
  const own = { ...a, diagram: [...a.diagram, [0, 3, 'd']], by: { as: 'premise' } }, other = square('P', 'Q', 'R', 'S', 'p', 'q', 'r', 's');
  assert.equal(check([{ ...other, by: { as: 'premise' } }], ...ctx)[0].is, 'premise');
  assert.equal(check([own], ...ctx)[0].is, 'need'); // the goal is part of it
  assert.equal(validateChase({ rule: 'x', title: 'T', steps: [own] }).steps[0].by.as, 'premise');
});
test('every proof that ships with the site still checks', async () => {
  const { readdirSync } = await import('node:fs');
  const dir = new URL('../chase_db/', import.meta.url);
  for (const d of readdirSync(dir).filter((x) => !x.endsWith('.json'))) for (const f of readdirSync(new URL(`${d}/`, dir))) {
    const c = validateChase(JSON.parse(readFileSync(new URL(`${d}/${f}`, dir))));
    const v = check(c.steps, rule(d), (s) => rule(s), cats, functorOf);
    assert.ok(!v.some((x) => x.is === 'need' || /not give this diagram/.test(x.why ?? '')), `${d}/${f}`);
  }
});
