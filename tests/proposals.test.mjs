import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildIssue, parseIssue, missingExercises } from '../assets/js/format.js';
import { plan, apply, verdict, requestText, codeOf, Refusal } from '../tools/proposals.mjs';
import { embedCode, fromUrl } from '../assets/js/qjson.js';

const root = mkdtempSync(join(tmpdir(), 'site-'));
const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd: root, encoding: 'utf8' });
const page = 'content/reference/a.md';
const text = '---\ntitle: A\n---\n\nFirst $x$.\n\n::: theorem T\nTrue.\n:::\n\nMiddle.\n\nLast.\n';
mkdirSync(join(root, 'content/reference'), { recursive: true }); mkdirSync(join(root, 'cd_db'));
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
  const add = trip({ action: 'add-diagram', name: 'My Square!' }, { diagram: JSON.stringify(square) });
  const c = plan(root, add);
  assert.equal(c[0].path, 'cd_db/n4m4_0-1.2_1-3_2-3/my-square.json');
  apply(root, c);
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'cd_db/n4m4_0-1.2_1-3_2-3/index.json'))), ['my-square.json']);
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
