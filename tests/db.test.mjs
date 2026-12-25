// QuiverDB: canonical forms, nodes, the trie on disk and proposals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { canonGraph } from '../assets/js/db/canon.js';
import { canonical, live, skeleton } from '../assets/js/db/state.js';
import { rootNode, makeNode, checkNode, varsIn, stepSlug } from '../assets/js/db/node.js';
import { planSteps, checkTrie, emptyTrie, fileOf, textOf, Refusal } from '../assets/js/db/trie.js';
import { buildIssue, parseIssue } from '../assets/js/db/issue.js';
import { newModel, sync, assumeCommutes, applyFunctor, assumeProperty } from '../assets/js/proof/session.js';
import { check } from '../tools/db.mjs';
import { plan, verdict, mayApprove, requestText, codeOf } from '../tools/proposals.mjs';

const O = (key, label, x = 0, y = 0) => ({ key, level: 0, label, x, y });
const A = (key, label, source, target, options) => ({ key, level: 1, label, source, target, ...(options && { options }) });
const drawn = (cells, cat = 'C') => { const m = newModel(); m.current = cat; m.categories = [cat]; sync(m, cells); return m; };
const square = (names = 'ABCDfghk', flip = false) => { const [a, b, c, d, f, g, hh, k] = names; const cells = [O(1, a), O(2, b, 1), O(3, c, 0, 1), O(4, d, 1, 1), A(5, f, 1, 2), A(6, g, 2, 4), A(7, hh, 1, 3), A(8, k, 3, 4)]; return flip ? cells.reverse() : cells; };

test('the graph canonicaliser: relabelling changes nothing, anything else does', () => {
  const rnd = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let trial = 0; trial < 60; trial++) {
    const r = rnd(trial + 1), n = 2 + Math.floor(r() * 7), colours = Array.from({ length: n }, () => 'ab'[Math.floor(r() * 2)]);
    const edges = Array.from({ length: Math.floor(r() * 12) }, () => [Math.floor(r() * n), Math.floor(r() * n), 'xy'[Math.floor(r() * 2)]]);
    const perm = [...Array(n).keys()].sort(() => r() - 0.5), a = canonGraph(colours, edges);
    const c2 = Array(n); perm.forEach((p, v) => { c2[p] = colours[v]; });
    assert.equal(canonGraph(c2, edges.map(([s, t, l]) => [perm[s], perm[t], l]).reverse()).enc, a.enc);
    assert.notEqual(canonGraph(colours, [...edges, [0, 1, 'z']]).enc, a.enc);
  }
  // Fourteen objects with nothing between them: 14! orderings, found at once because they are all alike.
  assert.equal(canonGraph(Array(14).fill('o'), []).order.length, 14);
});

test('a full state match: other names, other order, same key; another tag, another key', () => {
  const a = drawn(square()), b = drawn(square('WXYZpqrs', true), 'E');
  assert.equal(canonical(a).key, canonical(b).key, 'names of objects, arrows and the category do not matter');
  assumeCommutes(a);
  assert.notEqual(canonical(a).key, canonical(b).key, 'one commutes and the other does not');
  assumeCommutes(b);
  assert.equal(canonical(a).key, canonical(b).key);
  const mono = [0, { style: { tail: { name: 'mono' } } }], c = drawn(square().map((x) => (x.key === 5 ? { ...x, options: mono } : x)));
  assumeCommutes(c);
  assert.notEqual(canonical(a).key, canonical(c).key, 'a monic is not a plain arrow');
  const d = drawn(square('ABCDhkfg').map((x) => (x.key === 7 ? { ...x, options: mono } : x))); assumeCommutes(d);
  assert.equal(canonical(c).key, canonical(d).key, 'the monic on the mirror side of the square is the same state');
  // A composite is one by what it is made of, not by its name.
  const tri = [O(1, 'X'), O(2, 'Y', 1), O(3, 'Z', 2), A(4, 'f', 1, 2), A(5, 'g', 2, 3)];
  assert.notEqual(canonical(drawn([...tri, A(6, 'g \\circ f', 1, 3)])).key, canonical(drawn([...tri, A(6, 'h', 1, 3)])).key);
  assert.equal(canonical(drawn([...tri, A(6, 'g \\circ f', 1, 3)])).key, canonical(drawn([O(1, 'P'), O(2, 'Q', 1), O(3, 'R', 2), A(4, 'u', 1, 2), A(5, 'v', 2, 3), A(6, 'vu', 1, 3)])).key);
  // Functors, and properties supposed with a button.
  const withF = (m) => { applyFunctor(m, { name: 'F', from: m.current, to: 'D' }); return m; };
  assert.equal(canonical(withF(drawn(tri))).key, canonical(withF(drawn(tri.slice().reverse(), 'K'))).key);
  assert.notEqual(canonical(withF(drawn(tri))).key, canonical(drawn(tri)).key);
  const p = drawn(tri); assumeProperty(p, 'epi', Object.values(p.cells).find((x) => x.label === 'f').id);
  const q = drawn(tri); assumeProperty(q, 'epi', Object.values(q.cells).find((x) => x.label === 'g').id);
  assert.notEqual(canonical(p).key, canonical(q).key);
});

test('the canonical model is the same state, numbered the canonical way', () => {
  for (const m of [drawn(square()), drawn(square('WXYZpqrs', true)), (() => { const x = drawn(square()); assumeCommutes(x); applyFunctor(x, { name: 'F', from: 'C', to: 'D' }); return x; })()]) {
    const c = canonical(m);
    assert.equal(skeleton(c.model), c.enc);
    assert.equal(canonical(c.model).enc, c.enc);
    assert.deepEqual(Object.keys(c.model.cells).map(Number), Object.keys(c.model.cells).map((_, i) => i + 1));
  }
});

/** Draws one thing after another, as the page does, and returns the steps for a proposal. */
function walk(stages, files = emptyTrie()) {
  const m = newModel(); m.categories = [];
  let node = JSON.parse(files.get(fileOf(''))), path = '', before = live(m);
  const steps = [], names = [];
  for (const cells of stages) {
    if (typeof cells === 'function') cells(m); else sync(m, cells);
    const made = makeNode(node, m, varsIn(node, before), 'x'), v = varsIn(made, m);
    made.slug = stepSlug(before, live(m), (id) => v.ids[id], (c) => v.cats[c]);
    steps.push({ at: path, slug: made.slug, model: made.model, vars: made.vars, n: made.n });
    path = path ? `${path}/${made.dir}` : made.dir; names.push(made.slug); node = made; before = live(m);
  }
  return { steps, path, node, names };
}
const stages = [[O(1, 'X')], [O(1, 'X'), O(2, 'Y', 1)], [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2)], [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2), O(4, 'Z', 2), A(5, 'g', 2, 4)], [O(1, 'X'), O(2, 'Y', 1), A(3, 'f', 1, 2), O(4, 'Z', 2), A(5, 'g', 2, 4), A(6, 'g \\circ f', 1, 4)], (m) => applyFunctor(m, { name: 'F', from: 'C', to: 'D' })];

test('steps become folders named by their state; the step is named with variables numbered as the path meets them', async () => {
  const { steps, path, names } = walk(stages);
  assert.match(path, /^[0-9a-f]{6}(\/[0-9a-f]{6}){5}$/);
  assert.equal(names.join('/'), 'object_(1)_in_(0)/object_(2)_in_(0)/arrow_(3)_from_(1)_to_(2)/object_(4)_in_(0)+arrow_(5)_from_(2)_to_(4)/compose_(6)/functor_(8)_to_(7)');
  const files = emptyTrie(), { changes, placed } = planSteps(files, steps);
  assert.equal(placed.at(-1), path);
  assert.equal(changes.length, 7, 'six new nodes, and the root gets a child');
  for (const c of changes) files.set(c.path, c.after);
  const { errors, count, proofs } = await check(files);
  assert.deepEqual(errors, []);
  assert.equal(count, 7);
  assert.equal(proofs, 2, 'the composite and its image are proved, and MM0 accepts both');
  const first = JSON.parse(files.get(fileOf(path.split('/')[0])));
  assert.equal(first.slug, 'object_(1)_in_(0)');
  assert.match(first.step.mm0, /\(h: \$ cat C \$\)\n\(h: \$ obj X C \$\)/);
  assert.deepEqual(first.step.english, [{ head: 'Suppose', items: ['$\\mathcal{C}$ is a category.', '$X$ is an object of $\\mathcal{C}$.'] }]);
  const comp = JSON.parse(files.get(fileOf(path.split('/').slice(0, 5).join('/'))));
  assert.deepEqual(comp.step.english, [{ head: 'Then', items: ['$g \\circ f : X \\to Z$ is a morphism of $\\mathcal{C}$.'] }]);
  assert.match(comp.theorem, /comp_hom/);
  // The same steps again add nothing; in other names they land on the same folders.
  assert.equal(planSteps(files, steps).changes.length, 0);
  const other = walk([[O(7, 'A')], [O(7, 'A'), O(8, 'B', 1)], [O(7, 'A'), O(8, 'B', 1), A(9, 'u', 8, 7)]], files);
  const again = planSteps(files, other.steps);
  assert.equal(again.changes.length, 0, 'an arrow the other way between two objects is the same state');
  assert.equal(again.placed.at(-1), path.split('/').slice(0, 3).join('/'));
});

test('the checker finds a trie that was tampered with', async () => {
  const files = emptyTrie(), { steps, path } = walk(stages.slice(0, 3));
  for (const c of planSteps(files, steps).changes) files.set(c.path, c.after);
  const at = fileOf(path), node = JSON.parse(files.get(at));
  const wrong = (change, why) => { const n = JSON.parse(JSON.stringify(node)); change(n); const f = new Map(files); f.set(at, textOf(n)); assert.match(checkTrie(f).errors.map((e) => e.why).join('; '), why); };
  wrong((n) => { n.key = '0'.repeat(24); }, /key/);
  wrong((n) => { n.model.cells[3].src = 2; n.model.cells[3].tgt = 2; }, /key|canonical/);
  wrong((n) => { n.step.english[0].items[0] = 'Anything.'; }, /MM0 and English/);
  wrong((n) => { n.vars.ids[3] = 1; }, /one to one/);
  wrong((n) => { [n.model.cells[1].label, n.model.cells[2].label] = ['Q', 'R']; }, /MM0 and English/);
  const stray = new Map(files); stray.set(fileOf('abcdef'), textOf(node));
  assert.match(checkTrie(stray).errors[0].why, /no node leads to it/);
});

test('a proposal is refused where it does not fit', () => {
  const files = emptyTrie(), { steps } = walk(stages.slice(0, 3));
  assert.throws(() => planSteps(files, steps.slice(1)), Refusal, 'its parent is not there');
  assert.throws(() => planSteps(files, [{ ...steps[0], slug: '../x' }]), Refusal);
  assert.throws(() => planSteps(files, [{ ...steps[0], at: '../x' }]), Refusal);
  assert.throws(() => planSteps(files, [{ ...steps[0], model: { ...steps[0].model, cells: {} } }]), Refusal, 'the same state as its parent');
  // Back to a state of its own path: draw an object, then delete it again.
  const { steps: loop, path: deep } = walk([[O(1, 'X')], [O(1, 'X'), O(2, 'Y')]]);
  const back = { at: deep, slug: 'delete_(2)', model: loop[0].model, vars: loop[0].vars, n: loop[1].n };
  assert.throws(() => planSteps(files, [...loop, back]), /already on its own path/);
});

test('a proposal travels through an issue, and only a collaborator’s okay counts', async () => {
  const { steps } = walk(stages), { title, body } = buildIssue('0123456789ab', steps, 'a note with ``` in it');
  assert.match(title, /^Add 6 steps/);
  const p = parseIssue(body);
  assert.deepEqual(p.steps, steps);
  assert.equal(parseIssue('nothing here'), null);
  const files = emptyTrie(), planned = await plan(files, p);
  const text = requestText(body, planned, files, false, 'https://x.github.io/QuiverDB/');
  assert.match(text, new RegExp(`^<!-- quiverdb ${codeOf(body)} -->`));
  assert.match(text, /add 6 steps/); assert.match(text, /reply \*\*okay\*\*/);
  assert.deepEqual(verdict('Okay!\n\n> quoted'), { yes: true, code: undefined });
  assert.deepEqual(verdict('no'), { no: true });
  assert.deepEqual(verdict('okay, but first…'), {});
  assert.ok(mayApprove('COLLABORATOR') && mayApprove('OWNER') && mayApprove('MEMBER'));
  assert.ok(!mayApprove('CONTRIBUTOR') && !mayApprove('NONE'));
});

test('the database on disk is sound', async () => {
  const { snapshot } = await import('../tools/db.mjs');
  assert.deepEqual((await check(snapshot())).errors, []);
});

test('a drawing read as a statement: dotted is there is, solid is for every, dashed is there is', async () => {
  const { statement } = await import('../assets/js/proof/statement.js');
  const S = (key, label, source, target, body) => ({ ...A(key, label, source, target, [0, { style: { body: { name: body } } }]), dashed: body === 'dashed' });
  // The product of A and B.
  const cells = [O(1, 'A \\times B'), O(2, 'B', 1), O(3, 'A', 0, 1), O(4, 'X', -1, -1), S(5, '\\pi_B', 1, 2, 'dotted'), S(6, '\\pi_A', 1, 3, 'dotted'), A(7, 'f', 4, 3), A(8, 'g', 4, 2), S(9, '\\exists! u', 4, 1, 'dashed')];
  const m = drawn(cells), id = (l) => Object.values(m.cells).find((c) => c.label === l).id;
  m.equations.push({ l: [id('\\exists! u'), id('\\pi_A')], r: [id('f')] }, { l: [id('\\exists! u'), id('\\pi_B')], r: [id('g')] });
  const proof = canonical(m).key;
  m.reads = 'statement';
  assert.notEqual(canonical(m).key, proof, 'how it is read is part of the state');
  const s = statement(m);
  assert.deepEqual(s.free, ['C', 'A_times_B', 'B', 'A']);
  assert.match(s.mm0, /^def says \(C A_times_B B A: set\) \{\.pi_B \.pi_A \.X \.f \.g \.u \.u_1 \.u_2: set\}: wff =\n\$ im \(an \(cat C\)/);
  assert.match(s.mm0, /\(ex pi_B \(ex pi_A .*\(al X \(al f \(al g \(im .*\(ex u .*\(al u_1 \(al u_2 \(im .*\(eq u_1 u_2\)/);
  const [given, says] = s.english, there = says.items[0], every = there.items.at(-1);
  assert.equal(given.head, 'Given'); assert.equal(given.items.length, 4);
  assert.equal(there.text, 'there are $\\pi_B$, $\\pi_A$ such that');
  assert.equal(every.text, 'for every $X$, $f$, $g$');
  assert.deepEqual(every.items[1], { text: 'then there is exactly one $u$ such that', items: ['$u : X \\to A \\times B$ is a morphism of $\\mathcal{C}$.', '$\\pi_A \\circ u = f$.', '$\\pi_B \\circ u = g$.'] });
  // It is a node like any other, with the statement as its text and no theorem.
  const node = makeNode(rootNode(), m, { ids: {}, cats: {}, n: 0 }, 'product');
  checkNode(rootNode(), node);
  assert.equal(node.theorem, null); assert.equal(node.model.reads, 'statement'); assert.equal(node.step.mm0, statement(node.model).mm0);
  const files = emptyTrie(), { changes } = planSteps(files, [{ at: '', slug: 'product', model: node.model, vars: node.vars, n: node.n }]);
  for (const c of changes) files.set(c.path, c.after);
  assert.deepEqual((await check(files)).errors, []);
  assert.match(requestText('x', { changes, placed: ['p'] }, files, false, 'https://x.github.io/Q/'), / {6}- for every .*:\n {8}- if:/);
  // Nothing dotted or dashed: nothing is stated.
  assert.equal(statement(drawn(square())), null);
});

test('a definition gives the dotted arrows; title, category and tags are no part of the state', async () => {
  const { statement } = await import('../assets/js/proof/statement.js');
  const { tidyInfo } = await import('../assets/js/db/node.js');
  const S = (key, label, source, target, body) => ({ ...A(key, label, source, target, [0, { style: { body: { name: body } } }]), dashed: body === 'dashed' });
  const cells = [O(1, 'A \\times B'), O(2, 'B', 1), O(3, 'A', 0, 1), O(4, 'X', -1, -1), S(5, '\\pi_B', 1, 2, 'dotted'), S(6, '\\pi_A', 1, 3, 'dotted'), A(7, 'f', 4, 3), A(8, 'g', 4, 2), S(9, '\\exists! u', 4, 1, 'dashed')];
  const m = drawn(cells), id = (l) => Object.values(m.cells).find((c) => c.label === l).id;
  m.equations.push({ l: [id('\\exists! u'), id('\\pi_A')], r: [id('f')] }, { l: [id('\\exists! u'), id('\\pi_B')], r: [id('g')] });
  m.reads = 'statement'; const stated = canonical(m).key;
  m.reads = 'definition';
  assert.notEqual(canonical(m).key, stated);
  const s = statement(m, { define: true });
  assert.deepEqual(s.free, ['C', 'A_times_B', 'B', 'A', 'pi_B', 'pi_A']);
  assert.match(s.mm0, /^def defined \(C A_times_B B A pi_B pi_A: set\)/);
  assert.equal(s.english[0].items.length, 6);
  assert.equal(s.english[1].head, 'This is defined to mean');
  assert.equal(s.english[1].items[0].text, 'for every $X$, $f$, $g$');
  // Saying something about a node that is there changes its file and nothing else.
  const node = makeNode(rootNode(), m, { ids: {}, cats: {}, n: 0 }, 'product');
  const step = { at: '', slug: 'product', model: node.model, vars: node.vars, n: node.n };
  const files = emptyTrie();
  for (const c of planSteps(files, [step]).changes) files.set(c.path, c.after);
  const again = planSteps(files, [{ ...step, info: { title: 'Product', category: 'Set', tags: ['limits', 'ump'] } }]);
  assert.equal(again.changes.length, 1);
  const after = JSON.parse(again.changes[0].after);
  assert.deepEqual(after.info, { title: 'Product', category: 'Set', tags: ['limits', 'ump'] });
  assert.equal(after.key, node.key);
  files.set(again.changes[0].path, again.changes[0].after);
  assert.deepEqual((await check(files)).errors, []);
  assert.match(requestText('x', again, files, false, 'https://x.github.io/Q/'), /title “Product”, category “Set”, tags limits, ump/);
  assert.equal(planSteps(files, [step]).changes.length, 0, 'a step that says nothing leaves what was said');
  assert.throws(() => tidyInfo({ tags: ['<b>'] })); assert.throws(() => tidyInfo({ title: 'x'.repeat(121) }));
  assert.equal(tidyInfo({ title: '' }), null);
});

test('the page says a step in few words, and the node keeps all of them', async () => {
  const { stepText } = await import('../assets/js/db/node.js');
  const model = (cells, extra = {}) => ({ version: 1, title: '', categories: ['C'], current: 'C', cells: Object.fromEntries(cells.map((c) => [c.id, { cat: 'C', ...c }])), next: 9, equations: [], functors: [], log: [], ...extra });
  const X = { id: 1, kind: 'object', label: 'X', x: 0, y: 0 }, Y = { id: 2, kind: 'object', label: 'Y', x: 1, y: 0 }, f = { id: 3, kind: 'arrow', label: 'f', src: 1, tgt: 2 };
  const epic = { ...f, options: [0, { style: { head: { name: 'epi' } } }] }, prev = { ids: {}, cats: {}, n: 0 }, root = rootNode();
  const node = (parent, m, from) => makeNode(parent, m, from ? varsIn(parent, from) : prev, 'step');
  const plain = model([X, Y, f]), a = node(root, plain), b = node(a, model([X, Y, epic]), plain);
  const says = (parent, n) => stepText(parent, n).brief;
  assert.deepEqual(says(root, a), [{ head: 'Suppose', items: ['$f : X \\to Y$ in $\\mathcal{C}$.'] }]);
  assert.equal(a.step.english[0].items.length, 4);
  assert.ok(!('brief' in a.step));
  assert.deepEqual(says(a, b), [{ head: 'Suppose', items: ['$f : X \\twoheadrightarrow Y$ is epic in $\\mathcal{C}$.'] }]);
  assert.deepEqual(says(root, node(root, model([X, Y, epic]))), says(a, b), 'drawn at once it says the same');
  assert.deepEqual(says(root, node(root, model([X]))), [{ head: 'Suppose', items: ['$X$ is an object of $\\mathcal{C}$.'] }]);
  assert.deepEqual(says(a, node(a, model([X]), plain)), [{ head: 'No longer supposed', items: ['$Y$ is an object of $\\mathcal{C}$.', '$f : X \\to Y$ in $\\mathcal{C}$.'] }]);
});

test('how a drawing was built is told step by step, also when it is read as a theorem', async () => {
  const { changeText } = await import('../assets/js/db/node.js');
  const O = (id, label) => ({ id, kind: 'object', cat: 'C', label, x: id, y: 0 }), A = (id, label, src, tgt, body) => ({ id, kind: 'arrow', cat: 'C', label, src, tgt, ...(body && { options: [0, { style: { body: { name: body } } }] }) });
  const model = (cells, extra) => ({ version: 1, title: '', categories: ['C'], current: 'C', cells: Object.fromEntries(cells.map((c) => [c.id, c])), next: 9, equations: [], functors: [], log: [], ...extra });
  const T = { reads: 'statement' }, base = [O(1, 'X'), O(2, 'Y'), O(3, 'Z'), A(4, 'f', 1, 2), A(5, 'g', 2, 3)], eq = { equations: [{ l: [4, 5], r: [6] }] };
  const drawings = [model(base), model(base, T), model([...base, A(6, 'h', 1, 3)], T), model([...base, A(6, 'h', 1, 3)], { ...T, ...eq }), model([...base, A(6, 'h', 1, 3, 'dashed')], { ...T, ...eq }), model([...base, A(6, 'h', 1, 3, 'dashed')], T)];
  const nodes = [rootNode()], told = [];
  drawings.forEach((m, i) => { const up = nodes.at(-1); nodes.push(makeNode(up, m, i ? varsIn(up, drawings[i - 1]) : { ids: {}, cats: {}, n: 0 }, 'step')); told.push(changeText(up, nodes.at(-1))); });
  assert.deepEqual(told[0], ['$f : X \\to Y$ in $\\mathcal{C}$.', '$g : Y \\to Z$ in $\\mathcal{C}$.']);
  assert.deepEqual(told[1], [], 'another reading is no step in building it');
  assert.deepEqual(told[2], ['$h : X \\to Z$ in $\\mathcal{C}$.']);
  assert.match(told[3].join(), /^\$(h = g \\circ f|g \\circ f = h)\$\.$/);
  assert.ok(told[4].includes('$h : X \\to Z$ is dashed.'));
  assert.ok(!told[4].some((x) => /\$h : X/.test(x) && /No longer/.test(x)));
  assert.deepEqual(told[5], ['The diagram need not commute.']);
});

test('two things with one name are one thing, and nothing is said twice', async () => {
  const { statement } = await import('../assets/js/proof/statement.js');
  const S = (key, label, source, target, body) => ({ ...A(key, label, source, target, [0, { style: { body: { name: body } } }]), dashed: body === 'dashed' });
  const right = (x = 'X', dashed = 'f') => {
    const m = drawn([O(1, 'X'), O(2, x, 0, 1), O(3, 'Y', 1, 1), S(4, '1_X', 1, 2, 'dotted'), A(5, 'f', 2, 3), S(6, dashed, 1, 3, 'dashed')]);
    m.equations.push({ l: [4, 5], r: [6] }); m.reads = 'statement';
    return m;
  };
  const m = right(), s = statement(m);
  assert.deepEqual(s.free, ['C', 'X']);
  assert.match(s.mm0, /\$ im \(an \(cat C\) \(obj X C\)\) \(ex f_1_X \(an \(hom f_1_X X X C\) \(al Y \(al f \(im \(an \(obj Y C\) \(hom f X Y C\)\) \(eq /);
  assert.deepEqual(s.english[0].items, ['$\\mathcal{C}$ is a category.', '$X$ is an object of $\\mathcal{C}$.']);
  assert.deepEqual(s.brief[0], { head: 'Given', items: ['a category $\\mathcal{C}$', 'an object $X$ of $\\mathcal{C}$'] });
  assert.equal(s.brief[1].items[0].text, 'there is $1_X : X \\to X$ such that');
  assert.match(s.brief[1].items[0].items.join('|'), /^for every object \$Y\$ and \$f : X \\to Y\$, \$(f \\circ 1_X = f|f = f \\circ 1_X)\$\.$/);
  // It is another state than the same drawing with other names, and renaming both alike changes nothing.
  assert.notEqual(canonical(m).key, canonical(right('W')).key);
  assert.notEqual(canonical(m).key, canonical(right('X', 'h')).key);
  const other = right(); for (const c of Object.values(other.cells)) c.label = { X: 'P', Y: 'Q', f: 'k', '1_X': 'e' }[c.label];
  assert.equal(canonical(m).key, canonical(other).key);
  const node = makeNode(rootNode(), m, { ids: {}, cats: {}, n: 0 }, 'right_identity');
  checkNode(rootNode(), node);
  // In a proof, a dashed arrow named like the solid one that shows it exists is still its own.
  const p = drawn([O(1, 'X'), O(2, 'Y', 1), A(3, 'u', 1, 2), S(4, '\\exists! u', 1, 2, 'dashed')]);
  const { derive } = await import('../assets/js/proof/session.js');
  assert.notEqual(derive(p).info.get(3).term.v, derive(p).info.get(4).term.v);
});
