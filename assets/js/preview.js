// A proposal, rendered: what the GitHub issue would put on the site, readable by a person.
// Anyone can open an issue, so everything in it is treated as untrusted.
import { siteFetch } from './source.js';
import { parseIssue, PAGE_PATH, RULE_PATH, DIAGRAM_PATH, frontMatter, metaPath } from './format.js';
import { validate } from './qjson.js';
import { validateCategory, metaOf } from './categories.js';
import { validateFunctor } from './functors.js';
import { symbol, validateAdjunction } from './adjunctions.js';
import { validateRule } from './rule.js';
import { renderInto } from './render.js';
import { badges, functor, tex, typesLine, withMath } from './badges.js';
import { typesOf } from './types.js';
import { withActions } from './actions.js';
import { roomy } from './draw.js';
import { validateChase, CHASE_PATH } from './chase.js';
import { chasePreview } from './chases.js';
import { citation, loadBib } from './citations.js';
import { validateCitation } from './cite.js';
import { validateTag } from './tags.js';
import { person } from './credits.js';
import { h, repoUrl } from './propose.js';

const link = (href, text, extra = {}) => h('a', { href, textContent: text, ...extra });
const part = (title, ...body) => h('section', { className: 'fct-part' }, h('h2', { textContent: title }), ...body);
const prose = (md) => { const d = h('div', { className: 'prose' }); renderInto(d, md); return d; };
const page = (src) => { const { data, body } = frontMatter(src); return [h('h3', { textContent: data.title ?? 'Untitled' }), prose(body)]; };
const picture = (q, meta, cls = 'proposal-pic') => h('figure', { className: cls }, withActions(h('div', { className: 'match-pic' }, roomy(q, cls === 'step' ? 290 : 900, meta.commutes)), q, { commutes: meta.commutes, category: meta.category ?? meta.categories?.[0] ?? 'any' }), h('figcaption', {}, badges(meta, { link: false, q })));

async function file(path) {
  const r = await siteFetch(path, { cache: 'no-cache' });
  return r.ok ? r.text() : null;
}
const gone = () => h('p', { textContent: 'It is no longer on the site.' });
const json = async (path) => { const t = await file(path); return t === null ? null : JSON.parse(t); };

async function rule(r) {
  await loadBib();
  return [h('h3', { textContent: r.title }), r.description ? prose(r.description) : '', part(r.proof ? 'Proof by exercise' : 'Proof omitted', ...(r.proof ? [prose(r.proof)] : [])),
    r.citations ? part('References', h('ol', {}, ...r.citations.map((c) => h('li', {}, citation(c))))) : '',
    h('div', { className: 'chain' }, ...r.steps.map((s, i) => h('div', { className: 'link' }, i ? h('span', { className: 'implies' }, tex('\\Longrightarrow')) : '', picture(s.diagram, s, 'step'))))];
}

/** The content of a proposal as nodes. Throws if it is malformed. */
async function content({ meta, blocks }) {
  const safe = (re) => (typeof meta.path === 'string' && re.test(meta.path) && !meta.path.includes('..') ? meta.path : null);
  const cats = { commutes: meta.commutes !== false, categories: (Array.isArray(meta.categories) ? meta.categories : []).filter((c) => /^[a-z0-9-]+$/.test(c)) };
  switch (meta.action) {
    case 'add-diagram': return [picture(validate(JSON.parse(blocks.diagram)), cats)];
    case 'edit-diagram': case 'delete-diagram': {
      const p = safe(DIAGRAM_PATH), q = p && await json(p);
      if (!q) return [gone()];
      const now = (await json(metaPath(p))) ?? { commutes: true, categories: ['any'] };
      if (meta.action === 'delete-diagram') return [picture(validate(q), now)];
      const next = { ...cats, name: String(meta.name ?? now.name ?? '').slice(0, 80) };
      return blocks.diagram ? [part('Now', picture(validate(q), now)), part('Proposed', picture(validate(JSON.parse(blocks.diagram)), next))] : [picture(validate(q), next)];
    }
    case 'new-page': case 'edit-page': return page(blocks.page ?? '');
    case 'edit-block': return [part('Now reads', prose(blocks.original ?? '')), part('Proposed', prose(blocks.replacement ?? ''))];
    case 'comment': {
      if (blocks.passage) return [part('About this passage', prose(blocks.passage))];
      const p = safe(RULE_PATH) ?? safe(CHASE_PATH) ?? safe(PAGE_PATH), other = String(meta.path ?? '').match(/^(cat|fct|adj)_db\/([a-z0-9-]+)\.json$/);
      const to = p?.startsWith('rule_db') ? `#/rules/${p.slice(8, -5)}` : p?.startsWith('chase_db') ? `#/chases/${p.slice(9, -5)}` : p ? `#/read/${p.slice(8, -3)}` : other ? `#/${{ cat: 'categories', fct: 'functors', adj: 'adjunctions' }[other[1]]}/${other[2]}` : '#/diagrams';
      const q = blocks.diagram && validate(JSON.parse(blocks.diagram));
      return [h('p', {}, 'About ', link(to, String(meta.name ?? 'this')), meta.about ? `, ${String(meta.about).toLowerCase()}` : ''), q ? h('div', { className: 'proposal-pic' }, h('div', { className: 'match-pic' }, roomy(q, 900))) : ''];
    }
    case 'delete-page': { const p = safe(PAGE_PATH), t = p && await file(p); return t ? page(t) : [gone()]; }
    case 'add-category': case 'edit-category': {
      const c = validateCategory(JSON.parse(blocks.category));
      return [h('h3', {}, tex(c.name)), h('p', { textContent: `${c.size} ${c.structure}`.trim() }), typesLine(typesOf([c.name], c.where)) ?? '', prose(c.description)];
    }
    case 'add-functor': case 'edit-functor': {
      const f = validateFunctor(JSON.parse(blocks.functor));
      return [h('h3', {}, tex(f.notation.replaceAll('.', '{\\cdot}'))), h('p', { textContent: `${f.variance}, from “${f.domain}” to “${f.codomain}”` }), typesLine(typesOf([f.notation], f.where)) ?? '', prose(f.description)];
    }
    case 'add-adjunction': case 'edit-adjunction': {
      const x = validateAdjunction(JSON.parse(blocks.adjunction)), F = functor(x.left), G = functor(x.right);
      return [h('h3', { textContent: x.name }), h('p', {}, F && G ? tex(symbol(F, G)) : `${x.left} ⊣ ${x.right}`), prose(x.description)];
    }
    case 'add-rule': case 'edit-rule': return rule(validateRule(JSON.parse(blocks.rule)));
    case 'delete-rule': { const p = safe(RULE_PATH), r = p && await json(p); return r ? rule(validateRule(r)) : [gone()]; }
    case 'add-chase': case 'edit-chase': return chasePreview(validateChase(JSON.parse(blocks.chase)));
    case 'delete-chase': { const p = safe(CHASE_PATH), c = p && await json(p); return c ? chasePreview(validateChase(c)) : [gone()]; }
    case 'add-citation': { await loadBib(); const p = safe(RULE_PATH) ?? safe(CHASE_PATH); return [h('p', {}, citation(validateCitation(JSON.parse(blocks.citation)))), p ? h('p', {}, 'For ', link(p.startsWith('rule_db') ? `#/rules/${p.slice(8, -5)}` : `#/chases/${p.slice(9, -5)}`, String(meta.name ?? p))) : gone()]; }
    case 'add-tag': case 'edit-tag': { const t = validateTag(JSON.parse(blocks.tag)); return [h('div', { className: 'cd-badges' }, h('span', { className: 'cd-badge is-topic' }, withMath(t.title ?? t.name))), t.description ? h('p', { className: 'mt-3', textContent: t.description }) : '']; }
    case 'edit-tags': {
      const p = safe(RULE_PATH) ?? safe(CHASE_PATH) ?? safe(PAGE_PATH) ?? safe(DIAGRAM_PATH), list = (l) => (Array.isArray(l) ? l.slice(0, 20).map((t) => { const x = validateTag({ name: t }); return x.title ?? x.name; }) : []);
      const row = (title, tags) => (tags.length ? part(title, h('div', { className: 'cd-badges' }, ...tags.map((t) => h('span', { className: 'cd-badge is-topic', textContent: t })))) : '');
      const to = p?.startsWith('rule_db') ? `#/rules/${p.slice(8, -5)}` : p?.startsWith('chase_db') ? `#/chases/${p.slice(9, -5)}` : p?.startsWith('content') ? `#/read/${p.slice(8, -3)}${/^[0-9a-f]{12}$/.test(meta.key ?? '') ? `@${meta.key}` : ''}` : null;
      const q = p?.startsWith('cd_db') && await json(p);
      return [row('Add', list(meta.add)), row('Take off', list(meta.remove)), p ? h('p', { className: 'mt-3' }, 'On ', to ? link(to, String(meta.name ?? p)) : String(meta.name ?? p)) : gone(), q ? picture(validate(q), (await json(metaPath(p))) ?? { commutes: true, categories: ['any'] }) : ''];
    }
    default: return [];
  }
}

export async function proposalView(main, number) {
  if (!/^\d{1,9}$/.test(number) || !repoUrl) throw new Error('404');
  const issueUrl = `${repoUrl}/issues/${number}`;
  const say = (title, text) => main.replaceChildren(h('div', { className: 'lede' }, h('h1', { textContent: title }), h('p', {}, `${text} `, link(issueUrl, 'Open it on GitHub'))));
  say(`Proposal #${number}`, 'Loading…');
  const r = await fetch(`${repoUrl.replace('https://github.com/', 'https://api.github.com/repos/')}/issues/${number}`, { headers: { accept: 'application/vnd.github+json' } });
  if (!r.ok) return say(`Proposal #${number}`, r.status === 403 || r.status === 429 ? 'GitHub is limiting requests from your network. Try again in a while.' : 'GitHub did not return this issue.');
  const issue = await r.json(), proposal = !issue.pull_request && parseIssue(issue.body);
  if (!proposal) return say(`Issue #${number}`, 'This issue holds no proposal.');
  let nodes;
  try { nodes = await content(proposal); } catch (e) { console.error(e); return say(`Proposal #${number}`, 'This proposal is not well formed, so it cannot be drawn.'); }
  const note = issue.body.replace(/\r\n?/g, '\n').split('\n\nNote:\n\n')[1];
  const published = issue.labels.some((l) => l.name === 'accepted');
  const state = published ? 'Accepted' : issue.state === 'open' ? 'Waiting for approval' : 'Closed without being published';
  main.replaceChildren(
    h('header', { className: 'page-head' }, h('div', {},
      h('p', { className: 'quiet' }, `Proposal #${number} by `, person(issue.user.login), ` · ${state}${published ? '' : ' · not part of the site'}`),
      h('h1', { textContent: issue.title })),
    h('div', { className: 'page-acts' }, h('a', { className: 'btn btn-outline-primary', href: issueUrl, textContent: 'Discuss on GitHub' }))),
    ...nodes, ...(note ? [part('Note', h('p', { textContent: note }))] : []));
  document.title = `Proposal #${number} · HomeyMath`;
}
