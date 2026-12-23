import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { canonicalForm, canonicalKey, describeKey } from '../assets/js/canon.js';
import { sha256 } from '../assets/js/sha256.js';

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const relabel = (n, e) => { const p = shuffle([...Array(n).keys()]); return shuffle(e.map(([s, t]) => [p[s], p[t]])); };
const pairs = (n) => { const r = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) r.push([i, j]); return r; };

test('sha256 matches node', () => {
  for (const s of ['', 'abc', 'é'.repeat(100), 'x'.repeat(119)]) assert.equal(sha256(s), createHash('sha256').update(s).digest('hex'));
});

test('separates and identifies every unlabelled DAG up to 6 objects (OEIS A003087)', () => {
  for (const [n, want] of [[1, 1], [2, 2], [3, 6], [4, 31], [5, 302], [6, 5984]]) {
    const ps = pairs(n), seen = new Set();
    for (let m = 0; m < 2 ** ps.length; m++) seen.add(canonicalForm(n, ps.filter((_, i) => (m >> i) & 1)));
    assert.equal(seen.size, want, `n=${n}`);
  }
});

test('separates every unlabelled digraph on 4 objects, cycles included (OEIS A000273)', () => {
  const ps = pairs(4).flatMap(([a, b]) => [[a, b], [b, a]]), seen = new Set();
  for (let m = 0; m < 4096; m++) seen.add(canonicalForm(4, ps.filter((_, i) => (m >> i) & 1)));
  assert.equal(seen.size, 218);
});

test('is invariant under relabelling, including grids and symmetric shapes', () => {
  const grid = (r, c) => { const e = []; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { if (j + 1 < c) e.push([i * c + j, i * c + j + 1]); if (i + 1 < r) e.push([i * c + j, i * c + j + c]); } return [r * c, e]; };
  const cube = (d) => { const e = []; for (let v = 0; v < 2 ** d; v++) for (let b = 0; b < d; b++) if (!((v >> b) & 1)) e.push([v, v | (1 << b)]); return [2 ** d, e]; };
  const star = [17, [...Array(8).keys()].flatMap((i) => [[0, 1 + i], [1 + i, 9 + i]])];
  const cases = [grid(2, 5), grid(3, 3), grid(6, 6), cube(3), cube(4), star, [2, [[0, 1], [0, 1], [0, 1]]], [2, [[0, 1], [1, 0]]], [1, [[0, 0]]], [30, []],
    [16, pairs(4).flatMap(() => []).concat([...Array(8).keys()].flatMap((i) => [...Array(8).keys()].map((j) => [i, 8 + j])))]];
  for (const [n, e] of cases) {
    const key = canonicalForm(n, e);
    for (let i = 0; i < 25; i++) assert.equal(canonicalForm(n, relabel(n, e)), key);
  }
  for (let k = 0; k < 400; k++) {
    const n = 2 + Math.floor(Math.random() * 14), e = [];
    for (let i = 0; i < n * 1.6; i++) e.push([Math.floor(Math.random() * n), Math.floor(Math.random() * n)]);
    assert.equal(canonicalForm(n, relabel(n, e)), canonicalForm(n, e));
  }
});

test('arrows of a DAG always run upward', () => {
  const key = canonicalForm(6, relabel(6, [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [2, 5]]));
  for (const part of key.split('_').slice(1)) { const [s, ts] = part.split('-'); for (const t of ts.split('.')) assert.ok(+s < +t); }
});

test('labels, positions, 2-cells and corners do not change the key', () => {
  const plain = [0, 4, [0, 0], [1, 0], [0, 1], [1, 1], [0, 1], [0, 2], [1, 3], [2, 3]];
  const fancy = [0, 4, [3, 3, 'D'], [0, 0, 'A'], [3, 0, 'B'], [0, 3, 'C'], [1, 2, 'f'], [1, 3], [2, 0], [3, 0, 'k', 2, { style: { head: { name: 'epi' } } }],
    [1, 0, '', 0, { style: { name: 'corner' } }], [4, 7, '\\alpha', 0, { level: 2 }]];
  assert.equal(canonicalKey(plain), 'n4m4_0-1.2_1-3_2-3');
  assert.equal(canonicalKey(fancy), canonicalKey(plain));
});

test('keys have a plain-language description', () => {
  assert.equal(describeKey('n4m4_0-1.2_1-3_2-3'), '4 objects, 4 arrows');
  assert.equal(describeKey('n1m1_0-0'), '1 object, 1 arrow');
});
