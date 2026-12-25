// The proof mode: what drawing means, and that the MM0 verifier accepts the proofs it produces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newModel, sync, derive, assumeCommutes, applyFunctor } from '../assets/js/proof/session.js';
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

test('a proof can be proposed, and becomes three files and an entry in the list', async () => {
  const { plan } = await import('../assets/js/plan.js'), { indexes } = await import('../assets/js/site.js');
  const m = newModel(); m.title = 'Composites exist'; sync(m, triangle()); sync(m, [...triangle(), A(6, 'g f', 1, 3)]);
  const changes = plan(new Map(), { meta: { action: 'add-proof', name: m.title }, blocks: { proof: JSON.stringify(m) } }, {});
  assert.deepEqual(changes.map((c) => c.path), ['json', 'mm0', 'mm1'].map((x) => `proof_db/composites-exist.${x}`));
  assert.match(indexes(new Map([[changes[0].path, changes[0].after], ['bib_db.json', '{}']])).lists.get('proof_db/index.json'), /composites-exist/);
  const nothing = newModel(); sync(nothing, triangle());
  assert.throws(() => plan(new Map(), { meta: { action: 'add-proof', name: 'x' }, blocks: { proof: JSON.stringify(nothing) } }, {}), /nothing is proven/);
});

test('the axioms on disk are the ones the proofs use', async () => {
  const { foundations } = await import('../assets/js/proof/mm0.js');
  assert.equal(readFileSync(new URL('../mm0/quiverdc.mm0', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), foundations());
});
