import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildIssue, parseIssue, missingExercises } from '../assets/js/format.js';
import { plan, apply, verdict, requestText, siteUrl, liveRoute, codeOf, credit, Refusal } from '../tools/proposals.mjs';
import { metaOf } from '../assets/js/categories.js';
import { statements, statementKey, tagWords } from '../assets/js/tags.js';
import { plan as planFiles } from '../assets/js/plan.js';
import { indexes } from '../assets/js/site.js';
import { snapshot } from '../tools/build-index.mjs';
import { about, changes } from '../tools/build-info.mjs';
import { embedCode, fromUrl } from '../assets/js/qjson.js';

const root = mkdtempSync(join(tmpdir(), 'site-'));
const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, encoding: 'utf8' });
const page = 'content/reference/a.md';
const text = '---\ntitle: A\n---\n\nFirst $x$.\n\n::: theorem T\nTrue.\n:::\n\nMiddle.\n\nLast.\n';
mkdirSync(join(root, 'content/reference'), { recursive: true }); mkdirSync(join(root, 'cd_db')); for (const d of ['cat_db', 'fct_db', 'rule_db']) mkdirSync(join(root, d));
writeFileSync(join(root, 'cat_db/any.json'), JSON.stringify({ name: 'C', structure: 'category', description: 'x' }));
writeFileSync(join(root, page), text);
git('init', '-q'); git('add', '.'); git('commit', '-qm', 'x');
const base = git('rev-parse', `HEAD:${page}`).trim();
const trip = (meta, blocks, note) => parseIssue(buildIssue(meta, blocks, note).body.replaceAll('\n', '\r\n'));
const square = [0, 4, [0, 0, 'A'], [1, 0], [0, 1], [1, 1], [0, 1, 'f'], [0, 2], [1, 3], [2, 3]];

test('issues survive the round trip, code fences included', () => {
  const body = 'a\n````\n```js\nx\n```\n````\n$y$';
  const p = trip({ action: 'new-page', path: page }, { page: body }, '```markdown page\nfake\n```');
  assert.equal(p.blocks.page, body);
  assert.equal(parseIssue('Just a question'), null);
});
test('edits one passage and refuses a stale one', () => {
  const [c] = plan(root, trip({ action: 'edit-block', path: page }, { original: 'First $x$.', replacement: 'First $&$1 $y$.' }));
  assert.ok(c.after.includes('First $&$1 $y$.'));
  assert.throws(() => plan(root, trip({ action: 'edit-block', path: page }, { original: 'Gone', replacement: '' })), Refusal);
});
test('stays inside content/ and cd_db/', () => {
  for (const path of ['../x.md', 'content/reference/../../.github/x.md', '.github/workflows/pages.yml', 'content/reference/a.md\n', 'config.js', null])
    assert.throws(() => plan(root, { meta: { action: 'new-page', path }, blocks: { page: 'x' } }), Refusal);
  for (const path of ['cd_db/../config.js', 'cd_db/n1m0/index.json', 'cd_db/n1m0/../../x.json'])
    assert.throws(() => plan(root, { meta: { action: 'delete-diagram', path }, blocks: {} }), Refusal);
});
test('files a diagram under its own shape, then deletes it', () => {
  const add = trip({ action: 'add-diagram', name: 'My Square!', commutes: true, categories: ['any'] }, { diagram: JSON.stringify(square) });
  const c = plan(root, add);
  assert.equal(c[0].path, 'cd_db/n4m4_0-1.2_1-3_2-3/my-square.json');
  apply(root, c);
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'cd_db/n4m4_0-1.2_1-3_2-3/index.json'))), [{ file: 'my-square.json', name: 'My Square!', commutes: true, categories: ['any'] }]);
  assert.throws(() => plan(root, add), Refusal);
  apply(root, plan(root, trip({ action: 'delete-diagram', path: c[0].path }, {})));
  assert.ok(!existsSync(join(root, 'cd_db/n4m4_0-1.2_1-3_2-3')));
  assert.throws(() => plan(root, trip({ action: 'add-diagram', name: 'x' }, { diagram: '[0,1,[0,0],[0,9]]' })), Refusal);
});
test('merges a page edit with later changes, and refuses a clash', () => {
  const propose = (from, to) => trip({ action: 'edit-page', path: page, base }, { page: text.replace(from, to).trimEnd() });
  writeFileSync(join(root, page), text.replace('Last.', 'Last, revised.'));
  const [c] = plan(root, propose('First', 'Opening'));
  assert.ok(c.after.includes('Opening') && c.after.includes('Last, revised.'));
  assert.throws(() => plan(root, propose('Last.', 'Final.')), Refusal);
  writeFileSync(join(root, page), text);
});
test('reads the owner’s reply', () => {
  for (const s of ['okay', 'Ok!', 'approve', 'Yes.', 'okay\n\nOn Tue, GitHub wrote:\n> no']) assert.ok(verdict(s).yes, s);
  assert.equal(verdict('okay 1a2b3c4d').code, '1a2b3c4d');
  for (const s of ['okay but change the title', 'not okay', 'looks odd', '']) assert.ok(!verdict(s).yes, s);
  assert.ok(verdict('no').no);
});
test('the request shows the diff, the owner and missing exercises', () => {
  const { body } = buildIssue({ action: 'edit-block', path: page }, { original: 'Middle.', replacement: 'Centre.' });
  const out = requestText('me', body, plan(root, parseIssue(body)), parseIssue(body), true);
  for (const s of ['@me', '-Middle.', '+Centre.', 'theorem “T”', `okay ${codeOf(body)}`]) assert.ok(out.includes(s), s);
  assert.deepEqual(missingExercises('::: lemma\nx\n:::\n\n::: exercise\ny\n:::\n'), []);
});
test('embed code round-trips', () => assert.deepEqual(fromUrl(embedCode(square)), square));
test('categories and badges', () => {
  
  writeFileSync(join(root, 'cat_db/any.json'), JSON.stringify({ name: 'C', structure: 'category', description: 'x' }));
  const cat = (c) => plan(root, trip({ action: 'add-category', name: c.name }, { category: JSON.stringify(c) }));
  const A = { name: '$\\mathcal{A}$', size: 'large', structure: 'abelian category', description: 'Mine.', builtin: true };
  const [c] = cat(A);
  assert.equal(c.path, 'cat_db/a.json');
  assert.deepEqual(JSON.parse(c.after), { name: '\\mathcal{A}', size: 'large', structure: 'abelian category', description: 'Mine.' });
  apply(root, [c]);
  assert.equal(cat(A)[0].path, 'cat_db/abelian-category-a.json');
  for (const bad of [{ ...A, structure: 'zoo' }, { ...A, name: '' }, { ...A, description: '' }]) assert.throws(() => cat(bad), Refusal);
  const add = (meta) => plan(root, trip({ action: 'add-diagram', name: 'sq', ...meta }, { diagram: JSON.stringify(square) }));
  for (const bad of [{}, { commutes: true, categories: [] }, { commutes: 'yes', categories: ['a'] }, { commutes: true, categories: ['nope'] }, { commutes: true, categories: ['../config'] }]) assert.throws(() => add(bad), Refusal);
  const [d, side] = add({ commutes: false, categories: ['a', 'any'] });
  apply(root, [d, side]);
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'cd_db/n4m4_0-1.2_1-3_2-3/index.json'))), [{ file: 'sq.json', name: 'sq', commutes: false, categories: ['a', 'any'] }]);
  const [e] = plan(root, trip({ action: 'edit-diagram', path: d.path, commutes: true, categories: ['any'] }, {}));
  assert.equal(e.after, '{"name":"sq","commutes":true,"categories":["any"]}\n');
  assert.throws(() => plan(root, trip({ action: 'delete-diagram', path: side.path }, {})), Refusal);
  apply(root, plan(root, trip({ action: 'delete-diagram', path: d.path }, {})));
  assert.ok(!existsSync(join(root, 'cd_db/n4m4_0-1.2_1-3_2-3')));
});
test('badge attributes round-trip through the embed code', () => {
  assert.deepEqual(metaOf(embedCode(square, { commutes: false, category: 'r-mod' })), { commutes: false, category: 'r-mod' });
  assert.deepEqual(metaOf('<iframe class="quiver-embed" src="x">'), { commutes: true, category: 'any' });
});
test('functors and rules go through approval too', () => {
  const F = { name: 'Doubling', notation: '. \\times .', domain: 'any', codomain: 'any', variance: 'covariant', description: 'x', builtin: true };
  const fun = (f) => plan(root, trip({ action: 'add-functor', name: f.name }, { functor: JSON.stringify(f) }));
  const [f] = fun(F);
  assert.equal(f.path, 'fct_db/doubling.json');
  assert.equal(JSON.parse(f.after).builtin, undefined);
  for (const bad of [{ ...F, domain: 'nope' }, { ...F, variance: 'both' }, { ...F, codomain: '../x' }, { ...F, name: '!!' }]) assert.throws(() => fun(bad), Refusal);
  apply(root, [f]);
  assert.throws(() => fun(F), Refusal);

  const R = { title: 'Swap', steps: [{ diagram: square, commutes: true, category: 'any' }, { diagram: square, commutes: false, category: 'any' }] };
  const rule = (meta, r) => plan(root, trip({ name: 'Swap', ...meta }, r ? { rule: JSON.stringify(r) } : {}));
  const [a] = rule({ action: 'add-rule' }, R);
  assert.equal(a.path, 'rule_db/swap.json');
  assert.deepEqual(JSON.parse(a.after), R);
  apply(root, [a]);
  assert.throws(() => rule({ action: 'add-rule' }, R), Refusal);
  assert.throws(() => rule({ action: 'add-rule' }, { ...R, title: 'Other', steps: [] }), Refusal);
  const edit = { action: 'edit-rule', path: a.path };
  assert.throws(() => rule({ ...edit, base: '0'.repeat(40) }, R), Refusal);
  const base = execFileSync('git', ['hash-object', a.path], { cwd: root, encoding: 'utf8' }).trim();
  apply(root, rule({ ...edit, base }, { ...R, description: 'New.' }));
  assert.match(readFileSync(join(root, a.path), 'utf8'), /New\./);
  const cite = (c, path = a.path) => plan(root, trip({ action: 'add-citation', path, name: 'Swap' }, { citation: JSON.stringify(c) }));
  apply(root, cite({ text: 'A. Author, A Book', where: 'Lemma 2' }));
  assert.deepEqual(JSON.parse(readFileSync(join(root, a.path), 'utf8')).citations, [{ text: 'A. Author, A Book', where: 'Lemma 2' }]);
  for (const bad of [{ text: 'A. Author, A Book', where: 'Lemma 2' }, { source: 'nowhere' }, { text: '' }, { text: 'x', url: 'javascript:alert(1)' }]) assert.throws(() => cite(bad), Refusal);
  assert.throws(() => cite({ text: 'x' }, 'config.js'), Refusal);
  assert.throws(() => rule({ action: 'delete-rule', path: 'rule_db/../config.json' }), Refusal);
  apply(root, rule({ action: 'delete-rule', path: a.path }));
  assert.ok(!existsSync(join(root, a.path)));
});
test('issues carry links a person can open', () => {
  const { body } = buildIssue({ action: 'add-diagram', name: 'S' }, { diagram: JSON.stringify(square) });
  assert.deepEqual(fromUrl(body.match(/\[View the diagram\]\(([^)]+)\)/)[1]), square);
  assert.deepEqual(JSON.parse(parseIssue(body).blocks.diagram), square);
  const view = `${siteUrl('Me/QuiverDC')}#/proposal/7`;
  assert.equal(view, 'https://me.github.io/QuiverDC/#/proposal/7');
  const b = buildIssue({ action: 'new-page', path: 'content/remarks/n.md' }, { page: 'Hi.' }).body;
  const out = requestText('me', b, plan(root, parseIssue(b)), parseIssue(b), false, view);
  assert.match(out, /^<!-- quiverdc [0-9a-f]{8} -->\n### \[View it rendered\]/);
  assert.equal(liveRoute(plan(root, parseIssue(b))), '#/read/remarks/n');
});
test('the rules list knows which rules have a proof', async () => {
  const { readdirSync, readFileSync } = await import('node:fs');
  const step = { diagram: [0, 1, [0, 0, 'A']], commutes: true, category: 'any' };
  writeFileSync(join(root, 'rule_db/with.json'), JSON.stringify({ title: 'With', proof: '::: exercise\nDo it.\n:::', steps: [step] }));
  writeFileSync(join(root, 'rule_db/without.json'), JSON.stringify({ title: 'Without', steps: [step] }));
  apply(root, []);
  const list = JSON.parse(readFileSync(join(root, 'rule_db/index.json'), 'utf8'));
  assert.equal(list.find((r) => r.slug === 'with').proof, true);
  assert.equal(list.find((r) => r.slug === 'without').proof, undefined);
});
test('diagram chases are stored under their rule, credited, and go with it', () => {
  const s = (label) => ({ diagram: [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, label]], commutes: true, category: 'any' });
  apply(root, plan(root, trip({ action: 'add-rule', name: 'Goal' }, { rule: JSON.stringify({ title: 'Goal', steps: [s('f'), s('g')] }) })));
  const C = { rule: 'goal', title: 'My proof', steps: [{ ...s('f'), by: { given: 0 } }, { ...s('g'), by: { note: 'Why?' } }] };
  const add = (c) => plan(root, trip({ action: 'add-chase', name: 'Goal' }, { chase: JSON.stringify(c) }));
  const who = { login: 'ada-l', issue: 9, date: '2026-12-23' }, credits = () => JSON.parse(readFileSync(join(root, 'credits.json'), 'utf8'));
  const one = add(C); apply(root, one); credit(root, one, who);
  assert.equal(one[0].path, 'chase_db/goal/my-proof.json');
  assert.equal(liveRoute(one), '#/chases/goal/my-proof');
  assert.deepEqual(credits()[one[0].path], [who]);
  assert.equal(add(C)[0].path, 'chase_db/goal/my-proof-2.json');
  const [row] = JSON.parse(readFileSync(join(root, 'chase_db/index.json'), 'utf8'));
  assert.deepEqual([row.finished, row.hand, row.length], [true, 1, 2]);
  assert.equal(JSON.parse(readFileSync(join(root, 'rule_db/index.json'), 'utf8')).find((r) => r.slug === 'goal').chases, 1);
  for (const bad of [{ ...C, rule: 'nope' }, { ...C, rule: '../x' }, { ...C, steps: [] }, { ...C, title: '!!' }, { ...C, rule: 'index' }]) assert.throws(() => add(bad), Refusal);
  const base = execFileSync('git', ['hash-object', one[0].path], { cwd: root, encoding: 'utf8' }).trim();
  const edit = plan(root, trip({ action: 'edit-chase', path: one[0].path, name: 'x', base }, { chase: JSON.stringify({ ...C, description: 'New' }) }));
  apply(root, edit); credit(root, edit, { ...who, login: 'bob' }); credit(root, edit, { ...who, login: 'evil](x)' });
  assert.deepEqual(credits()[one[0].path].map((c) => [c.login, !!c.edit]), [['ada-l', false], ['bob', true]]);
  assert.throws(() => plan(root, trip({ action: 'edit-chase', path: one[0].path, name: 'x', base }, { chase: JSON.stringify(C) })), Refusal);
  const gone = plan(root, trip({ action: 'delete-rule', path: 'rule_db/goal.json', name: 'Goal' }));
  assert.equal(gone.length, 2);
  apply(root, gone); credit(root, gone, who);
  assert.deepEqual(credits(), {});
});
test('every credit names a file that exists, and edits keep the first author', () => {
  const all = JSON.parse(readFileSync(new URL('../credits.json', import.meta.url), 'utf8'));
  for (const p of Object.keys(all)) assert.ok(existsSync(new URL(`../${p}`, import.meta.url)), p);
  writeFileSync(join(root, 'credits.json'), JSON.stringify({ 'rule_db/x.json': [{ author: 'claude', date: '2026-12-23' }] }));
  credit(root, [{ path: 'rule_db/x.json', before: 'a', after: 'b' }], { login: 'bob', issue: 3, date: '2026-12-24' });
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'credits.json'), 'utf8'))['rule_db/x.json'].map((c) => c.author ?? c.login), ['claude', 'bob']);
});
test('tags: new ones, and tagging rules, proofs, diagrams, pages and statements', () => {
  const has = (p) => readFileSync(join(root, p), 'utf8'), ask = (meta, blocks) => plan(root, trip(meta, blocks)), list = () => JSON.parse(has('tags.json'));
  const fresh = (t) => ask({ action: 'add-tag', name: 'x' }, { tag: JSON.stringify(t) });
  const made = fresh({ name: 'Galois theory', description: 'Fields and groups.' });
  assert.equal(made[0].path, 'tag_db/galois-theory.json'); assert.equal(liveRoute(made), '#/tags/galois-theory');
  apply(root, made);
  assert.deepEqual(list().filter((t) => t.tag === 'galois theory').map((t) => [t.name, t.count]), [['Galois theory', 0]]);
  for (const t of [{ name: 'galois Theory' }, { name: 'galois-theory' }, { name: 'x' }, { name: '<b>' }, { name: '../x' }, { name: 'ok', description: 'a\nb' }]) assert.throws(() => fresh(t), Refusal);

  assert.deepEqual(statements('```\n::: theorem A\nx\n:::\n```\n\n::: theorem B\n```\ncode\n```\n:::\n').map((s) => [s.name, s.key]), [['B', statementKey('theorem', 'B', '```\ncode\n```')]]);
  const src = '---\ntitle: P\ntopic: T\n---\n\n::: theorem Big *one*\nTrue $x$.\n:::\n\n::: definition\nA thing.\n:::\n', path = 'content/reference/p.md';
  const [th, df] = statements(src);
  writeFileSync(join(root, path), src);
  apply(root, ask({ action: 'edit-tags', path, name: 'P', add: ['group theory'] }));
  assert.match(has(path), /^---\ntitle: P\ntopic: T\ntags: group theory\n---\n\n:::/);
  assert.equal(JSON.parse(has('tag_db/group-theory.json')).name, 'group theory'); // first use makes the tag
  apply(root, ask({ action: 'edit-tags', path, name: 'T', statement: 'theorem', key: th.key, add: ['Galois theory', 'Abelian groups'] }));
  apply(root, ask({ action: 'edit-tags', path, name: 'D', statement: 'definition', key: df.key, add: ['group theory'] }));
  assert.match(has(path), /^::: theorem Big \*one\* \{tags: galois theory, abelian groups\}$/m); assert.match(has(path), /^::: definition \{tags: group theory\}$/m);
  assert.deepEqual(statements(has(path)).map((s) => s.key), [th.key, df.key]); // tags are not part of what it says
  assert.deepEqual(missingExercises(has(path)), ['theorem “Big *one*”']);
  assert.deepEqual(JSON.parse(has('content/index.json')).find((p) => p.path === path).statements.map((s) => s.tags.length), [2, 1]);
  apply(root, ask({ action: 'edit-tags', path, name: 'T', statement: 'theorem', key: th.key, remove: ['galois theory', 'abelian groups'] }));
  apply(root, ask({ action: 'edit-tags', path, name: 'D', statement: 'definition', key: df.key, remove: ['group theory'] }));
  apply(root, ask({ action: 'edit-tags', path, name: 'P', remove: ['group theory'] }));
  assert.equal(has(path), src);
  assert.throws(() => ask({ action: 'edit-tags', path, name: 'T', statement: 'theorem', key: '0'.repeat(12), add: ['sheaves'] }), Refusal);

  apply(root, ask({ action: 'add-diagram', name: 'Tagged', commutes: true, categories: ['any'] }, { diagram: JSON.stringify(square) }));
  const d = JSON.parse(has('cd_db/index.json')).flatMap((s) => s.files.map((f) => `cd_db/${s.key}/${f.file}`)).find((p) => p.endsWith('/tagged.json'));
  apply(root, ask({ action: 'edit-tags', path: d, name: 'Tagged', add: ['group theory'] }));
  apply(root, ask({ action: 'edit-diagram', path: d, commutes: false, categories: ['any'] })); // badges and tags don't disturb each other
  assert.deepEqual(JSON.parse(has(d.replace('.json', '.meta.json'))), { name: 'Tagged', commutes: false, categories: ['any'], tags: ['group theory'] });
  assert.equal(list().find((t) => t.tag === 'group theory').diagrams, 1);

  const R = { title: 'Tagged rule', steps: [{ diagram: square, commutes: true, category: 'any' }, { diagram: square, commutes: false, category: 'any' }] };
  apply(root, ask({ action: 'add-rule', name: 'x' }, { rule: JSON.stringify(R) }));
  apply(root, ask({ action: 'add-chase', name: 'x' }, { chase: JSON.stringify({ rule: 'tagged-rule', title: 'Look', steps: [{ ...R.steps[0], by: { given: 0 } }] }) }));
  apply(root, ask({ action: 'edit-tags', path: 'rule_db/tagged-rule.json', name: 'x', add: ['group theory'] }));
  apply(root, ask({ action: 'edit-tags', path: 'chase_db/tagged-rule/look.json', name: 'x', add: ['sheaves'] }));
  assert.deepEqual([list().find((t) => t.tag === 'group theory').rules, list().find((t) => t.tag === 'sheaves').proofs, JSON.parse(has('chase_db/index.json'))[0].tags], [1, 1, ['sheaves']]);
  for (const bad of [{ path: 'config.js' }, { path: 'rule_db/index.json' }, { path: 'cd_db/../config.json' }, { path: 'rule_db/tagged-rule.json', add: ['group theory'] }, { path: 'rule_db/tagged-rule.json', add: 'abc' }, { path: 'rule_db/tagged-rule.json', add: ['a{b}'] }, { path: 'rule_db/tagged-rule.json', add: [...'abcdefgh'].map((x) => `t${x}`) }])
    assert.throws(() => ask({ action: 'edit-tags', name: 'x', add: ['sheaves'], ...bad }), Refusal);
});

test('a diagram is redrawn and renamed where it is, and keeps its tags and credit', () => {
  const ask = (meta, blocks = {}) => plan(root, trip(meta, blocks)), blob = (p) => git('hash-object', p).trim(), own = { login: 'ann', issue: 1, date: '2026-01-01' };
  const add = ask({ action: 'add-diagram', name: 'Édit me & <co>', commutes: true, categories: ['any'] }, { diagram: JSON.stringify(square) }), path = add[0].path;
  apply(root, add); credit(root, add, own);
  assert.equal(JSON.parse(add[1].after).name, 'Édit me & <co>');
  apply(root, ask({ action: 'edit-tags', path, name: 'x', add: ['group theory'], remove: [] }));
  const relabelled = structuredClone(square); relabelled[6][2] = 'g';
  assert.throws(() => ask({ action: 'edit-diagram', path, base: '0'.repeat(40), commutes: true, categories: ['any'] }, { diagram: JSON.stringify(relabelled) }), Refusal);
  const same = ask({ action: 'edit-diagram', path, name: 'Better name', base: blob(path), commutes: true, categories: ['any'] }, { diagram: JSON.stringify(relabelled) });
  assert.deepEqual(same.map((c) => c.path), [path, path.replace('.json', '.meta.json')]);
  apply(root, same);
  assert.deepEqual(JSON.parse(same[1].after), { name: 'Better name', commutes: true, categories: ['any'], tags: ['group theory'] });
  assert.equal(JSON.parse(ask({ action: 'edit-diagram', path, commutes: false, categories: ['any'] })[0].after).name, 'Better name', 'changing badges keeps the name');
  const longer = [0, 2, [0, 0, 'A'], [1, 0, 'B'], [0, 1, 'f']];
  const moved = ask({ action: 'edit-diagram', path, base: blob(path), commutes: true, categories: ['any'] }, { diagram: JSON.stringify(longer) });
  apply(root, moved); credit(root, moved, { login: 'bob', issue: 2, date: '2026-01-02' });
  assert.ok(!existsSync(join(root, path)) && existsSync(join(root, moved[0].path)));
  const credits = JSON.parse(readFileSync(join(root, 'credits.json'), 'utf8'));
  assert.deepEqual(credits[moved[0].path].map((c) => c.login), ['ann', 'bob']); assert.equal(credits[path], undefined);
  assert.deepEqual(JSON.parse(readFileSync(join(root, moved[1].path), 'utf8')).tags, ['group theory']);
  apply(root, ask({ action: 'delete-diagram', path: moved[0].path }));
});
test('names survive in embeds', () => {
  const name = 'A "square" & <more>';
  assert.equal(metaOf(embedCode(square, { commutes: true, category: 'any', name })).name, name);
  assert.ok(!('name' in metaOf(embedCode(square))));
});
test('badges and tags of a diagram change in one proposal', () => {
  const ask = (meta, blocks = {}) => plan(root, trip(meta, blocks)), has = (p) => readFileSync(join(root, p), 'utf8');
  const add = ask({ action: 'add-diagram', name: 'Both', commutes: true, categories: ['any'] }, { diagram: JSON.stringify(square) }); apply(root, add);
  const c = ask({ action: 'edit-diagram', path: add[0].path, name: 'Both', commutes: false, categories: ['any'], tags: ['Galois theory'] });
  apply(root, c);
  assert.deepEqual(JSON.parse(has(add[1].path)), { name: 'Both', commutes: false, categories: ['any'], tags: ['galois theory'] });
  assert.equal(JSON.parse(has('tag_db/galois-theory.json')).name, 'Galois theory');
  assert.equal(JSON.parse(ask({ action: 'edit-diagram', path: add[0].path, commutes: true, categories: ['any'], tags: [] })[0].after).tags, undefined);
  assert.throws(() => ask({ action: 'edit-diagram', path: add[0].path, commutes: true, categories: ['any'], tags: 'x' }), Refusal);
  apply(root, ask({ action: 'delete-diagram', path: add[0].path }));
});
test('a comment can be about a proof or a step of it, and changes nothing', () => {
  const p = parseIssue(buildIssue({ action: 'comment', path: 'chase_db/r/p.json', name: 'My proof', about: 'Step 3' }, { diagram: JSON.stringify(square) }, 'Why?').body);
  assert.deepEqual(plan(root, p), []);
  assert.equal(buildIssue(p.meta, {}, 'x').title, 'Comment on “My proof”: step 3');
  assert.match(requestText('me', 'x', [], p, false), /comment on `chase_db/);
});
test('categories and functors can be edited where they are', () => {
  const blob = (p) => git('hash-object', p).trim(), C = { name: 'D', size: '', structure: 'category', description: 'Things.' }, path = 'cat_db/edited.json';
  writeFileSync(join(root, path), JSON.stringify({ ...C, builtin: true, popular: 3 }, null, 1) + '\n');
  const ask = (meta, blocks) => plan(root, trip(meta, blocks)), next = { ...C, description: 'Better.' };
  const [c] = ask({ action: 'edit-category', path, name: 'D', base: blob(path) }, { category: JSON.stringify(next) });
  assert.deepEqual(JSON.parse(c.after), { ...next, builtin: true, popular: 3 });
  assert.equal(liveRoute([c]), '#/categories/edited');
  assert.throws(() => ask({ action: 'edit-category', path, base: 'x' }, { category: JSON.stringify(next) }), Refusal);
  assert.throws(() => ask({ action: 'edit-category', path: 'cat_db/index.json' }, { category: JSON.stringify(next) }), Refusal);
  assert.throws(() => ask({ action: 'edit-functor', path, base: blob(path) }, { functor: '{}' }), Refusal);
});
test('a remark can be about a place that exists, and follows a diagram that moves', () => {
  const ask = (meta, blocks = {}) => plan(root, trip(meta, blocks)), page = (about) => `---\ntitle: R\nabout: ${about}\n---\n\nHm.`, blob = (p) => git('hash-object', p).trim();
  const add = ask({ action: 'add-diagram', name: 'Remarked', commutes: true, categories: ['any'] }, { diagram: JSON.stringify(square) }), at = add[0].path; apply(root, add);
  apply(root, ask({ action: 'new-page', path: 'content/remarks/r.md' }, { page: page(at) }));
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'content/index.json'), 'utf8')).find((p) => p.path.endsWith('/r.md')).about, [at]);
  for (const bad of ['rule_db/nope.json', '../x', 'cat_db/any.json@2', 'config.js']) assert.throws(() => ask({ action: 'new-page', path: 'content/remarks/s.md' }, { page: page(bad) }), Refusal, bad);
  const moved = ask({ action: 'edit-diagram', path: at, base: blob(at), commutes: true, categories: ['any'] }, { diagram: '[0,2,[0,0,"A"],[1,0,"B"],[0,1,"f"]]' });
  apply(root, moved);
  assert.match(readFileSync(join(root, 'content/remarks/r.md'), 'utf8'), new RegExp(`about: ${moved[0].path}`));
});
test('the remark on a topic can be edited, its name can not', () => {
  const path = 'tag_db/homology.json'; mkdirSync(join(root, 'tag_db'), { recursive: true }); writeFileSync(join(root, path), '{"name":"homology"}\n');
  const base = git('hash-object', path).trim(), t = JSON.parse(readFileSync(join(root, path), 'utf8'));
  const ask = (tag, b = base) => plan(root, trip({ action: 'edit-tag', path, name: t.name, base: b }, { tag: JSON.stringify(tag) }));
  assert.equal(JSON.parse(ask({ ...t, description: 'New words.' })[0].after).description, 'New words.');
  assert.throws(() => ask({ name: 'other' }), Refusal); assert.throws(() => ask(t, 'f'.repeat(40)), Refusal);
});
test('prose on reference pages stands in remarks', () => {
  for (const f of readdirSync(new URL('../content/reference/', import.meta.url))) {
    let src = readFileSync(new URL(`../content/reference/${f}`, import.meta.url), 'utf8').replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^```[\s\S]*?^```/gm, '');
    src = src.replace(/^(:{3,}) *\w[^\n]*\n[\s\S]*?\n\1 *$/gm, '').replace(/^(?:Before this|Next): .*$/gm, '').replace(/^---$/gm, '').trim();
    assert.equal(src, '', f);
  }
});
test('an adjunction needs two functors that go back and forth', () => {
  mkdirSync(join(root, 'adj_db'), { recursive: true });
  const f = (name, domain, codomain) => writeFileSync(join(root, `fct_db/${name}.json`), JSON.stringify({ name, notation: `${name.toUpperCase()}(.)`, domain, codomain, variance: 'covariant', description: 'x' }));
  writeFileSync(join(root, 'cat_db/other.json'), JSON.stringify({ name: 'O', structure: 'category', description: 'x' })); f('l', 'any', 'other'); f('r', 'other', 'any');
  const ask = (left, right) => plan(root, trip({ action: 'add-adjunction', name: 'L and R' }, { adjunction: JSON.stringify({ name: 'L and R', left, right, description: 'Words.' }) }));
  assert.throws(() => ask('l', 'l'), Refusal); assert.throws(() => ask('l', 'nope'), Refusal);
  const c = ask('l', 'r'); assert.equal(c[0].path, 'adj_db/l-and-r.json'); apply(root, c);
  assert.equal(JSON.parse(readFileSync(join(root, 'adj_db/index.json'), 'utf8'))[0].slug, 'l-and-r'); assert.equal(liveRoute(c), '#/adjunctions/l-and-r');
});

test('a tag has a title that can be edited and may hold mathematics; its name stays', () => {
  const has = (p) => JSON.parse(readFileSync(join(root, p), 'utf8')), ask = (meta, blocks) => plan(root, trip(meta, blocks)), sha = (p) => git('hash-object', '--no-filters', p).trim();
  const made = ask({ action: 'add-tag', name: 'x' }, { tag: JSON.stringify({ name: '$3\\times 3$ Lemma' }) });
  assert.equal(made[0].path, 'tag_db/3x3-lemma.json'); apply(root, made);
  assert.deepEqual(has(made[0].path), { name: '3x3 Lemma', title: '$3\\times 3$ Lemma' });
  const path = made[0].path, retitle = (title, base = sha(path)) => ask({ action: 'edit-tag', path, name: 'x', title, base }, { tag: JSON.stringify({ ...has(path), title }) });
  apply(root, retitle('The $3\\times 3$ lemma'));
  const t = has('tags.json').find((x) => x.tag === '3x3 lemma');
  assert.deepEqual([t.name, t.title], ['3x3 Lemma', 'The $3\\times 3$ lemma']); assert.equal(tagWords(t.title), 'The 3×3 lemma');
  for (const bad of ['one $ sign', '$$', 'x'.repeat(81)]) assert.throws(() => retitle(bad), Refusal);
  assert.throws(() => retitle('Other', '0'.repeat(40)), Refusal);
  // Tagging something with the title written out finds the tag that is there.
  assert.equal(ask({ action: 'edit-tags', path: page, name: 'A', add: ['$3\\times 3$ lemma'] }).length, 1);
});
test('the browser and the workflow agree on what a change does', () => {
  const files = snapshot(root), before = new Map(files), p = trip({ action: 'add-tag', name: 'x', id: '0123456789ab' }, { tag: '{"name":"Same everywhere"}' });
  const changes = planFiles(files, p, {});
  assert.deepEqual(changes, plan(root, p)); assert.deepEqual(files, before);
  for (const c of changes) files.set(c.path, c.after);
  apply(root, changes);
  for (const [path, text] of indexes(files).lists) assert.equal(readFileSync(join(root, path), 'utf8'), text, path);
  // Verdicts that are handed in are used as they are.
  const known = new Map(JSON.parse(readFileSync(join(root, 'chase_db/index.json'), 'utf8')).map((c) => [`chase_db/${c.rule}/${c.slug}.json`, c]));
  const again = indexes(files, (path) => { const { finished, reached, needs, hand, premises, length, rules, largest } = known.get(path); return { finished, reached, needs, hand, premises, length, rules, largest }; });
  assert.equal(again.lists.get('chase_db/index.json'), readFileSync(join(root, 'chase_db/index.json'), 'utf8'));
});
test('build.json says what was published, and which proposal it came from', () => {
  git('add', '-A'); git('commit', '-qm', 'Apply proposal #1\n\nProposal-Id: 0123456789ab\nCo-authored-by: a <a@b>');
  const [c] = changes(root, snapshot(root));
  assert.equal(c.id, '0123456789ab'); assert.ok(c.title && c.route.startsWith('#/'));
  assert.deepEqual(about(new Map([['tag_db/a.json', '{"name":"a","title":"$a$"}']]), ['tag_db/a.json', 'config.js']), { title: '$a$', route: '#/tags/a' });
});

test('an answer to a proposal is only a comment: its first line is what was written, and it is no proposal', () => {
  const { title, body } = buildIssue({ action: 'reply', issue: 7, id: '0123456789ab' }, {}, 'okay');
  assert.equal(title, 'Comment on proposal #7'); assert.deepEqual(verdict(body), { yes: true, code: undefined });
  assert.ok(body.includes('"id":"0123456789ab"')); assert.equal(parseIssue(body), null);
});
test('any page can be commented on', () => {
  const p = trip({ action: 'comment', path: 'rules/', name: 'Diagram rules', page: '#/rules' }, {}, 'More, please');
  assert.deepEqual(plan(root, p), []); assert.match(requestText('me', 'x', [], p, false), /comment on `rules\/`/);
});
