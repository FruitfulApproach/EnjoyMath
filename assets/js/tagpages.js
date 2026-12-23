// #/tags lists every subject; #/tags/<tag> shows what there is under one.
import { h } from './propose.js';
import { getJson } from './quiver.js';
import { ruleList } from './rules.js';
import { amount, tagUrl } from './cloud.js';

export async function tagsView(main) {
  const tags = (await getJson('tags.json')) ?? [];
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('h1', { textContent: 'Subjects' }), h('p', { textContent: `${tags.length} tags, in alphabetical order.` }))),
    h('ul', { className: 'tag-index' }, ...[...tags].sort((a, b) => a.tag.localeCompare(b.tag)).map((t) => h('li', {}, h('a', { href: tagUrl(t.tag), textContent: t.tag }), h('span', { className: 'quiet', textContent: amount(t) })))));
}
export async function tagView(main, arg, pages, toRoute) {
  const tag = arg.replaceAll('_', ' '), [tags, rules] = await Promise.all([getJson('tags.json'), getJson('rule_db/index.json')]);
  const t = (tags ?? []).find((x) => x.tag === tag), mine = (rules ?? []).filter((r) => r.tags?.includes(tag)), read = pages.filter((p) => p.tags?.includes(tag));
  if (!t) throw new Error('404');
  const near = Object.entries(t.near).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k]) => h('a', { href: tagUrl(k), textContent: k }));
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, h('a', { href: '#/tags', textContent: 'Subjects' })), h('h1', { textContent: tag[0].toUpperCase() + tag.slice(1) }), h('p', { textContent: amount(t) }))),
    near.length ? h('p', { className: 'tag-links' }, h('span', { className: 'quiet', textContent: 'See also' }), ...near) : '',
    read.length ? h('section', { className: 'toc' }, h('h2', { textContent: 'Pages' }), h('ul', {}, ...read.map((p) => h('li', {}, h('a', { href: `#/read/${toRoute(p.path)}`, textContent: p.title }), p.summary ? h('p', { textContent: p.summary }) : null)))) : '',
    mine.length ? h('section', { className: 'tag-rules' }, h('h2', { textContent: 'Diagram rules' }), ruleList(mine)) : '');
  document.title = `${tag} · EnjoyMath`;
}
