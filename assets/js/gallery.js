// The Diagrams page: every diagram drawn on the site, grouped by shape, a page at a time.
import { h } from './propose.js';
import { badges } from './badges.js';
import { roomy } from './draw.js';
import { withActions } from './actions.js';
import { card, getJson, openQuiver } from './quiver.js';
import { describeKey } from './canon.js';
import { lazy } from './lazy.js';
import { PER_PAGE, pageList } from './pager.js';

function pager(at, last) {
  const item = (n, text, label) => h('li', { className: `page-item${n === at && !label ? ' active' : ''}${n < 1 || n > last ? ' disabled' : ''}` },
    n < 1 || n > last ? h('span', { className: 'page-link', textContent: text })
      : h('a', { className: 'page-link', href: n === 1 ? '#/diagrams' : `#/diagrams/${n}`, textContent: text, ...(label && { ariaLabel: label }), ...(n === at && !label && { ariaCurrent: 'page' }) }));
  return h('nav', { className: 'pages-nav', ariaLabel: 'Pages of diagrams' }, h('ul', { className: 'pagination flex-wrap justify-content-center' },
    item(at - 1, '←', 'Previous page'), ...pageList(at, last).map((n) => (n ? item(n, String(n)) : h('li', { className: 'page-item disabled' }, h('span', { className: 'page-link', textContent: '…' })))), item(at + 1, '→', 'Next page')));
}

/** Links to whatever draws this diagram. */
function uses(from) {
  if (!from.length) return '';
  const list = (items) => h('ul', { className: 'used-in' }, ...items.map(([route, text]) => h('li', {}, h('a', { href: route, textContent: text }))));
  return h('div', {}, list(from.slice(0, 3)), from.length > 3 ? h('details', { className: 'used-more' }, h('summary', { textContent: `and ${from.length - 3} more` }), list(from.slice(3))) : null);
}
/** A big diagram gets two columns. */
const wide = (x) => x.diagram && x.diagram[1] >= 8;
async function drawnCard(x) {
  if (x.file) {
    const art = await card(x.key, x, { inPage: true });
    art.append(uses(x.from));
    return art;
  }
  const meta = { commutes: x.commutes, category: x.category, ...(x.exact && { exact: x.exact }) };
  return h('article', { className: 'match' }, withActions(h('div', { className: 'match-pic' }, roomy(x.diagram, Math.min(wide(x) ? 590 : 290, document.documentElement.clientWidth - 70), x.commutes)), x.diagram, meta), badges(meta, { q: x.diagram }), uses(x.from));
}

export async function diagramsView(main, arg = '') {
  const all = (await getJson('diagrams.json')) ?? [];
  const last = Math.max(1, Math.ceil(all.length / PER_PAGE)), at = arg === '' ? 1 : Number(arg);
  if (!Number.isInteger(at) || at < 1 || at > last) throw new Error('404');
  const shown = all.slice((at - 1) * PER_PAGE, at * PER_PAGE), list = h('div', { className: 'shapes' });
  for (let i = 0; i < shown.length;) {
    const key = shown[i].key, group = shown.slice(i).filter((x) => x.key === key);
    i += group.length;
    const cards = group.map((x) => h('div', { className: `card-slot${wide(x) ? ' is-wide' : ''}` }));
    cards.forEach((slot, k) => lazy(slot, () => { drawnCard(group[k]).then((c) => slot.replaceChildren(c)); return []; }));
    list.append(h('section', { className: 'shape', style: `--n:${group.reduce((n, x) => n + (wide(x) ? 2 : 1), 0)}` }, h('h2', { textContent: describeKey(key) }), h('div', { className: 'shape-cards' }, ...cards)));
  }
  main.replaceChildren(h('header', { className: 'page-head' },
    h('div', {}, h('h1', { textContent: 'Diagrams' }), h('p', { textContent: 'Every diagram drawn on the site, in rules, proofs, pages and the shared database, grouped by shape. Two diagrams share a group when their objects and arrows match up, whatever the labels, arrow styles or layout.' })),
    h('div', { className: 'page-acts' }, h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: 'Add a diagram', onclick: () => openQuiver() }))),
  h('p', { className: 'quiet', textContent: all.length ? `${(at - 1) * PER_PAGE + 1}–${(at - 1) * PER_PAGE + shown.length} of ${all.length} diagrams` : 'No diagrams yet.' }),
  list, last > 1 ? pager(at, last) : '');
  if (at > 1) document.title = `Diagrams, page ${at} · EnjoyMath`;
}
