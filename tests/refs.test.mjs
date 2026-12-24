import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appears } from '../assets/js/refs.js';

const tri = (A, B, C, f, g, gf) => [0, 3, [0, 0, A], [1, 0, B], [1, 1, C], [0, 1, f], [1, 2, g], [0, 2, gf]];
const t = tri('A', 'B', 'C', 'f', 'g', 'g \\circ f');
test('the same diagram is found whatever its layout', () => {
  assert.deepEqual(appears(t, [0, 3, [5, 5, 'C'], [2, 0, 'B'], [0, 0, 'A'], [2, 1, 'f'], [1, 0, 'g'], [2, 0, 'g \\circ f']], { rename: false }), { whole: true, sub: [], general: false });
});
test('other letters count only when renaming is allowed, and have to agree', () => {
  const u = tri('X', 'Y', 'Z', 'u', 'v', 'v \\circ u');
  assert.equal(appears(t, u, { rename: false }), null);
  assert.deepEqual(new Map(appears(t, u).sub), new Map([['A', 'X'], ['B', 'Y'], ['C', 'Z'], ['f', 'u'], ['g', 'v']]));
  assert.equal(appears(t, tri('X', 'Y', 'Z', 'u', 'v', 'u \\circ v')), null, 'the composite is another one');
  assert.equal(appears(tri('A', 'A', 'C', 'f', 'g', 'h'), tri('X', 'Y', 'Z', 'u', 'v', 'w')).general, true, 'one letter cannot stand for two things, but two can stand for one');
});
test('a more general diagram is found, and says so', () => {
  const one = (l) => [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, l]], hit = appears(one('g \\circ h'), one('f'));
  assert.equal(hit.general, true); assert.equal(hit.sub[0][0], 'f');
});
test('parts are looked for only when asked', () => {
  const arrow = [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f']];
  assert.equal(appears(arrow, t), null);
  assert.deepEqual(appears(arrow, t, { parts: true }), { whole: false, sub: [], general: false });
});
