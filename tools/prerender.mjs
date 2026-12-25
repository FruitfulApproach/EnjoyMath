// Writes a real page for everything a reader can link to: node tools/prerender.mjs _site
// Each has its own address, title, description and text, so search engines (and people without scripts) can read it.
// The app then starts on top of the same content. Also writes sitemap.xml and 404.html.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Marked } from 'marked';
import katex from 'katex';
import config from '../config.js';
import { markdown } from '../assets/js/markdown.js';
import { frontMatter } from '../assets/js/format.js';
import { toPath } from '../assets/js/routes.js';
import { tagSlug, tagWords, splitTags, splitLabel } from '../assets/js/tags.js';
import { fromUrl } from '../assets/js/qjson.js';
import { exactPhrase } from '../assets/js/exact.js';
import { phrase, kindOf, plainName } from '../assets/js/categories.js';
import { PER_PAGE } from '../assets/js/pager.js';
import { siteUrl } from './proposals.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const json = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const math = (tex, display = false) => katex.renderToString(tex, { output: 'mathml', displayMode: display, throwOnError: false, macros: { ...config.macros } });
/** Words only, for descriptions. */
const SIGNS = { colon: ':', to: '→', circ: '∘', delta: 'δ', Omega: 'Ω', times: '×', ge: '≥', le: '≤', ne: '≠', cong: '≅', in: '∈', simeq: '≃', dashv: '⊣', oplus: '⊕', otimes: '⊗', infty: '∞', cap: '∩', cup: '∪', ker: 'ker', alpha: 'α', beta: 'β', pi: 'π', cdots: '…', ldots: '…', wedge: '∧', neg: '¬', forall: '∀', exists: '∃', top: '⊤', Rightarrow: '⇒', eta: 'η', lambda: 'λ', simplex: '' };
const words = (tex) => tex.replace(/\\(?:operatorname|math\w+|text\w*|overline|widetilde|bar)\s*\{([^{}]*)\}/g, '$1').replace(/\\x?rightarrow\{([^{}]*)\}/g, '→').replace(/\\([a-zA-Z]+) ?/g, (_, c) => (SIGNS[c] ? `${SIGNS[c]} ` : '')).replace(/\\./g, ' ').replace(/[{}^_]/g, '');
const plain = (md, max = 300) => {
  const t = String(md ?? '').replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ').replace(/^:::.*$/gm, ' ').replace(/\s*\$\$[\s\S]*?\$\$/g, '. ').replace(/\$([^$]*)\$/g, (_, x) => words(x)).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`#]/g, '').replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/[\s,;:]+\S*$/, '')}…`;
};

export function render(site) {
  const base = new URL(site).pathname, out = new Map();
  const href = (r) => esc(base + (toPath(r) ?? r)), a = (r, html) => `<a href="${href(r)}">${html}</a>`;
  const pages = json('content/index.json'), rules = json('rule_db/index.json'), chases = json('chase_db/index.json'), tags = json('tags.json'), cats = json('cat_db/index.json'), fcts = json('fct_db/index.json'), shapes = json('cd_db/index.json'), credits = json('credits.json'), bib = json('bib_db.json');
  for (const r of rules) r.title = r.title.replace(/\$/g, ''); // a title may hold mathematics between dollar signs
  const cat = (slug) => cats.find((c) => c.slug === slug), ruleOf = (slug) => rules.find((r) => r.slug === slug);

  /* A diagram in words: its arrows, and what is said about it. */
  function diagram(s) {
    const q = s.diagram, n = q[1], cells = q.slice(2), c = cat(s.category), opt = (e) => e.find((o) => o && typeof o === 'object' && !Array.isArray(o))?.style ?? {}, e = exactPhrase(s);
    const arrows = cells.slice(n).filter((x) => x[0] < n && x[1] < n && !/^corner/.test(opt(x).name ?? '')).map((x) => { const st = opt(x), m = ['mono', 'hook'].includes(st.tail?.name), p = st.head?.name === 'epi'; return math(`${x[2] ? `${x[2]} \\colon ` : ''}${cells[x[0]][2] || '\\bullet'} ${m ? '\\rightarrowtail' : p ? '\\twoheadrightarrow' : '\\to'} ${cells[x[1]][2] || '\\bullet'}`); });
    const about = [s.commutes ? 'Commutative diagram' : 'Diagram', c && ` ${phrase(c)} ${math(c.name)}`, e && `. ${esc(e.text)} ${e.at.map((x) => math(x)).join(', ')}`].filter(Boolean).join('');
    return `<figure class="said"><figcaption>${about}</figcaption><p>${arrows.join(', ')}</p></figure>`;
  }
  const safe = (u) => (/^(https?:|mailto:)/i.test(u) || /^#\//.test(u) ? u : null);
  const { blocks } = markdown(Marked, math, {
    html({ text }) { const tag = text.match(/<iframe class="quiver-embed"[^>]*>/)?.[0], q = tag && fromUrl(tag); return q ? diagram({ diagram: q, commutes: !/data-commutes="false"/.test(tag), category: tag.match(/data-category="([a-z0-9-]+)"/)?.[1] ?? 'any' }) : ''; },
    link({ href: u, tokens }) { const t = this.parser.parseInline(tokens), s = safe(u); return s ? `<a href="${s.startsWith('#/') ? href(s) : esc(s)}">${t}</a>` : t; },
    image({ text }) { return esc(text); },
  });
  const prose = (md) => (md ? `<div class="prose">${blocks(md).map((b) => `<div class="blk"${b.key ? ` id="s-${b.key}"` : ''}>${b.html}</div>`).join('\n')}</div>` : '');
  const label = (t) => String(t.title ?? t.name ?? t.tag).split('$').map((x, i) => (i % 2 ? math(x) : esc(x))).join('');
  const badges = (list) => (list?.length ? `<p class="cd-badges topics-row">${list.map((t) => a(`#/tags/${tagSlug(t)}`, label(tags.find((x) => x.tag === t) ?? { tag: t })).replace('<a ', '<a class="cd-badge is-topic" ')).join(' ')}</p>` : '');
  const cites = (list) => (list?.length ? `<section class="citations"><h2>References</h2><ol>${list.map((c) => { const b = c.source ? bib[c.source] : null, name = b ? `${esc(b.author)}, <cite>${esc(b.title)}</cite>` : esc(c.text), u = safe(c.url ?? b?.url ?? ''); return `<li>${name}${c.where ? `, ${u ? `<a href="${esc(u)}">${esc(c.where)}</a>` : esc(c.where)}` : ''}</li>`; }).join('')}</ol></section>` : '');
  const head = (title, up = '', under = '') => `<header class="page-head"><div>${up ? `<p class="quiet">${up}</p>` : ''}<h1>${title}</h1>${under}</div></header>`;
  const list = (items) => `<ul class="plain-list">${items.map((x) => `<li>${x}</li>`).join('\n')}</ul>`;
  const by = (path) => { const c = credits[path]?.find((x) => !x.edit); return c?.login ? { '@type': 'Person', name: c.login, url: `https://github.com/${c.login}` } : undefined; };
  const changed = (path) => (credits[path] ?? []).map((c) => c.date).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d ?? '')).sort().at(-1);
  const trail = (...steps) => ({ '@type': 'BreadcrumbList', itemListElement: steps.map(([name, r], i) => ({ '@type': 'ListItem', position: i + 1, name, item: new URL(toPath(r), site).href })) });
  /** quiet: a page for people that search engines should skip. */
  const add = (route, { title, description, main, path = null, data = [], quiet = false }) => out.set(toPath(route), { route, title, description: plain(description, 165), main, data, quiet, date: path && changed(path) });
  const article = (title, description, path, about, route) => ({ '@type': 'LearningResource', name: title, description: plain(description, 300), inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'Reference', ...(about?.length && { about: about.map((x) => ({ '@type': 'Thing', name: x })) }), ...(by(path) && { author: by(path) }), ...(changed(path) && { dateModified: changed(path) }), url: new URL(toPath(route), site).href });

  /* ---- pages ---- */
  const reading = (p) => `#/read/${p.path.replace(/^content\//, '').replace(/\.md$/, '')}`;
  for (const p of pages) {
    const { data, body } = frontMatter(readFileSync(join(root, p.path), 'utf8')), r = reading(p), remark = p.path.startsWith('content/remarks/'), names = [...body.matchAll(/^:{3,} *(?:definition|theorem|lemma|proposition|corollary) +(.+)$/gm)].map((m) => plain(splitLabel(m[1]).name)), lead = data.summary ?? plain(body, 160), about = data.description ?? (names.length > 2 && lead.length < 110 ? `${lead} ${names.slice(0, 6).join(', ')} and more, with exercises.` : lead);
    const subject = data.topic && !p.title.toLowerCase().includes(data.topic.toLowerCase()) ? ` (${data.topic.toLowerCase()})` : '';
    add(r, { title: `${data.searchtitle ?? data.title + subject} | HomeyMath`, description: about, path: p.path, quiet: data.search === 'no', data: [article(p.title, about, p.path, p.tags, r), trail(['HomeyMath', '#/'], ...(remark ? [['Remarks', '#/remarks']] : []), [p.title, r])],
      main: head(esc(p.title), esc(data.date ?? data.topic ?? ''), badges(data.tags ? splitTags(data.tags) : [])) + prose(body) });
  }
  const linkPage = (p) => `${a(reading(p), esc(p.title))}${p.summary ? `<p>${esc(p.summary)}</p>` : ''}`;
  const remarks = pages.filter((p) => p.path.startsWith('content/remarks/'));
  add('#/remarks', { title: 'Remarks on category theory and diagram chasing | HomeyMath', description: 'Short notes on HomeyMath: what it means for a diagram to commute, and comments on particular rules, proofs and statements.', main: head('Remarks') + list(remarks.map(linkPage)) });

  /* ---- rules and their proofs ---- */
  const linkRule = (r) => a(`#/rules/${r.slug}`, esc(r.title));
  const chaseUrl = (c) => `#/chases/${c.rule}/${c.slug}`;
  for (const r of rules) {
    const full = json(`rule_db/${r.slug}.json`), route = `#/rules/${r.slug}`, mine = chases.filter((c) => c.rule === r.slug), short = plain(full.description), about = `${short}${short.length < 90 ? ` ${r.title}, stated with commutative diagrams and proved ${mine.length ? 'by a diagram chase you can step through' : 'as an exercise'}.` : ''}`, path = `rule_db/${r.slug}.json`;
    add(route, { title: `${r.title}: statement and proof by diagram | HomeyMath`, description: about, path, data: [article(r.title, about, path, r.tags, route), trail(['HomeyMath', '#/'], ['Diagram rules', '#/rules'], [r.title, route])],
      main: head(esc(r.title), a('#/rules', 'Diagram rules')) + badges(r.tags) + prose(full.description)
        + full.steps.map((s, i) => `<section><h2>${full.steps.length === 1 ? 'The diagram' : i < full.steps.length - 1 ? 'Given' : 'Conclusion'}</h2>${diagram(s)}</section>`).join('')
        + (full.proof ? `<h2>Proof</h2>${prose(full.proof)}` : '') + (mine.length ? `<h2>Diagram chases</h2>${list(mine.map((c) => `${a(chaseUrl(c), esc(c.title))}, a proof in ${c.length} ${c.length === 1 ? 'step' : 'steps'}`))}` : '') + cites(full.citations) });
  }
  add('#/rules', { title: 'Diagram lemmas: snake lemma, five lemma, 3×3 lemma and more | HomeyMath', description: `${rules.length} lemmas on commutative diagrams, each written as diagrams that imply the next: exact sequences, kernels and cokernels, the snake, five and 3×3 lemmas.`, data: [trail(['HomeyMath', '#/'], ['Diagram rules', '#/rules'])],
    main: head('Diagram rules', '', '<p>Propositions written with diagrams: the hypotheses, joined by “and”, then the conclusion.</p>') + list(rules.map((r) => { const d = json(`rule_db/${r.slug}.json`).description; return `${linkRule(r)}${d ? `<p>${esc(plain(d, 160))}</p>` : ''}`; })) });
  for (const c of chases) {
    const path = `chase_db/${c.rule}/${c.slug}.json`, full = json(path), rule = ruleOf(c.rule), route = chaseUrl(c), about = `A proof of “${rule.title}” ${c.in ? 'by chasing elements of modules' : 'by diagram chase'}, in ${c.length} ${c.length === 1 ? 'step' : 'steps'}. ${plain(full.description)}`;
    const why = (b, i) => (b.given !== undefined ? 'Given.' : b.rule ? `By ${linkRule(ruleOf(b.rule) ?? { slug: b.rule, title: b.rule })}, from step ${b.from + 1}.` : b.glue ? `Glue steps ${b.glue[0] + 1} and ${b.glue[1] + 1}.` : b.functor ? `Take the image of step ${b.from + 1} under a functor.` : b.as === 'premise' ? 'Assumed.' : i ? 'By chasing the diagrams above.' : 'Given.');
    add(route, { title: `Proof of the ${/lemma|theorem/i.test(rule.title) ? rule.title.toLowerCase() : `rule “${rule.title}”`} ${c.in ? 'by chasing elements' : 'by diagram chase'} | HomeyMath`, description: about, path, data: [article(`${rule.title}: ${c.title}`, about, path, [...(rule.tags ?? []), ...(c.tags ?? [])], route), trail(['HomeyMath', '#/'], ['Diagram chases', '#/chases'], [c.title, route])],
      main: head(esc(c.title), `${a('#/chases', 'Diagram chases')} / ${a(`#/chases/${c.rule}`, esc(rule.title))}`) + badges(c.tags) + `<p>Proves ${linkRule(rule)}.</p>` + prose(full.description)
        + `<ol class="plain-list">${full.steps.map((s, i) => `<li>${why(s.by ?? {}, i)}${s.by?.note ? prose(s.by.note) : ''}${diagram(s)}</li>`).join('\n')}</ol>` + cites(full.citations) });
  }
  const linkChase = (c) => `${a(chaseUrl(c), esc(c.title))}<p>Proves ${linkRule(ruleOf(c.rule))} in ${c.length} ${c.length === 1 ? 'step' : 'steps'}.</p>`;
  add('#/chases', { title: 'Diagram chases: proofs you can step through | HomeyMath', description: `${chases.length} proofs by diagram chasing, from pasting two squares to the snake lemma. Step through each one diagram at a time, or write your own and have it checked.`, data: [trail(['HomeyMath', '#/'], ['Diagram chases', '#/chases'])],
    main: head('Diagram chases', '', '<p>Proofs of diagram rules, one diagram at a time. A rule can have as many as people care to write.</p>') + list(chases.map(linkChase)) });
  for (const slug of new Set(chases.map((c) => c.rule))) add(`#/chases/${slug}`, { title: `Proofs of “${ruleOf(slug).title}” | HomeyMath`, description: `Diagram chases that prove ${ruleOf(slug).title}.`, quiet: true, main: head(`Proofs of “${esc(ruleOf(slug).title)}”`) + list(chases.filter((c) => c.rule === slug).map(linkChase)) });

  /* ---- topics ---- */
  for (const t of tags) {
    const name = tagWords(t.title ?? t.name ?? t.tag), route = `#/tags/${tagSlug(t.tag)}`, has = (x) => x.tags?.includes(t.tag), said = pages.flatMap((p) => (p.statements ?? []).filter(has).map((s) => ({ p, s }))), up = name[0].toUpperCase() + name.slice(1);
    const parts = [['Pages', pages.filter(has).map(linkPage)], ['Statements', said.map(({ p, s }) => a(`${reading(p)}@${s.key}`, esc(plain(s.name) || s.kind)))], ['Diagram rules', rules.filter(has).map(linkRule)], ['Diagram chases', chases.filter(has).map(linkChase)]].filter(([, l]) => l.length);
    const what = [t.pages && 'definitions and theorems', t.rules && 'commutative diagrams', t.proofs && 'proofs by diagram chase'].filter(Boolean), about = `${t.description ?? up}${what.length ? ` ${up}: ${what.join(', ')}, with exercises and references. Free to read.` : ''}`;
    add(route, { title: `${up}: ${t.pages ? 'definitions, theorems and exercises' : 'lemmas and diagram proofs'} | HomeyMath`, description: about, quiet: !t.count, data: [{ '@type': 'CollectionPage', name: up, description: plain(about), url: new URL(toPath(route), site).href }, trail(['HomeyMath', '#/'], ['Topics', '#/tags'], [up, route])],
      main: head(t.title ? label(t) : esc(up), a('#/tags', 'Topics'), t.description ? `<p>${esc(t.description)}</p>` : '') + badges(Object.keys(t.near)) + parts.map(([h, l]) => `<h2>${h}</h2>${list(l)}`).join('') });
  }
  add('#/tags', { title: 'Topics in category theory, homological algebra and topos theory | HomeyMath', description: 'Every topic on HomeyMath: abelian categories, exact sequences, the snake lemma, sheaves, toposes, derived functors and more.', data: [trail(['HomeyMath', '#/'], ['Topics', '#/tags'])], main: head('Topics') + list(tags.filter((t) => t.count).map((t) => `${a(`#/tags/${tagSlug(t.tag)}`, label(t))}${t.description ? `<p>${esc(t.description)}</p>` : ''}`)) });

  /* ---- categories, functors, diagrams ---- */
  for (const c of cats) { const name = plainName(c.name); add(`#/categories/${c.slug}`, { title: `The category ${name} and its functors | HomeyMath`, description: `${kindOf(c)}. ${c.description} With the functors that start or end there.`, path: `cat_db/${c.slug}.json`, main: head(math(c.name), a('#/categories', 'Categories'), `<p>${esc(kindOf(c))}</p>`) + prose(c.description) + list(fcts.filter((f) => f.domain === c.slug || f.codomain === c.slug).map((f) => a(`#/functors/${f.slug}`, esc(f.name)))) }); }
  for (const f of fcts) add(`#/functors/${f.slug}`, { title: `${f.name}: functor from ${plainName(cat(f.domain).name)} to ${plainName(cat(f.codomain).name)} | HomeyMath`, description: `${f.name}, a ${f.variance} functor. ${f.description}`, path: `fct_db/${f.slug}.json`, main: head(esc(f.name), a('#/functors', 'Functors')) + `<p>${math(f.notation.replaceAll('.', '{\\cdot}'))}, a ${f.variance} functor from ${a(`#/categories/${f.domain}`, math(cat(f.domain).name))} to ${a(`#/categories/${f.codomain}`, math(cat(f.codomain).name))}.</p>` + prose(f.description) });
  const adjs = existsSync(join(root, 'adj_db/index.json')) ? json('adj_db/index.json') : [], fct = (x) => fcts.find((f) => f.slug === x);
  for (const x of adjs) { const [F, G] = [fct(x.left), fct(x.right)], route = `#/adjunctions/${x.slug}`, path = `adj_db/${x.slug}.json`, about = `${x.name}: an adjunction between ${plainName(cat(F.domain).name)} and ${plainName(cat(F.codomain).name)}, with its unit, counit and transposes as diagrams. ${plain(x.description)}`; add(route, { title: `${x.name}: an adjunction, drawn as diagrams | HomeyMath`, description: about, path, data: [article(x.name, about, path, undefined, route)], main: head(esc(x.name), a('#/adjunctions', 'Adjunctions')) + `<p>Left adjoint: ${a(`#/functors/${F.slug}`, esc(F.name))}. Right adjoint: ${a(`#/functors/${G.slug}`, esc(G.name))}.</p>` + prose(x.description) }); }
  add('#/adjunctions', { title: 'Adjoint functors: free groups, tensor and Hom, and more | HomeyMath', description: 'Pairs of adjoint functors, each with its unit, counit and transposes written as commutative diagrams.', main: head('Adjunctions') + list(adjs.map((x) => a(`#/adjunctions/${x.slug}`, esc(x.name)))) });
  add('#/categories', { title: 'Categories for commutative diagrams | HomeyMath', description: 'The categories that diagrams on HomeyMath live in, from sets and groups to abelian categories and chain complexes.', main: head('Categories') + list(cats.map((c) => `${a(`#/categories/${c.slug}`, math(c.name))} <span>${esc(kindOf(c))}</span>`)) });
  add('#/functors', { title: 'Functors: Hom, tensor, Ext, homology and more | HomeyMath', description: 'A list of functors with their domain, codomain, variance and what they preserve.', main: head('Functors') + list(fcts.map((f) => a(`#/functors/${f.slug}`, esc(f.name)))) });
  add('#/graph', { title: 'A graph of categories and functors | HomeyMath', description: 'Categories as points and functors as arrows, in one picture.', main: head('Categories') + '<p>A graph of categories and the functors between them.</p>', quiet: true });
  add('#/diagrams', { title: 'Commutative diagram database: search by shape | HomeyMath', description: 'A database of commutative diagrams you can search by drawing a shape. Pullbacks, spans, equalizers, short exact sequences and more.', main: head('Diagrams', '', '<p>Grouped by shape. Two diagrams share a group when their objects and arrows match up, whatever the labels, arrow styles or layout.</p>') + list(shapes.flatMap((s) => s.files.map((f) => { const n = f.name ?? f.file.replace(/\.json$/, '').replaceAll('-', ' '); return `<h2>${esc(n[0].toUpperCase() + n.slice(1))}</h2>${diagram({ diagram: json(`cd_db/${s.key}/${f.file}`), commutes: f.commutes, category: f.categories[0] })}`; }))) });

  // Further pages of the gallery: real addresses for people, nothing new for search engines.
  const drawn = existsSync(join(root, 'diagrams.json')) ? json('diagrams.json').length : 0;
  for (let n = 2; n <= Math.ceil(drawn / PER_PAGE); n++) add(`#/diagrams/${n}`, { title: `Diagrams, page ${n} | HomeyMath`, description: 'Commutative diagrams drawn on HomeyMath.', quiet: true, main: head('Diagrams') + `<p>${a('#/diagrams', 'First page')}</p>` });

  /* ---- front page ---- */
  const groups = new Map(); for (const p of pages.filter((x) => x.path.startsWith('content/reference/'))) groups.set(p.topic ?? 'General', [...(groups.get(p.topic ?? 'General') ?? []), p]);
  const home = 'Free diagram chasing app that checks your steps, and a reference for homological algebra and topos theory in which every proof is an exercise.';
  add('#/', { title: 'HomeyMath: diagram chasing, homological algebra and topos theory', description: home, data: [{ '@type': 'WebSite', name: 'HomeyMath', url: site, description: home, inLanguage: 'en' }, { '@type': 'WebApplication', name: 'HomeyMath', url: site, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, featureList: ['Diagram chasing with checked steps', 'Commutative diagram editor', 'Search by diagram shape', 'Reference for homological algebra and topos theory'] }],
    main: `<div class="hero"><div><h1>Every proof here is <mark>yours</mark> to write.</h1><p>A free reference for homological algebra and topos theory, and an app for diagram chasing that checks your steps. Theorems are stated in full. Where a proof would go, there is an exercise and room to work.</p></div></div><h2>Find your way in</h2>${badges(tags.filter((t) => t.count).map((t) => t.tag))}${[...groups].map(([g, l]) => `<section><h2>${esc(g)}</h2>${list(l.map(linkPage))}</section>`).join('')}` });
  return out;
}

/** The whole document around a page. */
export function document(shell, site, path, p) {
  const base = new URL(site).pathname, at = new URL(path, site).href, meta = (k, v, by = 'name') => (v ? `  <meta ${by}="${k}" content="${esc(v)}">\n` : '');
  const top = [`  <base href="${esc(base)}">\n`, p.quiet ? meta('robots', 'noindex') : `  <link rel="canonical" href="${esc(at)}">\n`,
    path === '' ? meta('google-site-verification', config.googleVerification) + meta('msvalidate.01', config.bingVerification) : '',
    ...[['og:type', path === '' ? 'website' : 'article'], ['og:site_name', 'HomeyMath'], ['og:title', p.title.replace(/ \| HomeyMath$/, '')], ['og:description', p.description], ['og:url', at], ['og:image', new URL('assets/share.png', site).href], ['og:image:width', '1200'], ['og:image:height', '630']].map(([k, v]) => meta(k, v, 'property')), meta('twitter:card', 'summary_large_image'),
    p.data.length ? `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': p.data }).replaceAll('<', '\\u003c')}</script>\n` : ''].join('');
  const put = (s, from, to) => { if (!from.test(s)) throw new Error(`index.html has changed: ${from}`); return s.replace(from, () => to); };
  let s = put(shell, /  <meta charset="utf-8">\n/, `  <meta charset="utf-8">\n${top}`);
  s = put(s, /<title>.*<\/title>/, `<title>${esc(p.title)}</title>`);
  s = put(s, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(p.description)}">`);
  s = put(s, /(<main id="main"[^>]*)>[\s\S]*?<\/main>/, `${shell.match(/(<main id="main"[^>]*)>/)[1]} data-page="${esc(path)}">${p.main}</main>`);
  return s.replace(/href="(#\/[^"]*)"/g, (_, r) => `href="${esc(base + (toPath(r) ?? r))}"`);
}
export function sitemap(site, pages) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...pages].filter(([, p]) => !p.quiet).map(([path, p]) => ` <url><loc>${esc(new URL(path, site).href)}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const dir = process.argv[2] ?? '_site', site = process.env.SITE_URL ?? siteUrl(process.env.GITHUB_REPOSITORY ?? `${config.owner || 'someone'}/${config.repo}`);
  const shell = readFileSync(existsSync(join(dir, 'index.html')) ? join(dir, 'index.html') : join(root, 'index.html'), 'utf8'), pages = render(site);
  for (const [path, p] of pages) { mkdirSync(join(dir, path), { recursive: true }); writeFileSync(join(dir, path, 'index.html'), document(shell, site, path, p)); }
  writeFileSync(join(dir, '404.html'), document(shell, site, '404', { title: 'HomeyMath', description: 'Page not found', quiet: true, data: [], main: '<p class="py-5">Loading…</p>' }));
  writeFileSync(join(dir, 'sitemap.xml'), sitemap(site, pages));
  console.log(`Wrote ${pages.size} pages for ${site}, ${[...pages.values()].filter((p) => !p.quiet).length} of them in the sitemap.`);
}
