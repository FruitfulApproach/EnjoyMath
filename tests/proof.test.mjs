// The proof mode: what drawing means, and that the MM0 verifier accepts the proofs it produces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newModel, sync, derive, assumeCommutes, assumeNothingCommutes, commuting, addIdentity, applyFunctor } from '../assets/js/proof/session.js';
import { specification, mmb, mm1, t } from '../assets/js/proof/mm0.js';
import { check, verify } from '../assets/js/proof/verify.js';
import { steps, story } from '../assets/js/proof/words.js';

const wasm = readFileSync(new URL('../assets/wasm/mm0-c.wasm', import.meta.url));
const O = (key, label, x = 0, y = 0) => ({ key, level: 0, label, x, y });
const A = (key, label, source, target) => ({ key, level: 1, label, source, target });
const triangle = () => [O(1, 'X'), O(2, 'Y', 1), O(3, 'Z', 1, 1), A(4, 'f', 1, 2), A(5, 'g', 2, 3)];
const accepted = async (m) => { const d = derive(m); assert.deepEqual(d.problems, []); assert.ok(d.theorem, 'nothing to prove'); assert.ok(await verify(d.theorem, wasm), specification(d.theorem)); return d; };

test('drawing only assumes', () => {
  const m = newModel(); sync(m, triangle());
  const d = derive(m);
  assert.equal(d.theorem, null);
  assert.equal(d.hyps.length, 6);
  assert.match(story(m, d).join(' '), /Let \$X\$ be an object of \$\\mathcal\{C\}\$/);
});
test('an arrow named as a composite is constructed, and the proof verifies', async () => {
  const m = newModel(); sync(m, triangle()); sync(m, [...triangle(), A(6, 'g \\circ f', 1, 3)]);
  const d = await accepted(m);
  assert.equal(d.theorem.concl.t, 'hom');
  assert.ok(steps(d.theorem, d.latex).some((s) => s.why === 'composable morphisms have a composite'));
});
test('the image of a commuting square commutes', async () => {
  const m = newModel();
  sync(m, [O(1, 'A'), O(2, 'B', 1), O(3, 'C', 0, 1), O(4, 'D', 1, 1), A(5, 'f', 1, 2), A(6, 'g', 2, 4), A(7, 'h', 1, 3), A(8, 'k', 3, 4)]);
  assert.equal(assumeCommutes(m), 1);
  assert.equal(applyFunctor(m, { name: 'F', from: 'C', to: 'D' }).length, 8);
  const d = await accepted(m);
  assert.ok(d.goals.some((g) => g.t === 'eq'), 'the transported equation');
  assert.match(mm1(d.theorem), /fun_comp/);
  // A claim the proof does not support is refused.
  const wrong = { ...d.theorem, concl: t('cat', { v: d.theorem.vars[0] }) };
  assert.equal(await check(specification(wrong), mmb(d.theorem), wasm), false);
});
test('long paths, composites and identities under a functor', async () => {
  const m = newModel();
  const cells = [O(1, 'W'), O(2, 'X', 1), O(3, 'Y', 2), O(4, 'Z', 3), A(5, 'a', 1, 2), A(6, 'b', 2, 3), A(7, 'c', 3, 4), A(8, 'd', 1, 4)];
  sync(m, cells); assumeCommutes(m);
  sync(m, [...cells, A(9, 'b a', 1, 3), A(10, '1_X', 2, 2)]);
  applyFunctor(m, { name: 'F', from: 'C', to: 'D' });
  await accepted(m);
});
test('deleting keeps what is left commuting', async () => {
  const m = newModel();
  const cells = [O(1, 'A'), O(2, 'B', 1), O(3, 'C', 2), A(4, 'f', 1, 2), A(5, 'g', 2, 3), A(6, 'h', 1, 3), A(7, 'k', 2, 3)];
  sync(m, cells); assert.equal(assumeCommutes(m), 3);
  sync(m, cells.filter((c) => c.key !== 7));
  const d = await accepted(m);
  assert.equal(d.goals.length, 1);
  assert.match(story(m, d).at(-1), /still commutes/);
});
test('names that are words of MM0 are kept apart', async () => {
  const m = newModel(); sync(m, [O(1, 'set'), O(2, 'set', 1), A(3, '\\mathrm{comp}', 1, 2), O(4, 'C', 2), A(5, "f'", 2, 4), A(6, '', 1, 4)]);
  sync(m, [O(1, 'set'), O(2, 'set', 1), A(3, '\\mathrm{comp}', 1, 2), O(4, 'C', 2), A(5, "f'", 2, 4), A(6, "f' \\mathrm{comp}", 1, 4)]);
  await accepted(m);
});

test('the axioms on disk are the ones the proofs use', async () => {
  const { foundations } = await import('../assets/js/proof/mm0.js');
  assert.equal(readFileSync(new URL('../mm0/quiverdc.mm0', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), foundations());
});

test('“for every”: a monic is cancelled wherever two drawn arrows fit, and only there', async () => {
  const { assumeProperty } = await import('../assets/js/proof/session.js');
  const m = newModel();
  sync(m, [O(1, 'W'), O(2, 'X', 1), O(3, 'Y', 2), A(4, 'x', 1, 2), A(5, 'y', 1, 2), A(6, 'f', 2, 3)]);
  const [x, y, f] = [4, 5, 6].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  assumeProperty(m, 'mono', f);
  assert.equal(derive(m).theorem, null, 'monic alone proves nothing: f ∘ x = f ∘ y is not known');
  m.equations.push({ l: [x, f], r: [y, f] });
  const d = await accepted(m);
  assert.deepEqual(d.goals, [t('eq', { v: 'x' }, { v: 'y' })]);
  assert.ok(d.hyps.some((h) => h.t === 'mono'));
  assert.match(steps(d.theorem, d.latex).at(-1).why, /cancelled/);
  assert.ok(story(m, d).some((s) => /for every/.test(s)));
  assert.equal(assumeProperty(m, 'mono', f), null, 'asked again, it is taken away');
  assert.equal(derive(m).theorem, null);
});

test('“for every”: an epic is cancelled on the other side, and the result is carried along a functor', async () => {
  const { assumeProperty } = await import('../assets/js/proof/session.js');
  const m = newModel();
  sync(m, [O(1, 'X'), O(2, 'Y', 1), O(3, 'Z', 2), A(4, 'f', 1, 2), A(5, 'x', 2, 3), A(6, 'y', 2, 3)]);
  const [f, x, y] = [4, 5, 6].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  m.equations.push({ l: [f, y], r: [f, x] }); // the other way round: equality is symmetric
  assumeProperty(m, 'epi', f);
  applyFunctor(m, { name: 'G', from: 'C', to: 'D' });
  const d = await accepted(m);
  const said = d.goals.map((g) => JSON.stringify(g));
  assert.ok(said.includes(JSON.stringify(t('eq', { v: 'x' }, { v: 'y' }))));
  assert.ok(said.includes(JSON.stringify(t('eq', t('fmap', { v: 'G' }, { v: 'x' }), t('fmap', { v: 'G' }, { v: 'y' })))));
});

test('“for every”: an initial algebra needs F(A) → A, and its fold is the one homomorphism', async () => {
  const { assumeProperty, addFold } = await import('../assets/js/proof/session.js');
  const { validateModel } = await import('../assets/js/proof/saved.js');
  const m = newModel();
  sync(m, [O(1, 'A', 1), O(2, 'B', 1, 1), A(3, 'h', 1, 2)]);
  const h = Object.values(m.cells).find((c) => c.key === 3).id;
  assert.throws(() => assumeProperty(m, 'initial', h), /algebra/);
  const made = applyFunctor(m, { name: 'F', from: 'C', to: 'C' });
  const [FA, FB, Fh] = made.map((c) => c.id), [A0, B0] = [1, 2].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  const arrow = (label, src, tgt) => { const id = m.next++; m.cells[id] = { id, key: null, kind: 'arrow', label, src, tgt, cat: 'C' }; return id; };
  const a = arrow('a', FA, A0), b = arrow('b', FB, B0);
  assert.throws(() => addFold(m, b), /initial algebra/);
  assumeProperty(m, 'initial', a);
  const u = addFold(m, b);
  assert.equal(addFold(m, b), null);
  m.equations.push({ l: [a, h], r: [Fh, b] });
  applyFunctor(m, { name: 'F', from: 'C', to: 'C', chosen: [u.id] });
  const d = await accepted(validateModel(JSON.parse(JSON.stringify(m))));
  const fold = t('fold', { v: 'F' }, { v: 'a' }, { v: 'b' }), said = d.goals.map((g) => JSON.stringify(g));
  assert.ok(said.includes(JSON.stringify(t('eq', { v: 'h' }, fold))), 'h is the fold');
  assert.ok(said.includes(JSON.stringify(t('eq', t('comp', { v: 'C' }, fold, { v: 'a' }), t('comp', { v: 'C' }, { v: 'b' }, t('fmap', { v: 'F' }, fold))))), 'the fold is a homomorphism');
  assert.ok(d.hyps.some((x) => x.t === 'init'));
});

test('an arrow drawn with a vee tail is monic, unless it is constructed', async () => {
  const tail = [0, { style: { tail: { name: 'mono' } } }];
  const m = newModel();
  sync(m, [O(1, 'W'), O(2, 'X', 1), O(3, 'Y', 2), A(4, 'x', 1, 2), A(5, 'y', 1, 2), { ...A(6, 'f', 2, 3), options: tail }]);
  const [x, y, f] = [4, 5, 6].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  m.equations.push({ l: [x, f], r: [y, f] });
  const d = await accepted(m);
  assert.deepEqual(d.goals, [t('eq', { v: 'x' }, { v: 'y' })]);
  assert.ok(d.hyps.some((h) => h.t === 'mono'));
  // A composite drawn with the same tail is not a variable, so nothing is supposed about it.
  const n = newModel();
  sync(n, [O(1, 'W'), O(2, 'X', 1), O(3, 'Y', 2), O(4, 'Z', 3), A(5, 'x', 1, 2), A(6, 'y', 1, 2), A(7, 'f', 2, 3), A(8, 'g', 3, 4), { ...A(9, 'g \\circ f', 2, 4), options: tail }]);
  const id = (k) => Object.values(n.cells).find((c) => c.key === k).id;
  n.equations.push({ l: [id(5), id(9)], r: [id(6), id(9)] });
  assert.ok(!derive(n).hyps.some((h) => h.t === 'mono'));
});

test('an arrow drawn with two heads is epic', async () => {
  const m = newModel();
  sync(m, [O(1, 'X'), O(2, 'Y', 1), O(3, 'Z', 2), { ...A(4, 'f', 1, 2), options: [0, { style: { head: { name: 'epi' } } }] }, A(5, 'x', 2, 3), A(6, 'y', 2, 3)]);
  const [f, x, y] = [4, 5, 6].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  m.equations.push({ l: [f, x], r: [f, y] });
  const d = await accepted(m);
  assert.deepEqual(d.goals, [t('eq', { v: 'x' }, { v: 'y' })]);
  assert.ok(d.hyps.some((h) => h.t === 'epi'));
});

test('a hook-tailed arrow is an inclusion in a concrete category: cancelled on the left, and the only one', async () => {
  const hook = [0, { style: { tail: { name: 'hook', side: 'top' } } }];
  const m = newModel();
  sync(m, [O(1, 'W'), O(2, 'A', 1), O(3, 'B', 2), A(4, 'x', 1, 2), A(5, 'y', 1, 2), { ...A(6, 'i', 2, 3), options: hook }, { ...A(7, 'j', 2, 3), options: hook }]);
  const [x, y, i] = [4, 5, 6].map((k) => Object.values(m.cells).find((c) => c.key === k).id);
  m.equations.push({ l: [x, i], r: [y, i] });
  const d = await accepted(m);
  const said = d.goals.map((g) => JSON.stringify(g));
  assert.ok(said.includes(JSON.stringify(t('eq', { v: 'x' }, { v: 'y' }))));
  assert.ok(said.includes(JSON.stringify(t('eq', { v: 'i' }, { v: 'j' }))));
  assert.ok(d.hyps.some((h) => h.t === 'conc') && d.hyps.some((h) => h.t === 'incl'));
});

test('each look of an arrow has its meaning: epi only for every epimorphism, corners and adjunctions are not morphisms', async () => {
  const { meanings, STYLES } = await import('../assets/js/proof/styles.js');
  const { assumptions } = await import('../assets/js/proof/words.js');
  const look = (style, level) => ({ kind: 'arrow', options: [{ style: { name: 'arrow', ...style }, ...(level ? { level } : {}) }] });
  assert.deepEqual(meanings(look({ head: { name: 'epi' } })).map((s) => s.property), ['epi']);
  assert.deepEqual(meanings(look({ tail: { name: 'mono' } })).map((s) => s.property), ['mono']);
  assert.ok(meanings({ kind: 'arrow', options: [{ style: { name: 'corner' } }] })[0].notArrow);
  assert.ok(meanings({ kind: 'arrow', options: [{ style: { name: 'adjunction' } }] })[0].notArrow);
  assert.ok(meanings(look({}, 2))[0].notArrow, 'a 2-cell');
  assert.ok(meanings(look({ body: { name: 'dotted' } }))[0].hypExists, 'dotted is suppose there is');
  assert.ok(meanings(look({ body: { name: 'squiggly' } }))[0].plain);
  assert.equal(meanings(look({})).length, 0, 'a plain arrow means nothing more');
  assert.ok(STYLES.length >= 19);
  // In words, a morphism and its kind are said together.
  const m = newModel();
  sync(m, [O(1, 'X'), O(2, 'Y'), { key: 3, level: 1, source: 1, target: 2, label: 'f', options: [{ style: { name: 'arrow', head: { name: 'epi' } } }] }]);
  const d = derive(m);
  const said = assumptions(d.hyps, d.latex).join(' | ');
  assert.match(said, /\\twoheadrightarrow/);
  assert.match(said, /an epimorphism/);
  assert.doesNotMatch(said, /is epic/);
  // A pullback corner drawn between two arrows is left out, with a note, instead of becoming a morphism.
  const k = newModel();
  sync(k, [O(1, 'X'), O(2, 'Y'), { key: 3, level: 1, source: 1, target: 2, label: '', options: [{ style: { name: 'corner' } }] }]);
  const e = derive(k);
  assert.ok(e.problems.some((p) => /pullback/.test(p)));
  assert.ok(!e.hyps.some((h) => h.t === 'hom'));
});

test('a dashed arrow is “there is”, proved by a solid arrow beside it, and the verifier accepts it', async () => {
  const { check } = await import('../assets/js/proof/verify.js');
  const { specification, mmb } = await import('../assets/js/proof/mm0.js');
  const wasm = readFileSync(new URL('../assets/wasm/mm0-c.wasm', import.meta.url));
  const dashed = (key, label, source, target) => ({ key, level: 1, label, source, target, dashed: true, options: [{ style: { name: 'arrow', body: { name: 'dashed' } } }] });
  const m = newModel(); m.title = 'exists';
  sync(m, [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2), dashed(4, 'u', 1, 2)]);
  const d = derive(m);
  assert.deepEqual(d.theorem.bound, ['u']);
  assert.ok(d.goals.some((g) => g.t === 'ex'));
  assert.ok(!d.hyps.some((h) => h.t === 'hom' && h.a[0].v === 'u'), 'u is not assumed');
  assert.ok(await check(specification(d.theorem), mmb(d.theorem), wasm));
  // Without a solid arrow there is nothing to show it.
  const n = newModel();
  sync(n, [O(1, 'X'), O(2, 'Y', 1), dashed(4, 'u', 1, 2)]);
  const e = derive(n);
  assert.equal(e.theorem, null);
  assert.ok(e.problems.some((p) => /There is/.test(p)));
});

test('dotted is “suppose there is”, and a dashed arrow labelled ! is “there is exactly one”; the verifier accepts both', async () => {
  const { check } = await import('../assets/js/proof/verify.js');
  const { specification, mmb } = await import('../assets/js/proof/mm0.js');
  const wasm = readFileSync(new URL('../assets/wasm/mm0-c.wasm', import.meta.url));
  const styled = (body) => (key, label, source, target) => ({ key, level: 1, label, source, target, dashed: body === 'dashed', options: [{ style: { name: 'arrow', body: { name: body } } }] });
  const dashed = styled('dashed'), dotted = styled('dotted');
  // there is d; for every g; there is u
  const m = newModel(); m.title = 'efe';
  sync(m, [O(1, 'X'), O(2, 'Y', 1), O(3, 'Z', 2), dotted(4, 'd', 1, 2), A(5, 'g', 2, 3), A(6, 'g \\circ d', 1, 3), dashed(7, 'u', 1, 3)]);
  const d = derive(m);
  assert.deepEqual(d.theorem.bound.sort(), ['d', 'u']);
  assert.ok(d.hyps.some((h) => h.t === 'ex'), 'there is d is assumed');
  assert.ok(!d.goals.some((g) => JSON.stringify(g).includes('"d"')), 'nothing about d itself is concluded');
  assert.ok(await check(specification(d.theorem), mmb(d.theorem), wasm));
  // exactly one
  const n = newModel(); n.title = 'one';
  sync(n, [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2), dashed(4, '!u', 1, 2)]);
  assumeCommutes(n);
  const e = derive(n);
  assert.equal(e.theorem.bound.length, 3);
  assert.ok(e.goals.some((g) => g.t === 'an' && g.a[0].t === 'ex' && g.a[1].t === 'al'));
  assert.ok(await check(specification(e.theorem), mmb(e.theorem), wasm));
});

test('something deleted is not an assumption any more', () => {
  const m = newModel();
  sync(m, [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2)]);
  sync(m, [O(4, 'Z', 2)]);
  const d = derive(m);
  assert.equal(d.theorem, null);
  const said = JSON.stringify(d.hyps);
  assert.ok(said.includes('"Z"'));
  assert.ok(!said.includes('"X"') && !said.includes('"f"'), said);
});

test('a functor that reverses arrows, written the way it is told to', async () => {
  const { fill } = await import('../assets/js/proof/words.js');
  const { validateModel } = await import('../assets/js/proof/saved.js');
  assert.equal(fill('F(.)', 'X'), 'F(X)'); assert.equal(fill('F.', 'X'), 'FX');
  assert.equal(fill('F.', 'g \\circ f'), 'F(g \\circ f)'); assert.equal(fill('F(.)', 'g \\circ f'), 'F(g \\circ f)');
  assert.equal(fill('\\circ.', 'f'), '\\circ f'); assert.equal(fill('.X', '\\pi'), '\\pi X'); assert.equal(fill('. \\times .', 'X'), 'X \\times X');
  const m = newModel();
  // Three and four arrows long, so that brackets have to be moved.
  const cells = [O(1, 'V'), O(2, 'W', 1), O(3, 'X', 2), O(4, 'Y', 3), O(5, 'Z', 4), A(6, 'a', 1, 2), A(7, 'b', 2, 3), A(8, 'c', 3, 4), A(9, 'd', 4, 5), A(10, 'e', 1, 5), A(11, 'b \\circ a', 1, 3)];
  sync(m, cells); assert.ok(assumeCommutes(m) >= 2);
  const hom = { name: '\\operatorname{Hom}(-, S)', from: 'C', to: 'Set', objects: '\\operatorname{Hom}(., S)', arrows: '\\circ .', contra: true };
  const made = applyFunctor(m, hom), at = (of) => made.find((c) => c.image.of === Object.values(m.cells).find((x) => x.key === of).id);
  assert.equal(at(1).label, '\\operatorname{Hom}(V, S)'); assert.equal(at(6).label, '\\circ a');
  assert.equal(at(6).src, at(2).id); assert.equal(at(6).tgt, at(1).id);
  const clean = validateModel(JSON.parse(JSON.stringify(m))), d = await accepted(clean);
  assert.ok(d.goals.filter((g) => g.t === 'eq').length >= 2);
  assert.match(mm1(d.theorem), /cof_comp/); assert.match(mm1(d.theorem), /comp_assoc/);
  assert.ok(steps(d.theorem, d.latex).some((s) => s.text.includes('$\\circ a : \\operatorname{Hom}(W, S) \\to \\operatorname{Hom}(V, S)$')));
  assert.throws(() => applyFunctor(m, { ...hom, contra: false }), /reverses/);
  assert.throws(() => validateModel({ ...JSON.parse(JSON.stringify(m)), functors: [{ ...m.functors[0], objects: 'F' }] }), /point/);
});
test('whether a diagram commutes: what is supposed, and what follows', () => {
  const m = newModel(); sync(m, triangle());
  assert.equal(commuting(m), null, 'no two paths have the same ends');
  const square = [...triangle(), O(7, 'W', 0, 1), A(8, 'h', 1, 7), A(9, 'k', 7, 3)];
  sync(m, square);
  assert.equal(commuting(m), false);
  m.reads = 'statement';
  assert.equal(commuting(m), false);
  assert.equal(assumeCommutes(m), 1);
  assert.equal(commuting(m), true);
  delete m.reads;
  assert.equal(commuting(m), true, 'a proof may start from it');
  // Going on after the square needs no equation of its own; a new way round does.
  sync(m, [...square, O(10, 'V', 2, 1), A(11, 'u', 3, 10)]);
  assert.equal(commuting(m), true);
  sync(m, [...square, O(10, 'V', 2, 1), A(11, 'u', 3, 10), A(12, 'v', 1, 10)]);
  assert.equal(commuting(m), false);
  sync(m, square);
  assumeNothingCommutes(m);
  assert.equal(commuting(m), false);
  // A composite commutes by itself, and a dashed arrow in a proof is a claim, not a fact.
  const c = newModel(); sync(c, [...triangle(), A(6, 'g \\circ f', 1, 3)]);
  assert.equal(commuting(c), true);
  const e = newModel(); sync(e, [...triangle(), A(6, 'h', 1, 3), { ...A(13, 'w', 1, 3), dashed: true }]);
  assumeCommutes(e); e.equations = e.equations.filter((q) => [...q.l, ...q.r].some((id) => e.cells[id].label === 'w'));
  assert.ok(e.equations.length);
  assert.equal(commuting(e), false);
});
test('a theorem is proved with the buttons alone', async () => {
  const m = newModel(); m.reads = 'statement';
  sync(m, [...triangle(), { ...A(6, 'h', 1, 3), dashed: true }]); assumeCommutes(m);
  delete m.reads;
  assert.ok(derive(m).problems.some((p) => /still needed/.test(p)));
  const [f, g] = ['f', 'g'].map((x) => Object.values(m.cells).find((c) => c.label === x)), id = m.next++;
  m.cells[id] = { id, key: null, kind: 'arrow', cat: 'C', src: f.src, tgt: g.tgt, label: 'g \\circ f' };
  const d = await accepted(m);
  assert.ok(d.goals.some((x) => x.t === 'ex'));
  // There is an arrow from X to itself: its identity.
  const e = newModel(); sync(e, [O(1, 'X'), { ...A(2, 'u', 1, 1), dashed: true }]);
  const x = Object.values(e.cells).find((c) => c.kind === 'object').id;
  assert.ok(addIdentity(e, x)); assert.equal(addIdentity(e, x), null);
  assert.ok((await accepted(e)).goals.some((y) => y.t === 'ex'));
});
