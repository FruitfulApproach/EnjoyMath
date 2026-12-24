// A static site cannot list a folder, so this writes the lists the site reads:
//   content/index.json, cat_db/index.json, fct_db/index.json, rule_db/index.json, chase_db/index.json, cd_db/index.json, and cd_db/<shape>/index.json
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { frontMatter, metaPath } from '../assets/js/format.js';
import { metaOf, named, validateCategory, DEFAULT, SLUG } from '../assets/js/categories.js';
import { validateFunctor } from '../assets/js/functors.js';
import { validateRule } from '../assets/js/rule.js';
import { validateTags, splitTags, validateTag, tagSlug, statements } from '../assets/js/tags.js';
import { validateChase, summary, CHASE_PATH } from '../assets/js/chase.js';
import { hasCycle } from '../assets/js/cycles.js';
import { canonicalKey } from '../assets/js/canon.js';
import { validate, fromUrl } from '../assets/js/qjson.js';
import { drawnDiagrams } from './drawn.mjs';
import { concrete } from '../assets/js/elements.js';
import { aboutText, parseAbout } from '../assets/js/about.js';
import { instances, mismatch, validateAdjunction } from '../assets/js/adjunctions.js';

// The first diagram on a page illustrates it in the contents.
const pick = (body) => { const tag = body.match(/<iframe class="quiver-embed"[^>]*>/)?.[0] ?? '', diagram = fromUrl(tag); return diagram ? { diagram, ...metaOf(tag) } : {}; };
// One entry per line: small to download, and easy for git to merge.
const lines = (file, list) => writeFileSync(file, list.length ? `[\n${list.map((x) => ` ${JSON.stringify(x)}`).join(',\n')}\n]\n` : '[]\n');
const write = (file, data) => writeFileSync(file, JSON.stringify(data, null, 1) + '\n');

// Statements with tags of their own, so a tag can lead to them.
const marked = (body) => { const list = statements(body).filter((s) => s.tags).map(({ kind, name, tags, key }) => ({ kind, name, tags, key })); return list.length ? { statements: list } : {}; };

// A remark says what it is about. Short ones are shown unfolded there.
const hung = (data, body) => {
  if (!data.about) return {};
  let list = [];
  try { list = parseAbout(data.about).map(aboutText); } catch { /* shown in the list of remarks only */ }
  return list.length ? { about: list, ...(body.length < 700 && { short: true }) } : {};
};

export function buildIndex(root) {
  const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []);
  const pages = walk('content').sort().map((path) => {
    const { data, body } = frontMatter(readFileSync(join(root, path), 'utf8'));
    return { path, title: data.title ?? path.split('/').pop().replace(/\.md$/, ''), ...(data.date && { date: data.date }), ...(data.summary && { summary: data.summary }), ...(data.topic && { topic: data.topic }), ...(data.tags && { tags: validateTags(splitTags(data.tags)) }), ...marked(body), ...pick(body), ...hung(data, body) };
  });
  write(join(root, 'content/index.json'), pages);

  const cats = readdirSync(join(root, 'cat_db')).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => {
    const slug = f.slice(0, -5), raw = JSON.parse(readFileSync(join(root, 'cat_db', f), 'utf8'));
    if (!SLUG.test(slug)) throw new Error(`cat_db/${f}: use lower-case letters, digits and dashes`);
    try { return { slug, ...validateCategory(raw), ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) }; } catch (e) { throw new Error(`cat_db/${f}: ${e.message}`); }
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.slug.localeCompare(b.slug));
  const known = new Set(cats.map((c) => c.slug));
  for (const c of cats) for (const s of c.product?.of ?? []) if (!known.has(s)) throw new Error(`cat_db/${c.slug}.json: there is no category “${s}”`);
  const read = (dir, check) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => {
    if (!SLUG.test(f.slice(0, -5))) throw new Error(`${dir}/${f}: use lower-case letters, digits and dashes`);
    const raw = JSON.parse(readFileSync(join(root, dir, f), 'utf8'));
    try { return check(f.slice(0, -5), raw); } catch (e) { throw new Error(`${dir}/${f}: ${e.message}`); }
  });
  const must = (slug) => { if (!known.has(slug)) throw new Error(`there is no category “${slug}”`); };
  const works = existsSync(join(root, 'bib_db.json')) ? JSON.parse(readFileSync(join(root, 'bib_db.json'), 'utf8')) : {};
  const cited = (list) => { for (const c of list ?? []) if (c.source && !Object.hasOwn(works, c.source)) throw new Error(`bib_db.json has no work “${c.source}”`); };
  const functors = read('fct_db', (slug, raw) => {
    const f = validateFunctor(raw);
    must(f.domain); must(f.codomain);
    return { slug, ...f, ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) };
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.name.localeCompare(b.name));
  write(join(root, 'fct_db/index.json'), functors);
  const ways = concrete(functors);
  for (const c of cats) if (ways.has(c.slug)) c.concrete = ways.get(c.slug);
  write(join(root, 'cat_db/index.json'), cats);
  const adjs = existsSync(join(root, 'adj_db')) ? read('adj_db', (slug, raw) => {
    const a = validateAdjunction(raw), at = (s) => functors.find((f) => f.slug === s), wrong = mismatch(at(a.left), at(a.right));
    if (wrong) throw new Error(wrong);
    cited(a.citations);
    return { slug, ...a, ...(raw.builtin && { builtin: true }) };
  }) : [];
  if (existsSync(join(root, 'adj_db'))) write(join(root, 'adj_db/index.json'), adjs);
  const rules = read('rule_db', (slug, raw) => {
    const r = validateRule(raw);
    r.steps.forEach((s) => must(s.category)); cited(r.citations);
    return { slug, title: r.title, ...(r.adjunction && { adjunction: true }), ...(r.where && { where: r.where }), ...(r.proof && { proof: true }), ...(r.tags && { tags: r.tags }), steps: r.steps };
  });

  // Diagram chases: chase_db/<rule>/<name>.json. The list carries what sorting and avatars need.
  const special = instances(rules, adjs, (s) => functors.find((f) => f.slug === s)), ruleOf = (slug) => (slug.includes('@') ? special : rules).find((r) => r.slug === slug), catOf = (slug) => cats.find((c) => c.slug === slug) ?? { slug };
  const chaseDir = join(root, 'chase_db'), chases = [], proofs = [];
  mkdirSync(chaseDir, { recursive: true });
  for (const d of readdirSync(chaseDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) for (const f of readdirSync(join(chaseDir, d)).sort()) {
    const path = `chase_db/${d}/${f}`;
    try {
      if (!CHASE_PATH.test(path)) throw new Error('use lower-case letters, digits and dashes');
      const c = validateChase(JSON.parse(readFileSync(join(root, path), 'utf8'))), rule = ruleOf(c.rule);
      if (c.rule !== d) throw new Error(`it proves “${c.rule}”, so it belongs in chase_db/${c.rule}/`);
      if (!rule) throw new Error(`there is no rule “${d}”`);
      c.steps.forEach((s) => must(s.category)); cited(c.citations); if (c.in) must(c.in);
      proofs.push({ ...c, slug: f.slice(0, -5) });
      const pic = ({ diagram, commutes, category, exact }) => ({ diagram, commutes, category, ...(exact && { exact }) });
      chases.push({ rule: d, slug: f.slice(0, -5), ...(c.in && { in: c.in }), title: c.title, ...(c.tags && { tags: c.tags }), ...summary(c, rule, ruleOf, catOf, (slug) => functors.find((x) => x.slug === slug)), first: pic(c.steps[0]), last: pic(c.steps.at(-1)) });
    } catch (e) { throw new Error(`${path}: ${e.message}`); }
  }
  lines(join(chaseDir, 'index.json'), chases);
  for (const r of rules) { const n = chases.filter((c) => c.rule === r.slug && c.finished && !c.premises && !c.in).length, e = chases.filter((c) => c.rule === r.slug && c.finished && !c.premises && c.in).length; if (n) r.chases = n; if (e) r.elements = e; }
  lines(join(root, 'rule_db/index.json'), rules);

  // How much there is under each tag, and which tags go together: for the cloud on the front page.
  const tally = new Map();
  const blank = (tag) => ({ tag, count: 0, rules: 0, proofs: 0, pages: 0, diagrams: 0, near: {} });
  const count = (tags, kind, n = 1) => { for (const t of tags ?? []) { const e = tally.get(t) ?? blank(t); e.count += n; e[kind] += n; for (const u of tags) if (u !== t) e.near[u] = (e.near[u] ?? 0) + n; tally.set(t, e); } };
  for (const r of rules) { count(r.tags, 'rules'); for (const c of chases) if (c.rule === r.slug) count([...new Set([...(r.tags ?? []), ...(c.tags ?? [])])], 'proofs'); }
  for (const p of pages) for (const s of p.statements ?? []) count(s.tags.filter((t) => !p.tags?.includes(t)), 'pages');
  for (const p of pages) if (p.tags) count(p.tags, 'pages', Math.max(1, (readFileSync(join(root, p.path), 'utf8').match(/^:{3,} *(definition|theorem|lemma|proposition|corollary|example)\b/gm) ?? []).length));

  const shapes = [], database = [];
  for (const e of readdirSync(join(root, 'cd_db'), { withFileTypes: true }).filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))) {
    const dir = join(root, 'cd_db', e.name);
    const files = readdirSync(dir).filter((f) => f.endsWith('.json') && !f.endsWith('.meta.json') && f !== 'index.json').sort();
    if (!files.length) { if (existsSync(join(dir, 'index.json'))) rmSync(dir, { recursive: true }); continue; }
    const listed = files.map((f) => {
      const q = validate(JSON.parse(readFileSync(join(dir, f), 'utf8'))), key = canonicalKey(q);
      if (key !== e.name) throw new Error(`cd_db/${e.name}/${f} belongs in cd_db/${key}/`);
      const side = join(root, metaPath(`cd_db/${e.name}/${f}`));
      const m = existsSync(side) ? JSON.parse(readFileSync(side, 'utf8')) : {};
      const valid = m.categories ?? [DEFAULT.category], lost = valid.filter((c) => !known.has(c));
      if (m.commutes !== false && hasCycle(q)) throw new Error(`cd_db/${e.name}/${f} is marked as commuting but contains a cycle`);
      if (lost.length) throw new Error(`cd_db/${e.name}/${f} names a category that does not exist: ${lost.join(', ')}`);
      database.push({ key, file: f, diagram: q, ...named(m), commutes: m.commutes !== false, categories: valid, ...(m.tags && { tags: validateTags(m.tags) }) });
      return { file: f, ...named(m), commutes: m.commutes !== false, categories: valid, ...(m.tags && { tags: validateTags(m.tags) }) };
    });
    write(join(dir, 'index.json'), listed);
    shapes.push({ key: e.name, files: listed });
  }
  write(join(root, 'cd_db/index.json'), shapes);
  // Every diagram drawn anywhere, for the Diagrams page. Not kept in git: it is rebuilt before each publish.
  lines(join(root, 'diagrams.json'), drawnDiagrams({ database, rules, chases: proofs.filter((c) => !c.in), pages: pages.map((p) => ({ path: p.path, title: p.title, tags: p.tags, source: readFileSync(join(root, p.path), 'utf8') })) }));
  // The remarks that are part of something else, for the list of remarks. Rebuilt before each publish too.
  const start = (t) => t.replace(/^```[\s\S]*?^```$/gm, '').trim().split(/\n\s*\n/)[0], own = [];
  const mine = (kind, of, route, text, title) => { if (text) own.push({ kind, of, route, text: start(text), ...(title && { title }) }); };
  for (const p of pages) if (p.path.startsWith('content/reference/')) for (const s of statements(readFileSync(join(root, p.path), 'utf8'))) if (s.kind === 'remark') mine('pages', p.title, `#/read/${p.path.slice(8, -3)}@${s.key}`, s.body, s.name);
  for (const r of rules) mine('rules', r.title, `#/rules/${r.slug}`, JSON.parse(readFileSync(join(root, `rule_db/${r.slug}.json`), 'utf8')).description);
  for (const c of proofs) mine('proofs', c.title, `#/chases/${c.rule}/${c.slug}`, c.description);
  for (const c of cats) mine('categories', c.name, `#/categories/${c.slug}`, c.description);
  for (const a of adjs) mine('adjunctions', a.name, `#/adjunctions/${a.slug}`, a.description);
  for (const f of functors) mine('functors', f.name, `#/functors/${f.slug}`, f.description);
  if (existsSync(join(root, 'tag_db'))) for (const [slug, t] of read('tag_db', (slug, raw) => [slug, validateTag(raw)])) mine('topics', t.name, `#/tags/${slug}`, t.description);
  lines(join(root, 'remarks.json'), own);
  for (const s of shapes) for (const f of s.files) count(f.tags, 'diagrams');

  // tag_db/<slug>.json says how a tag is written. A tag in use without a file is simply shown as it is.
  if (existsSync(join(root, 'tag_db'))) for (const [slug, t] of read('tag_db', (slug, raw) => [slug, validateTag(raw)])) {
    if (tagSlug(t.name) !== slug) throw new Error(`tag_db/${slug}.json is about “${t.name}”, so it belongs in tag_db/${tagSlug(t.name)}.json`);
    const key = t.name.toLowerCase(), e = tally.get(key) ?? blank(key);
    tally.set(key, { tag: key, ...(t.name !== key && { name: t.name }), ...(t.description && { description: t.description }), ...e });
  }
  lines(join(root, 'tags.json'), [...tally.values()].sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : 1)));
  return { pages: pages.length, shapes: shapes.length, categories: cats.length, functors: functors.length, rules: rules.length, chases: chases.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = buildIndex(join(dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(`Indexed ${r.pages} pages, ${r.shapes} diagram shapes, ${r.categories} categories, ${r.functors} functors, ${r.rules} rules and ${r.chases} diagram chases.`);
}
