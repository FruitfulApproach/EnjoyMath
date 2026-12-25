import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { expand, inWords, links, mismatch, rename, renameTitle, validateBlocks } from '../assets/js/blocks.js';
import { validateRule } from '../assets/js/rule.js';
import { matches, usable } from '../assets/js/chase.js';
const rule = (s) => { try { return validateRule(JSON.parse(readFileSync(new URL(`../rule_db/${s}.json`, import.meta.url)))); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const cats = (s) => ({ slug: s, ...JSON.parse(readFileSync(new URL(`../cat_db/${s}.json`, import.meta.url))) });

test('a name of the included rule becomes ours, a whole name such as 1_X too', () => {
  assert.equal(rename('1_X', { '1_X': 'i' }), 'i');
  assert.equal(rename('1_{X}', { '1_X': 'i' }), 'i');
  assert.equal(rename('1_X \\circ f', { '1_X': 'i' }), 'i \\circ f');
  assert.equal(rename('f', { f: 'g', g: 'f' }), 'g');
  assert.equal(rename('g \\circ f', { f: 'g', g: 'f' }), 'f \\circ g');
  assert.equal(rename('X', {}), 'X');
  assert.equal(renameTitle('$1_X$ is a left identity on $X$', { '1_X': 'i' }), '$i$ is a left identity on $X$');
  assert.equal(renameTitle('$i$ is a right identity on $X$', { i: 'j', f: 'g' }), '$j$ is a right identity on $X$');
  assert.equal(renameTitle('For $f$ and $g$ alike', { f: 'g', g: 'h' }), 'For $g$ and $h$ alike');
});

test('blocks are in order, apart, and inside the rule', () => {
  const b = (from, to) => ({ from, to, rule: 'left-identity', with: {} });
  assert.equal(validateBlocks(undefined, 3), undefined);
  assert.equal(validateBlocks([], 3), undefined);
  assert.deepEqual(validateBlocks([b(0, 2)], 3), [b(0, 2)]);
  assert.throws(() => validateBlocks([b(0, 3)], 3));
  assert.throws(() => validateBlocks([b(0, 1), b(1, 2)], 3));
  assert.throws(() => validateBlocks([{ ...b(0, 1), rule: 'Not A Slug' }], 3));
  assert.throws(() => validateBlocks([{ ...b(0, 1), with: { f: 3 } }], 3));
});

test('every rule with blocks holds the included rules, letter for letter', () => {
  const all = readdirSync(new URL('../rule_db/', import.meta.url)).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.slice(0, -5));
  let seen = 0;
  for (const s of all) { const r = rule(s); if (r.blocks) { seen++; assert.equal(mismatch(r, rule, s), null, s); } }
  assert.ok(seen >= 1);
});

test('a block that is not what it says is refused', () => {
  const r = rule('identities-are-unique');
  assert.match(mismatch({ ...r, blocks: [{ ...r.blocks[0], with: { i: 'k' } }] }, rule), /Diagram 1 is not diagram 1/);
  assert.match(mismatch({ ...r, blocks: [{ ...r.blocks[0], to: 1 }] }, rule), /has 3 diagrams/);
  assert.match(mismatch({ ...r, blocks: [{ ...r.blocks[0], rule: 'no-such-rule' }] }, rule), /no rule/);
  assert.match(mismatch({ ...r, blocks: [{ ...r.blocks[0], rule: 'identities-are-unique' }] }, rule, 'identities-are-unique'), /include itself/);
});

test('the folded chain is block, block, diagram', () => {
  const r = rule('identities-are-unique');
  assert.deepEqual(links(r).map((l) => [l.from, l.to, l.block?.rule ?? null]), [[0, 2, 'left-identity'], [3, 5, 'right-identity'], [6, 6, null]]);
  assert.deepEqual(expand(rule('right-identity'), r.blocks[1].with).map((s) => s.diagram), r.steps.slice(3, 6).map((s) => s.diagram));
});

test('in words: hypotheses by their titles, the conclusion from its diagram', () => {
  const md = inWords(rule('identities-are-unique'), rule);
  assert.match(md, /^\*\*Proposition\.\*\* Whenever\n\n\* \$i\$ is a left identity on \$X\$ \[→\]\(#\/rules\/left-identity /);
  assert.match(md, /\n\* \$j\$ is a right identity on \$X\$ \[→\]\(#\/rules\/right-identity /);
  assert.match(md, /\nThen\n\n\* \$i = j\$ \[→\]\(#diagram-7 /);
  const def = inWords(rule('left-identity'), rule);
  assert.match(def, /^\*\*Definition\.\*\* \$i\$ is a left identity on \$X\$ means: if\n\n\* object \$X\$ and arrow \$i\\colon X \\to X\$ /);
  assert.match(def, /\n\* for every object \$A\$ and arrow \$f\\colon A \\to X\$ /);
  assert.match(def, /\nthen\n\n\* \$i \\circ f = f\$ /);
  assert.match(inWords(rule('cancelling-a-monomorphism'), rule), /monomorphism \$f\\colon A \\to B\$/);
});

test('the checker applies neither a definition nor a rule with blocks', () => {
  const def = rule('left-identity'), thm = rule('identities-are-unique'), plain = rule('compose-two-arrows');
  assert.equal(usable(def, plain), false);
  assert.equal(usable(thm, plain), false);
  assert.equal(usable(plain, thm), true);
  // Read flat, the definition would make every endomorphism a left identity.
  assert.ok(matches(def, [{ diagram: [0, 2, [0, 0, 'X'], [1, 0, 'X'], [0, 1, 'e']], commutes: true, category: 'any' }], 0, cats).length > 0);
});

/* ---- proofs that use a hypothesis of the theorem ---- */
import { blockRule, check, consequences, givable, summary, validateChase } from '../assets/js/chase.js';
const chase = (r, s) => validateChase(JSON.parse(readFileSync(new URL(`../chase_db/${r}/${s}.json`, import.meta.url))));

test('a hypothesis that is a definition can be used for any arrow, but only about its own subject', () => {
  const T = rule('identities-are-unique'), c = chase('identities-are-unique', 'compute-one-composite-twice');
  assert.deepEqual(check(c.steps, T, rule, cats).map((v) => v.is), ['given', 'given', 'part', 'rule', 'part', 'rule', 'chase']);
  const sum = summary(c, T, rule, cats);
  assert.equal(sum.finished && !sum.hand && !sum.needs && !sum.premises, true);
  // "j is a left identity" was never assumed: the same step about j instead of i is not accepted.
  const other = c.steps.map((s, i) => (i === 3 ? { ...s, diagram: [0, 3, [0, 0, 'X'], [1, 0, 'X'], [1, 1, 'X'], [0, 1, 'i'], [1, 2, 'j'], [0, 2, 'i', 2]], by: { ...s.by, with: { A: 'X', X: 'X', f: 'i', i: 'j' } } } : s));
  assert.equal(check(other, T, rule, cats)[3].is, 'hand');
  // Without naming the hypothesis, the definition is no rule at all.
  const bare = c.steps.map((s, i) => { if (i !== 3) return s; const { block: _, ...by } = s.by; return { ...s, by }; });
  assert.equal(check(bare, T, rule, cats)[3].is, 'hand');
});

test('what a hypothesis says of every arrow is not given for one', () => {
  const T = rule('identities-are-unique');
  assert.deepEqual(T.steps.map((_, k) => givable(T, k)), [true, false, false, true, false, false, false]);
  assert.equal(check([{ ...T.steps[2], by: { given: 2 } }], T, rule, cats)[0].is, 'hand');
  assert.equal(check([{ ...T.steps[0], by: { given: 0 } }], T, rule, cats)[0].is, 'given');
});

test('the prover offers a hypothesis once for each arrow it can be used on', () => {
  const T = rule('identities-are-unique'), L = blockRule(T, 0, rule);
  const steps = [{ ...T.steps[0], by: { given: 0 } }, { ...T.steps[3], by: { given: 3 } }];
  assert.equal(L.title, '$i$ is a left identity on $X$');
  assert.equal(blockRule(T, 1, rule).title, '$j$ is a right identity on $X$');
  assert.deepEqual(matches(L, steps, 0, cats).map((m) => m.sub.get('f')).sort(), ['i', 'j']);
  assert.equal(matches(L, steps, 1, cats).length, 0); // step 2 is about j, and the hypothesis is about i
  const m = matches(L, steps, 0, cats).find((x) => x.sub.get('f') === 'j'), add = consequences(L.slug, L, m.sub, 0, 'any');
  assert.equal(add[0].by.block, 0);
  assert.deepEqual(check([...steps, ...add], T, rule, cats).slice(2).map((v) => v.is), ['part', 'rule']);
});

test('connectives and negation: stored only when they differ from the usual, and refused when they do not fit', async () => {
  const { validateLogic, joinsOf, horn, inWords: words } = await import('../assets/js/blocks.js');
  assert.deepEqual(validateLogic({ joins: ['and', 'implies'] }, 3), {});
  assert.deepEqual(validateLogic({ joins: ['or', 'implies'], not: [2, 0] }, 3), { joins: ['or', 'implies'], not: [0, 2] });
  assert.throws(() => validateLogic({ joins: ['and'] }, 3));
  assert.throws(() => validateLogic({ joins: ['and', 'xor'] }, 3));
  assert.throws(() => validateLogic({ not: [3] }, 3));
  assert.throws(() => validateLogic({ not: [1, 1] }, 3));
  const d = (a, b, f) => ({ diagram: [0, 2, [0, 0, a], [1, 0, b], [0, 1, f]], commutes: true, category: 'cat' });
  const rule = { title: 'T', steps: [d('A', 'B', 'f'), d('B', 'C', 'g'), d('A', 'C', 'h')] };
  assert.deepEqual(joinsOf(rule), ['and', 'implies']);
  assert.equal(horn(rule), true);
  assert.equal(horn({ ...rule, joins: ['implies', 'implies'] }), true);
  assert.equal(horn({ ...rule, joins: ['or', 'implies'] }), false);
  assert.equal(horn({ ...rule, joins: ['implies', 'and'] }), false);
  assert.equal(horn({ ...rule, not: [1] }), false);
  const text = words({ ...rule, joins: ['or', 'implies'], not: [1] }, () => null);
  assert.match(text, /\*\*or\*\* \*\*not:\*\*/);
  assert.match(text, /\*\*implies\*\*/);
  assert.doesNotMatch(text, /Then/);
});

test('a rule with “or” or “not” is never applied to a step', async () => {
  const { usable } = await import('../assets/js/chase.js');
  const { validateRule } = await import('../assets/js/rule.js');
  const d = (a, b, f) => ({ diagram: [0, 2, [0, 0, a], [1, 0, b], [0, 1, f]], commutes: true, category: 'cat' });
  const r = validateRule({ title: 'Either way', steps: [d('A', 'B', 'f'), d('B', 'C', 'g'), d('A', 'C', 'h')], joins: ['or', 'implies'], not: [0] });
  assert.deepEqual(r.joins, ['or', 'implies']);
  assert.deepEqual(r.not, [0]);
  assert.equal(usable(r, {}), false);
  assert.equal(usable(validateRule({ title: 'Plain', steps: r.steps, joins: ['and', 'implies'] }), {}), true);
});

test('in words: a solid arrow is for every one, a dashed arrow there is one', () => {
  const x = rule('left-identity-1-x-exists-for-each-object-x');
  const dashed = { style: { body: { name: 'dashed' } } };
  const third = { diagram: [0, 3, [0, 0, 'Y'], [1, 0, 'X'], [1, 1, 'X'], [0, 1, 'f'], [1, 2, '1_X'], [0, 2, 'f', 2, dashed]], commutes: true, category: 'any' };
  const md = inWords({ ...x, steps: [...x.steps.slice(0, 2), third] }, rule);
  assert.match(md, /^\*\*Proposition\.\*\* For every\n\n\* object \$X\$ /);
  assert.match(md, /\nThen\n\n\* for every object \$Y\$ and arrow \$f\\colon Y \\to X\$ we have \$1_X \\circ f = f\$ /);
  // a new letter drawn dashed is promised, not chosen
  assert.match(inWords(rule('snake-lemma'), rule), /there is .*an arrow \$\\delta\\colon/);
});
