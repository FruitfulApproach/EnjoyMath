import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const at = (p) => new URL(`../${p}`, import.meta.url);
test('tutorials only point at pages, rules and proofs that exist', () => {
  const src = readFileSync(at('assets/js/tours.js'), 'utf8'), routes = [...new Set([...src.matchAll(/'#\/(read|rules|chases|prove)\/([a-z0-9/-]+)'/g)].map((m) => `${m[1]}:${m[2]}`))];
  assert.ok(routes.length >= 4);
  for (const r of routes) {
    const [kind, rest] = r.split(':');
    assert.ok(existsSync(at({ read: `content/${rest}.md`, rules: `rule_db/${rest}.json`, prove: `rule_db/${rest}.json`, chases: `chase_db/${rest}.json` }[kind])), r);
  }
  for (const [, slug] of src.matchAll(/(?:result|inResult)\('([a-z-]+)'/g)) assert.ok(existsSync(at(`rule_db/${slug}.json`)), slug);
});
