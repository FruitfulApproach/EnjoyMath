// A static site cannot list a folder, so this writes the lists the site reads:
//   content/index.json, cat_db/index.json, fct_db/index.json, rule_db/index.json, chase_db/index.json, cd_db/index.json, and cd_db/<shape>/index.json
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { frontMatter, metaPath } from '../assets/js/format.js';
import { metaOf, validateCategory, DEFAULT, SLUG } from '../assets/js/categories.js';
import { validateFunctor } from '../assets/js/functors.js';
import { validateRule } from '../assets/js/rule.js';
import { validateChase, summary, CHASE_PATH } from '../assets/js/chase.js';
import { hasCycle } from '../assets/js/cycles.js';
import { canonicalKey } from '../assets/js/canon.js';
import { validate, fromUrl } from '../assets/js/qjson.js';

// The first diagram on a page illustrates it in the contents.
const pick = (body) => { const tag = body.match(/<iframe class="quiver-embed"[^>]*>/)?.[0] ?? '', diagram = fromUrl(tag); return diagram ? { diagram, ...metaOf(tag) } : {}; };
const write = (file, data) => writeFileSync(file, JSON.stringify(data, null, 1) + '\n');

export function buildIndex(root) {
  const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []);
  const pages = walk('content').sort().map((path) => {
    const { data, body } = frontMatter(readFileSync(join(root, path), 'utf8'));
    return { path, title: data.title ?? path.split('/').pop().replace(/\.md$/, ''), ...(data.date && { date: data.date }), ...(data.summary && { summary: data.summary }), ...(data.topic && { topic: data.topic }), ...pick(body) };
  });
  write(join(root, 'content/index.json'), pages);

  const cats = readdirSync(join(root, 'cat_db')).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => {
    const slug = f.slice(0, -5), raw = JSON.parse(readFileSync(join(root, 'cat_db', f), 'utf8'));
    if (!SLUG.test(slug)) throw new Error(`cat_db/${f}: use lower-case letters, digits and dashes`);
    try { return { slug, ...validateCategory(raw), ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) }; } catch (e) { throw new Error(`cat_db/${f}: ${e.message}`); }
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.slug.localeCompare(b.slug));
  write(join(root, 'cat_db/index.json'), cats);
  const known = new Set(cats.map((c) => c.slug));
  const read = (dir, check) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => {
    if (!SLUG.test(f.slice(0, -5))) throw new Error(`${dir}/${f}: use lower-case letters, digits and dashes`);
    const raw = JSON.parse(readFileSync(join(root, dir, f), 'utf8'));
    try { return check(f.slice(0, -5), raw); } catch (e) { throw new Error(`${dir}/${f}: ${e.message}`); }
  });
  const must = (slug) => { if (!known.has(slug)) throw new Error(`there is no category “${slug}”`); };
  const functors = read('fct_db', (slug, raw) => {
    const f = validateFunctor(raw);
    must(f.domain); must(f.codomain);
    return { slug, ...f, ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) };
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.name.localeCompare(b.name));
  write(join(root, 'fct_db/index.json'), functors);
  const rules = read('rule_db', (slug, raw) => {
    const r = validateRule(raw);
    r.steps.forEach((s) => must(s.category));
    return { slug, title: r.title, ...(r.proof && { proof: true }), steps: r.steps };
  });

  // Diagram chases: chase_db/<rule>/<name>.json. The list carries what sorting and avatars need.
  const ruleOf = (slug) => rules.find((r) => r.slug === slug), catOf = (slug) => cats.find((c) => c.slug === slug) ?? { slug };
  const chaseDir = join(root, 'chase_db'), chases = [];
  mkdirSync(chaseDir, { recursive: true });
  for (const d of readdirSync(chaseDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) for (const f of readdirSync(join(chaseDir, d)).sort()) {
    const path = `chase_db/${d}/${f}`;
    try {
      if (!CHASE_PATH.test(path)) throw new Error('use lower-case letters, digits and dashes');
      const c = validateChase(JSON.parse(readFileSync(join(root, path), 'utf8'))), rule = ruleOf(c.rule);
      if (c.rule !== d) throw new Error(`it proves “${c.rule}”, so it belongs in chase_db/${c.rule}/`);
      if (!rule) throw new Error(`there is no rule “${d}”`);
      c.steps.forEach((s) => must(s.category));
      const pic = ({ diagram, commutes, category }) => ({ diagram, commutes, category });
      chases.push({ rule: d, slug: f.slice(0, -5), title: c.title, ...summary(c, rule, ruleOf, catOf, (slug) => functors.find((x) => x.slug === slug)), first: pic(c.steps[0]), last: pic(c.steps.at(-1)) });
    } catch (e) { throw new Error(`${path}: ${e.message}`); }
  }
  write(join(chaseDir, 'index.json'), chases);
  for (const r of rules) { const n = chases.filter((c) => c.rule === r.slug && c.finished && !c.premises).length; if (n) r.chases = n; }
  write(join(root, 'rule_db/index.json'), rules);

  const shapes = [];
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
      return { file: f, commutes: m.commutes !== false, categories: valid };
    });
    write(join(dir, 'index.json'), listed);
    shapes.push({ key: e.name, files: listed });
  }
  write(join(root, 'cd_db/index.json'), shapes);
  return { pages: pages.length, shapes: shapes.length, categories: cats.length, functors: functors.length, rules: rules.length, chases: chases.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = buildIndex(join(dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(`Indexed ${r.pages} pages, ${r.shapes} diagram shapes, ${r.categories} categories, ${r.functors} functors, ${r.rules} rules and ${r.chases} diagram chases.`);
}
