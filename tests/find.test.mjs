import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matcher, wordsOf } from '../assets/js/find.js';

const x = { key: 'n4m4_0-1.2_1-3_2-3', commutes: true, category: 'abelian', topics: ['snake lemma'], from: [['#/rules/r', 'Rule: Taking a kernel row']],
  diagram: [0, 4, [0, 0, '\\ker a'], [1, 0, "A'"], [0, 1, 'B'], [1, 1, 'C'], [0, 1, 'k', 0, { style: { tail: { name: 'mono' } } }], [0, 2, 'f'], [1, 3, 'g'], [2, 3, 'h']] };
const has = (filter) => matcher(filter)(wordsOf(x));

test('the filter finds labels, topics, rules, shapes and styles', () => {
  for (const f of ['', 'Kernel ROW', 'snake', '\\ker', 'ker a', '4 objects', '4 objects 4 arrows', 'mono', 'commutes', 'abelian', 'f', 'A′']) assert.ok(has(f), f);
});
test('every word has to match, and short words and counts match whole', () => {
  for (const f of ['snake pullback', '14 objects', '5 arrows', 'epi', 'non-commutative', 'x', '(', '[a']) assert.ok(!has(f), f);
});
