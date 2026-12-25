// A static site cannot list a folder, so these are the lists it reads:
//   content/index.json, cat_db/index.json, fct_db/index.json, rule_db/index.json, chase_db/index.json, cd_db/index.json, cd_db/<shape>/index.json,
//   tags.json, diagrams.json and remarks.json
// tools/build-index.mjs writes them for the published site. The browser makes them too, to show a change before it is published (source.js).
import { frontMatter, metaPath } from './format.js';
import { metaOf, named, validateCategory, DEFAULT, SLUG } from './categories.js';
import { validateFunctor } from './functors.js';
import { validateRule } from './rule.js';
import { validateTags, splitTags, validateTag, tagSlug, statements } from './tags.js';
import { validateChase, summary, CHASE_PATH } from './chase.js';
import { hasCycle } from './cycles.js';
import { canonicalKey } from './canon.js';
import { validate, fromUrl } from './qjson.js';
import { concrete } from './elements.js';
import { aboutText, parseAbout } from './about.js';
import { instances, mismatch, validateAdjunction } from './adjunctions.js';
import { drawnDiagrams } from './drawn.js';
import { mismatch as blockMismatch } from './blocks.js';
import { validateModel, proofFiles } from './proof/saved.js';

/** What a site is made of, besides its code. */
export const SOURCES = /^(?:content\/.+\.md|(?:cat|cd|fct|adj|rule|chase|tag|proof)_db\/(?!(?:.*\/)?index\.json$).+\.json|bib_db\.json)$/;
/** Looks at a Map of path -> text as folders: read, has, and list(dir) -> [{name, dir}]. */
export function folders(files) {
  const tree = new Map();
  for (const path of files.keys()) {
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) { const dir = parts.slice(0, i).join('/'); if (!tree.has(dir)) tree.set(dir, new Map()); tree.get(dir).set(parts[i], i < parts.length - 1); }
  }
  return { read: (path) => files.get(path), has: (path) => files.has(path), list: (dir) => [...(tree.get(dir) ?? [])].map(([name, d]) => ({ name, dir: d })) };
}

// The first diagram on a page illustrates it in the contents.
const pick = (body) => { const tag = body.match(/<iframe class="quiver-embed"[^>]*>/)?.[0] ?? '', diagram = fromUrl(tag); return diagram ? { diagram, ...metaOf(tag) } : {}; };
// One entry per line: small to download, and easy for git to merge.
const asLines = (list) => (list.length ? `[\n${list.map((x) => ` ${JSON.stringify(x)}`).join(',\n')}\n]\n` : '[]\n');

// Statements with tags of their own, so a tag can lead to them.
const marked = (body) => { const list = statements(body).filter((s) => s.tags).map(({ kind, name, tags, key }) => ({ kind, name, tags, key })); return list.length ? { statements: list } : {}; };

// A remark says what it is about. Short ones are shown unfolded there.
const hung = (data, body) => {
  if (!data.about) return {};
  let list = [];
  try { list = parseAbout(data.about).map(aboutText); } catch { /* shown in the list of remarks only */ }
  return list.length ? { about: list, ...(body.length < 700 && { short: true }) } : {};
};

/** files: Map of path -> text, without the lists themselves. settled(path, chase): what is already known about a proof, so it need not be checked again. Returns the lists: Map of path -> text. Throws where a file is wrong. */
export function indexes(files, settled = () => null) {
  const out = new Map(), lines = (path, list) => out.set(path, asLines(list)), write = (path, data) => out.set(path, JSON.stringify(data, null, 1) + '\n');
  const { read: text, has, list: listed } = folders(files), dirs = (dir) => listed(dir).filter((e) => e.dir).map((e) => e.name), names = (dir) => listed(dir).filter((e) => !e.dir).map((e) => e.name);
  const walk = (dir) => listed(dir).flatMap((e) =>
    e.dir ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []);
  const pages = walk('content').sort().map((path) => {
    const { data, body } = frontMatter(text(path));
    return { path, title: data.title ?? path.split('/').pop().replace(/\.md$/, ''), ...(data.date && { date: data.date }), ...(data.summary && { summary: data.summary }), ...(data.topic && { topic: data.topic }), ...(data.tags && { tags: validateTags(splitTags(data.tags)) }), ...marked(body), ...pick(body), ...hung(data, body) };
  });
  write('content/index.json', pages);

  // Proofs made by drawing: proof_db/<name>.json
  if (listed('proof_db').length) write('proof_db/index.json', names('proof_db').filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => {
    try { const m = validateModel(JSON.parse(text(`proof_db/${f}`))); proofFiles(m); return { slug: f.slice(0, -5), title: m.title }; } catch (e) { throw new Error(`proof_db/${f}: ${e.message}`); }
  }));

  const cats = names('cat_db').filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => {
    const slug = f.slice(0, -5), raw = JSON.parse(text(`cat_db/${f}`));
    if (!SLUG.test(slug)) throw new Error(`cat_db/${f}: use lower-case letters, digits and dashes`);
    try { return { slug, ...validateCategory(raw), ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) }; } catch (e) { throw new Error(`cat_db/${f}: ${e.message}`); }
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.slug.localeCompare(b.slug));
  const known = new Set(cats.map((c) => c.slug));
  for (const c of cats) for (const s of c.product?.of ?? []) if (!known.has(s)) throw new Error(`cat_db/${c.slug}.json: there is no category “${s}”`);
  const read = (dir, check) => names(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort().map((f) => {
    if (!SLUG.test(f.slice(0, -5))) throw new Error(`${dir}/${f}: use lower-case letters, digits and dashes`);
    const raw = JSON.parse(text(`${dir}/${f}`));
    try { return check(f.slice(0, -5), raw); } catch (e) { throw new Error(`${dir}/${f}: ${e.message}`); }
  });
  const must = (slug) => { if (!known.has(slug)) throw new Error(`there is no category “${slug}”`); };
  const works = has('bib_db.json') ? JSON.parse(text('bib_db.json')) : {};
  const cited = (list) => { for (const c of list ?? []) if (c.source && !Object.hasOwn(works, c.source)) throw new Error(`bib_db.json has no work “${c.source}”`); };
  const functors = read('fct_db', (slug, raw) => {
    const f = validateFunctor(raw);
    must(f.domain); must(f.codomain);
    return { slug, ...f, ...(raw.builtin && { builtin: true }), ...(raw.popular && { popular: raw.popular }) };
  }).sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99) || a.name.localeCompare(b.name));
  write('fct_db/index.json', functors);
  const ways = concrete(functors);
  for (const c of cats) if (ways.has(c.slug)) c.concrete = ways.get(c.slug);
  write('cat_db/index.json', cats);
  const adjs = listed('adj_db').length ? read('adj_db', (slug, raw) => {
    const a = validateAdjunction(raw), at = (s) => functors.find((f) => f.slug === s), wrong = mismatch(at(a.left), at(a.right));
    if (wrong) throw new Error(wrong);
    cited(a.citations);
    return { slug, ...a, ...(raw.builtin && { builtin: true }) };
  }) : [];
  if (listed('adj_db').length) write('adj_db/index.json', adjs);
  const rules = read('rule_db', (slug, raw) => {
    const r = validateRule(raw);
    r.steps.forEach((s) => must(s.category)); cited(r.citations);
    return { slug, title: r.title, ...(r.definition && { definition: true }), ...(r.blocks && { blocks: r.blocks }), ...(r.joins && { joins: r.joins }), ...(r.not && { not: r.not }), ...(r.adjunction && { adjunction: true }), ...(r.where && { where: r.where }), ...(r.proof && { proof: true }), ...(r.tags && { tags: r.tags }), steps: r.steps };
  });
  for (const r of rules) { const wrong = blockMismatch(r, (s) => rules.find((x) => x.slug === s), r.slug); if (wrong) throw new Error(`rule_db/${r.slug}.json: ${wrong}`); }

  // Diagram chases: chase_db/<rule>/<name>.json. The list carries what sorting and avatars need.
  const special = instances(rules, adjs, (s) => functors.find((f) => f.slug === s)), ruleOf = (slug) => (slug.includes('@') ? special : rules).find((r) => r.slug === slug), catOf = (slug) => cats.find((c) => c.slug === slug) ?? { slug };
  const chases = [], proofs = [];
  for (const d of dirs('chase_db').sort()) for (const f of names(`chase_db/${d}`).sort()) {
    const path = `chase_db/${d}/${f}`;
    try {
      if (!CHASE_PATH.test(path)) throw new Error('use lower-case letters, digits and dashes');
      const c = validateChase(JSON.parse(text(path))), rule = ruleOf(c.rule);
      if (c.rule !== d) throw new Error(`it proves “${c.rule}”, so it belongs in chase_db/${c.rule}/`);
      if (!rule) throw new Error(`there is no rule “${d}”`);
      c.steps.forEach((s) => must(s.category)); cited(c.citations); if (c.in) must(c.in);
      proofs.push({ ...c, slug: f.slice(0, -5) });
      const pic = ({ diagram, commutes, category, exact }) => ({ diagram, commutes, category, ...(exact && { exact }) });
      chases.push({ rule: d, slug: f.slice(0, -5), ...(c.in && { in: c.in }), title: c.title, ...(c.tags && { tags: c.tags }), ...(settled(path, c) ?? summary(c, rule, ruleOf, catOf, (slug) => functors.find((x) => x.slug === slug))), first: pic(c.steps[0]), last: pic(c.steps.at(-1)) });
    } catch (e) { throw new Error(`${path}: ${e.message}`); }
  }
  lines('chase_db/index.json', chases);
  for (const r of rules) { const n = chases.filter((c) => c.rule === r.slug && c.finished && !c.premises && !c.in).length, e = chases.filter((c) => c.rule === r.slug && c.finished && !c.premises && c.in).length; if (n) r.chases = n; if (e) r.elements = e; }
  lines('rule_db/index.json', rules);

  // How much there is under each tag, and which tags go together: for the cloud on the front page.
  const tally = new Map();
  const blank = (tag) => ({ tag, count: 0, rules: 0, proofs: 0, pages: 0, diagrams: 0, near: {} });
  const count = (tags, kind, n = 1) => { for (const t of tags ?? []) { const e = tally.get(t) ?? blank(t); e.count += n; e[kind] += n; for (const u of tags) if (u !== t) e.near[u] = (e.near[u] ?? 0) + n; tally.set(t, e); } };
  for (const r of rules) { count(r.tags, 'rules'); for (const c of chases) if (c.rule === r.slug) count([...new Set([...(r.tags ?? []), ...(c.tags ?? [])])], 'proofs'); }
  for (const p of pages) for (const s of p.statements ?? []) count(s.tags.filter((t) => !p.tags?.includes(t)), 'pages');
  for (const p of pages) if (p.tags) count(p.tags, 'pages', Math.max(1, (text(p.path).match(/^:{3,} *(definition|theorem|lemma|proposition|corollary|example)\b/gm) ?? []).length));

  const shapes = [], database = [];
  for (const e of dirs('cd_db').sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const drawings = names(`cd_db/${e}`).filter((f) => f.endsWith('.json') && !f.endsWith('.meta.json') && f !== 'index.json').sort();
    if (!drawings.length) continue;
    const stored = drawings.map((f) => {
      const q = validate(JSON.parse(text(`cd_db/${e}/${f}`))), key = canonicalKey(q);
      if (key !== e) throw new Error(`cd_db/${e}/${f} belongs in cd_db/${key}/`);
      const side = metaPath(`cd_db/${e}/${f}`);
      const m = has(side) ? JSON.parse(text(side)) : {};
      const valid = m.categories ?? [DEFAULT.category], lost = valid.filter((c) => !known.has(c));
      if (m.commutes !== false && hasCycle(q)) throw new Error(`cd_db/${e}/${f} is marked as commuting but contains a cycle`);
      if (lost.length) throw new Error(`cd_db/${e}/${f} names a category that does not exist: ${lost.join(', ')}`);
      database.push({ key, file: f, diagram: q, ...named(m), commutes: m.commutes !== false, categories: valid, ...(m.tags && { tags: validateTags(m.tags) }) });
      return { file: f, ...named(m), commutes: m.commutes !== false, categories: valid, ...(m.tags && { tags: validateTags(m.tags) }) };
    });
    write(`cd_db/${e}/index.json`, stored);
    shapes.push({ key: e, files: stored });
  }
  write('cd_db/index.json', shapes);
  // Every diagram drawn anywhere, for the Diagrams page. Not kept in git: it is rebuilt before each publish.
  lines('diagrams.json', drawnDiagrams({ database, rules, chases: proofs.filter((c) => !c.in), pages: pages.map((p) => ({ path: p.path, title: p.title, tags: p.tags, source: text(p.path) })) }));
  // The remarks that are part of something else, for the list of remarks. Rebuilt before each publish too.
  const start = (t) => t.replace(/^```[\s\S]*?^```$/gm, '').trim().split(/\n\s*\n/)[0], own = [];
  const mine = (kind, of, route, text, title) => { if (text) own.push({ kind, of, route, text: start(text), ...(title && { title }) }); };
  for (const p of pages) if (p.path.startsWith('content/reference/')) for (const s of statements(text(p.path))) if (s.kind === 'remark') mine('pages', p.title, `#/read/${p.path.slice(8, -3)}@${s.key}`, s.body, s.name);
  for (const r of rules) mine('rules', r.title, `#/rules/${r.slug}`, JSON.parse(text(`rule_db/${r.slug}.json`)).description);
  for (const c of proofs) mine('proofs', c.title, `#/chases/${c.rule}/${c.slug}`, c.description);
  for (const c of cats) mine('categories', c.name, `#/categories/${c.slug}`, c.description);
  for (const a of adjs) mine('adjunctions', a.name, `#/adjunctions/${a.slug}`, a.description);
  for (const f of functors) mine('functors', f.name, `#/functors/${f.slug}`, f.description);
  if (listed('tag_db').length) for (const [slug, t] of read('tag_db', (slug, raw) => [slug, validateTag(raw)])) mine('topics', t.title ?? t.name, `#/tags/${slug}`, t.description);
  lines('remarks.json', own);
  for (const s of shapes) for (const f of s.files) count(f.tags, 'diagrams');

  // tag_db/<slug>.json says how a tag is written. A tag in use without a file is simply shown as it is.
  if (listed('tag_db').length) for (const [slug, t] of read('tag_db', (slug, raw) => [slug, validateTag(raw)])) {
    if (tagSlug(t.name) !== slug) throw new Error(`tag_db/${slug}.json is about “${t.name}”, so it belongs in tag_db/${tagSlug(t.name)}.json`);
    const key = t.name.toLowerCase(), e = tally.get(key) ?? blank(key);
    tally.set(key, { tag: key, ...(t.name !== key && { name: t.name }), ...(t.title && { title: t.title }), ...(t.description && { description: t.description }), ...e });
  }
  lines('tags.json', [...tally.values()].sort((a, b) => b.count - a.count || (a.tag < b.tag ? -1 : 1)));
  return { lists: out, pages: pages.length, shapes: shapes.length, categories: cats.length, functors: functors.length, rules: rules.length, chases: chases.length };
}

