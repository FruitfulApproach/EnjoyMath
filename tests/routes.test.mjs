import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPath, toRoute } from '../assets/js/routes.js';

test('every page has a clean address, and it leads back', () => {
  for (const [r, p] of [['#/', ''], ['#/rules', 'rules/'], ['#/rules/snake-lemma', 'rules/snake-lemma/'], ['#/chases/a/b', 'chases/a/b/'], ['#/read/reference/x@0123456789ab', 'read/reference/x/#s-0123456789ab'], ['#/tags/3x3-lemma', 'tags/3x3-lemma/']]) {
    assert.equal(toPath(r), p);
    const [path, hash] = p.split('#');
    assert.equal(toRoute(path, hash ? `#${hash}` : ''), r);
  }
  for (const r of ['#/new', '#/edit/reference/x', '#/prove/x', '#/proposal/3', '#/rules/../x', '#main', 'https://x.y/', '#/graph/set']) assert.equal(toPath(r), null);
  assert.equal(toRoute('rules/x/', '#/new'), '#/new');
});
test('pages for search engines: complete, distinct, linked and safe', async (t) => {
  let made;
  try { made = await import('../tools/prerender.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; return t.skip('run “npm install” first'); }
  const site = 'https://a.github.io/HomeyMath/', pages = made.render(site), shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const seen = new Map(), list = (d) => JSON.parse(readFileSync(new URL(`../${d}/index.json`, import.meta.url)));
  for (const r of list('rule_db')) assert.ok(pages.has(`rules/${r.slug}/`));
  for (const [path, p] of pages) {
    const html = made.document(shell, site, path, p), main = p.main;
    assert.equal(main.match(/<h1[ >]/g)?.length, 1, `${path}: one heading`);
    assert.ok(!/<script|<iframe|javascript:|\son\w+=/i.test(main), `${path}: safe`);
    for (const [, h] of main.matchAll(/href="\/HomeyMath\/([^"#]*)/g)) assert.ok(pages.has(h), `${path} links to ${h}`);
    assert.equal(p.quiet, html.includes('content="noindex"')); assert.equal(!p.quiet, html.includes(`<link rel="canonical" href="${new URL(path, site).href}">`));
    if (p.quiet) continue;
    assert.ok(!seen.has(p.title), `${path} and ${seen.get(p.title)} have the same title`); seen.set(p.title, path);
    assert.ok(p.description.length >= 40 && p.description.length <= 165 && !/[\\$]/.test(p.description), `${path}: ${p.description}`);
    JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)?.[1] ?? '{}');
  }
  const map = made.sitemap(site, pages);
  assert.equal(map.match(/<url>/g).length, seen.size);
});
test('the list of changed pages for search engines', async () => {
  const { keyFor, recent } = await import('../tools/indexnow.mjs');
  const xml = '<url><loc>https://a.io/x/?a=1&amp;b=2</loc><lastmod>2026-01-02</lastmod></url>\n<url><loc>https://a.io/y/</loc></url>\n<url><loc>https://a.io/z/</loc><lastmod>2025-12-31</lastmod></url>';
  assert.deepEqual(recent(xml, '2026-01-01'), ['https://a.io/x/?a=1&b=2', 'https://a.io/y/']);
  assert.match(keyFor('https://a.io/'), /^[0-9a-f]{32}$/);
});
