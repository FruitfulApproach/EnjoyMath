import test from 'node:test';
import assert from 'node:assert/strict';
import { equalPaths, texBlock } from '../assets/js/paths.js';
const tex = (q) => equalPaths(q).lines.map((l) => l.tex);
const row = [0, 6, [0, 0, 'A'], [1, 0, 'B'], [2, 0, 'C'], [0, 1, "A'"], [1, 1, "B'"], [2, 1, "C'"], [0, 1, 'f'], [1, 2, 'g'], [3, 4, "f'"], [4, 5, "g'"], [0, 3, 'a'], [1, 4, 'b'], [2, 5, 'c']];
test('lists every equality, longest compositions first, then alphabetically', () => {
  assert.deepEqual(tex(row), ["b \\circ f = f' \\circ a", "c \\circ g = g' \\circ b", "c \\circ g \\circ f = g' \\circ b \\circ f = g' \\circ f' \\circ a"]);
  const tri = [0, 4, [0, 0, 'W'], [1, 0, 'X'], [0, 1, 'Y'], [1, 1, 'Z'], [0, 3, 'j'], [0, 2, 'i'], [2, 3, 'h'], [0, 1, 'g'], [1, 3, 'f']];
  assert.deepEqual(tex(tri), ['f \\circ g = h \\circ i = j']);
});
test('the order does not depend on how the diagram was drawn', () => {
  const swap = [0, 4, [0, 0, 'Z'], [1, 0, 'Y'], [0, 1, 'X'], [1, 1, 'W'], [2, 0, 'f'], [3, 2, 'g'], [1, 0, 'h'], [3, 1, 'i'], [3, 0, 'j']];
  assert.deepEqual(tex(swap), ['f \\circ g = h \\circ i = j']);
});
test('parallel, composite, unnamed and special arrows', () => {
  assert.deepEqual(tex([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'v'], [0, 1, 'u']]), ['u = v']);
  assert.deepEqual(tex([0, 3, [0, 0, 'A'], [1, 0, 'B'], [1, 1, 'C'], [0, 1, 'f'], [1, 2, 'g'], [0, 2, 'g\\circ f']]), ['g \\circ f = (g\\circ f)']);
  assert.deepEqual(tex([0, 3, [0, 0, 'A'], [1, 0], [1, 1, 'C'], [0, 1], [1, 2, 'f + g'], [0, 2, 'h']]), ['(f + g) \\circ (A \\to \\bullet) = h']);
  assert.deepEqual(tex([0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f'], [0, 1, '', 0, { style: { name: 'corner' } }]]), []);
});
test('stops on enormous diagrams', () => {
  const n = 18, q = [0, n, ...Array.from({ length: n }, (_, i) => [i, 0])];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) q.push([i, j, `f_{${i},${j}}`]);
  const t = Date.now(), r = equalPaths(q);
  assert.ok(r.cut && Date.now() - t < 4000);
});
test('copies as one block', () => {
  const { lines } = equalPaths(row);
  assert.equal(texBlock([lines[0]]), "$$\nb \\circ f = f' \\circ a\n$$\n");
  assert.match(texBlock(lines), /^\$\$\n\\begin\{aligned\}\n& b[^]*\\\\\n& c[^]*\n\\end\{aligned\}\n\$\$\n$/);
});
