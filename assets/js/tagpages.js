// #/tags lists every topic; #/tags/<tag> shows what there is under one.
import { h } from './propose.js';
import { card, getJson } from './quiver.js';
import { topicBadge, topicName } from './badges.js';
import { ruleList } from './rules.js';
import { chasesTagged } from './chases.js';
import { tagSlug } from './tags.js';
import { addTag, tagHeading } from './tagging.js';
import { amount } from './cloud.js';
import { ownRemark } from './own.js';
import { commentButton } from './comments.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const button = () => h('button', { type: 'button', className: 'btn btn-secondary', textContent: 'Ask for a new tag', onclick: addTag });
export async function tagsView(main) {
  const tags = (await getJson('tags.json')) ?? [];
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('h1', { textContent: 'Topics' }), h('p', { textContent: 'Rules, proofs, diagrams, pages and single statements can all be tagged. Use “+ Tag” beside any of them.' })), h('div', { className: 'page-acts' }, button())),
    h('ul', { className: 'tag-index' }, ...[...tags].sort((a, b) => topicName(a.tag).localeCompare(topicName(b.tag), 'en', { numeric: true })).map((t) => h('li', {}, topicBadge(t.tag), t.description ? h('p', { textContent: t.description }) : null, h('span', { className: 'quiet', textContent: amount(t) || 'Nothing yet' })))));
}
export async function tagView(main, arg, pages, toRoute) {
  const all = (await getJson('tags.json')) ?? [], tag = all.find((x) => tagSlug(x.tag) === tagSlug(arg))?.tag ?? arg, [tags, rules, shapes, chases] = await Promise.all([getJson('tags.json'), getJson('rule_db/index.json'), getJson('cd_db/index.json'), chasesTagged(tag)]);
  const t = (tags ?? []).find((x) => x.tag === tag), has = (x) => x.tags?.includes(tag);
  if (!t) throw new Error('404');
  const mine = (rules ?? []).filter(has), read = pages.filter(has), said = pages.flatMap((p) => (p.statements ?? []).filter(has).map((s) => ({ p, s }))), drawn = (shapes ?? []).flatMap((s) => s.files.filter(has).map((f) => ({ key: s.key, f })));
  const near = Object.entries(t.near).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k]) => topicBadge(k));
  const part = (title, ...body) => h('section', { className: 'tag-part' }, h('h2', { textContent: title }), ...body), cards = h('div', { className: 'shape-cards' });
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, h('a', { href: '#/tags', textContent: 'Topics' })), tagHeading(tag), h('p', { className: 'quiet', textContent: amount(t) })),
    h('div', { className: 'page-acts' }, commentButton({ path: `tag_db/${tagSlug(tag)}.json`, name: topicName(tag) }), h('a', { className: 'btn btn-outline-primary', href: `#/edit/remark/tag_db/${tagSlug(tag)}.json`, textContent: t.description ? 'Edit' : 'Describe it' }))),
    ownRemark(`tag_db/${tagSlug(tag)}.json`, t.description) ?? '',
    near.length ? h('div', { className: 'cd-badges topics-row' }, h('span', { className: 'quiet', textContent: 'See also' }), ...near) : '',
    t.count ? '' : h('p', { textContent: 'Nothing has this tag yet. Open a rule, a proof, a diagram or a page and use “+ Tag”.' }),
    read.length ? part('Pages', h('div', { className: 'toc' }, h('ul', {}, ...read.map((p) => h('li', {}, h('a', { href: `#/read/${toRoute(p.path)}`, textContent: p.title }), p.summary ? h('p', { textContent: p.summary }) : null))))) : '',
    said.length ? part('Statements', h('div', { className: 'toc' }, h('ul', {}, ...said.map(({ p, s }) => h('li', {}, h('a', { href: `#/read/${toRoute(p.path)}@${s.key}`, textContent: s.name || cap(s.kind) }), h('span', { className: 'quiet', textContent: `${cap(s.kind)} in ${p.title}` })))))) : '',
    drawn.length ? part('Diagrams', cards) : '', mine.length ? part('Diagram rules', ruleList(mine)) : '', chases ? part('Diagram chases', chases) : '');
  Promise.all(drawn.map(({ key, f }) => card(key, f, { inPage: true }))).then((c) => cards.append(...c));
  document.title = `${topicName(tag)} · HomeyMath`;
}
