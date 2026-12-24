// Every diagram drawn anywhere on the site, each once, with what uses it: the list behind the Diagrams page.
// Written to diagrams.json by build-index.mjs.
import { canonicalKey } from '../assets/js/canon.js';
import { fromUrl } from '../assets/js/qjson.js';
import { statements } from '../assets/js/tags.js';
import { metaOf } from '../assets/js/categories.js';

/** The embedded diagrams of a page, each with the definition, theorem, … it stands in, if any. */
export function inPage(src) {
  const text = src.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?\n {0,3}\1[`~]*[ \t]*$/gm, (code) => code.replace(/[^\n]/g, ' ')); // examples in code are not drawn
  const around = statements(src).map((s) => {
    const close = new RegExp(`^${s.colons} *$`, 'gm');
    close.lastIndex = s.at + s.line.length;
    return { ...s, end: close.exec(text)?.index ?? text.length };
  });
  return [...text.matchAll(/<iframe class="quiver-embed"[^>]*>/g)].flatMap((m) => {
    const diagram = fromUrl(m[0]);
    return diagram ? [{ diagram, ...metaOf(m[0]), in: around.filter((s) => s.at < m.index && m.index < s.end).at(-1) }] : [];
  });
}

/** The same for two diagrams that look the same: the order cells were drawn in, and where on the grid, don't count. */
export function likeness({ diagram: q, commutes, exact }, category) {
  const n = q[1], left = Math.min(...q.slice(2, 2 + n).map((v) => v[0])), top = Math.min(...q.slice(2, 2 + n).map((v) => v[1]));
  const names = [];
  const tidy = (c) => (typeof c === 'string' ? c.replace(/([_^])\{([^\\{}])\}/g, '$1$2') : c); // i_{a} is typeset as i_a
  const name = (i) => (names[i] ??= i < n ? JSON.stringify([q[2 + i][0] - left, q[2 + i][1] - top, ...q[2 + i].slice(2).map(tidy)]) : JSON.stringify([name(q[2 + i][0]), name(q[2 + i][1]), ...q[2 + i].slice(2).map(tidy)]));
  const cells = q.slice(2).map((_, i) => name(i)).sort();
  return JSON.stringify([cells, commutes, category, (exact ?? []).map((pair) => JSON.stringify(pair.map(name))).sort()]);
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** database: [{key, file, commutes, categories, tags, diagram}]; rules and chases: whole files with a slug; pages: {path, title, source}. */
export function drawnDiagrams({ database, rules, chases, pages }) {
  const all = [], seen = new Map();
  const same = likeness;
  const add = (s, route, text, topics = []) => {
    const id = same(s, s.category);
    let item = seen.get(id);
    if (!item) {
      item = { key: canonicalKey(s.diagram), ...(s.name && { name: s.name }), diagram: s.diagram, commutes: s.commutes, category: s.category, ...(s.exact && { exact: s.exact }), from: [] };
      seen.set(id, item); all.push(item);
    }
    if (s.name && !item.name && !item.file) item.name = s.name;
    if (route && !item.from.some(([r, t]) => r === route && t === text)) item.from.push([route, text]);
    for (const t of topics) if (!item.tags?.includes(t) && !item.topics?.includes(t)) (item.topics ??= []).push(t); // so a topic finds the diagrams drawn for it
  };
  for (const d of database) {
    const item = { key: d.key, file: d.file, ...(d.name && { name: d.name }), diagram: d.diagram, commutes: d.commutes, categories: d.categories, ...(d.tags && { tags: d.tags }), from: [] };
    all.push(item);
    for (const c of d.categories) seen.set(same(d, c), item);
  }
  for (const r of rules) r.steps.forEach((s) => add(s, `#/rules/${r.slug}`, `Rule: ${r.title}`, r.tags));
  const title = new Map(rules.map((r) => [r.slug, r.title])), topicsOf = new Map(rules.map((r) => [r.slug, r.tags ?? []]));
  for (const c of chases) c.steps.forEach((s) => add(s, `#/chases/${c.rule}/${c.slug}`, `Proof of ${title.get(c.rule) ?? c.rule}: ${c.title}`, [...(topicsOf.get(c.rule) ?? []), ...(c.tags ?? [])]));
  for (const p of pages) {
    const read = `#/read/${p.path.replace(/^content\/|\.md$/g, '')}`;
    for (const { in: s, ...d } of inPage(p.source)) add(d, s ? `${read}@${s.key}` : read, s ? `${cap(s.kind)}${s.name ? ` “${s.name}”` : ''} in ${p.title}` : p.title, [...(p.tags ?? []), ...(s?.tags ?? [])]);
  }
  // By shape, smallest first; in one shape the shared database leads.
  return all.map((x, i) => [x, i]).sort(([a, i], [b, j]) => a.key.localeCompare(b.key, 'en', { numeric: true }) || !!b.file - !!a.file || i - j).map(([x]) => x);
}
