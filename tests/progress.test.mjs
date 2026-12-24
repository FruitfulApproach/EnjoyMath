import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progress } from '../assets/js/progress.js';

test('an exercise is finished only with an answer that has been marked, and clearing the answer undoes it', () => {
  const kept = new Map(), p = progress(['a', 'b', 'c'], (k) => kept.get(k) ?? null, (k, v) => { if (v === null) kept.delete(k); else kept.set(k, v); return true; });
  p.finish(0, true); assert.equal(p.done(0), false, 'nothing written yet');
  p.write(0, '  '); p.finish(0, true); assert.equal(p.done(0), false, 'only spaces');
  p.write(0, 'Because.'); assert.equal(p.done(0), false, 'written, not marked');
  p.finish(0, true); assert.equal(p.done(0), true);
  assert.equal(p.next(0, 3), 1); assert.equal(p.count(0, 3), 1); assert.equal(p.next(0, 1), 0, 'all done: start again at the first');
  p.write(0, ''); assert.equal(p.done(0), false); p.write(0, 'New.'); assert.equal(p.done(0), false, 'has to be marked again');
});
