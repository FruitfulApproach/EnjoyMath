import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawnDiagrams, inPage } from '../assets/js/drawn.js';
import { pageList } from '../assets/js/pager.js';
import { embedCode } from '../assets/js/qjson.js';

const q = [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f']];
const step = { diagram: q, commutes: true, category: 'any' };

test('a diagram drawn in several places is listed once, with each of them', () => {
  const list = drawnDiagrams({
    database: [{ ...step, key: 'n2m1_0-1', file: 'arrow.json', categories: ['any'] }],
    rules: [{ slug: 'r', title: 'R', steps: [step, step] }],
    chases: [{ rule: 'r', slug: 'c', title: 'C', steps: [step, { ...step, commutes: false }] }],
    pages: [{ path: 'content/reference/p.md', title: 'P', source: `::: theorem Arrows\n${embedCode(q)}\n:::\n` }],
  });
  assert.equal(list.length, 2);
  assert.equal(list[0].file, 'arrow.json');
  assert.deepEqual(list[0].from.map(([, text]) => text), ['Rule: R', 'Proof of R: C', 'Theorem “Arrows” in P']);
  assert.match(list[0].from[2][0], /^#\/read\/reference\/p@[0-9a-f]{12}$/);
});

test('the order arrows were drawn in does not make a second diagram', () => {
  const a = [0, 3, [0, 0, 'A'], [1, 0, 'B'], [2, 0, 'C'], [0, 1, 'f'], [1, 2, 'g']];
  const b = [0, 3, [2, 1, 'B'], [1, 1, 'A'], [3, 1, 'C'], [0, 2, 'g'], [1, 0, 'f']]; // the same picture, moved and renumbered
  a.at(-1)[2] = 'g_a'; b.at(-2)[2] = 'g_{a}';
  const list = drawnDiagrams({ database: [], rules: [{ slug: 'r', title: 'R', steps: [{ ...step, diagram: a, exact: [[0, 1]] }, { ...step, diagram: b, exact: [[1, 0]] }] }], chases: [], pages: [] });
  assert.equal(list.length, 1);
});

test('page diagrams are found inside and outside statements, not in code examples', () => {
  const found = inPage(`${embedCode(q)}\n\n::: definition One\ntext\n:::\n\n${embedCode(q)}\n\n\`\`\`\n${embedCode(q)}\n\`\`\`\n`);
  assert.equal(found.length, 2);
  assert.ok(found.every((d) => !d.in));
});

test('page numbers keep the ends and the neighbours', () => {
  assert.deepEqual(pageList(1, 1), [1]);
  assert.deepEqual(pageList(1, 25), [1, 2, 3, null, 25]);
  assert.deepEqual(pageList(12, 25), [1, null, 10, 11, 12, 13, 14, null, 25]);
});
