// #/remarks: the remarks with a page of their own, and those that are part of a page, a rule, a proof and so on.
import { h } from './propose.js';
import { getJson } from './quiver.js';
import { tex, withMath } from './badges.js';
import { lazy } from './lazy.js';
import { renderInto } from './render.js';
import { aboutLine } from './remarks.js';
import { parseAbout } from './about.js';

const TABS = [['', 'Written as remarks'], ['pages', 'In pages'], ['rules', 'On rules'], ['proofs', 'On proofs'], ['categories', 'On categories'], ['functors', 'On functors'], ['adjunctions', 'On adjunctions'], ['topics', 'On topics']];
const text = (md) => { const d = h('div', { className: 'prose' }); renderInto(d, md); return d; };

export async function remarksView(main, tab, written, date) {
  if (!TABS.some(([t]) => t === tab)) throw new Error('404');
  const own = (await getJson('remarks.json')) ?? [], many = (t) => (t ? own.filter((r) => r.kind === t).length : written.length);
  const items = tab ? own.filter((r) => r.kind === tab).map((r) => ({ hay: `${r.title ?? ''} ${r.of} ${r.text}`, fill: () => [h('h2', {}, h('a', { href: r.route }, r.title ?? (tab === 'categories' ? tex(r.of) : tab === 'topics' ? withMath(r.of) : r.of))), r.title ? h('p', { className: 'quiet mb-1', textContent: `In ${r.of}` }) : null, text(r.text)] }))
    : written.map((p) => ({ hay: `${p.title} ${p.summary ?? ''} ${(p.tags ?? []).join(' ')}`, fill: () => [h('h2', {}, h('a', { href: `#/read/${p.path.slice(8, -3)}`, textContent: p.title })), p.date ? h('p', { className: 'quiet mb-1', textContent: date(p.date) }) : null, p.summary ? h('p', { className: 'mb-1', textContent: p.summary }) : null, p.about ? aboutLine(p.about.map((x) => parseAbout(x)[0])) : null] }));
  const none = h('p', { textContent: items.length ? 'No remark matches that.' : 'Nothing here yet.', hidden: items.length > 0 }), els = items.map((x) => lazy(h('article', { className: 'remark-item' }), () => x.fill().filter(Boolean)));
  document.title = 'Remarks · HomeyMath';
  main.replaceChildren(h('header', { className: 'page-head is-tabbed' }, h('div', {}, h('h1', { textContent: 'Remarks' }), h('p', { textContent: 'All the prose on the site. To add a remark to a rule, a proof step or a statement, press “+ Remark” in that place.' })),
    h('div', { className: 'page-acts' }, h('a', { className: 'btn btn-secondary', href: '#/new/remark', textContent: 'Write a remark' })),
    h('nav', { className: 'nav nav-tabs', ariaLabel: 'Kinds of remarks' }, ...TABS.map(([t, name]) => { const a = h('a', { className: `nav-link${t === tab ? ' active' : ''}`, href: t ? `#/remarks/${t}` : '#/remarks', textContent: `${name} (${many(t)})` }); if (t === tab) a.setAttribute('aria-current', 'page'); return a; }))),
  items.length > 8 ? h('input', { type: 'search', className: 'form-control cat-filter mt-3', placeholder: `Filter ${items.length} remarks`, ariaLabel: 'Filter remarks', oninput: (e) => { const w = e.target.value.trim().toLowerCase().split(/\s+/); let n = 0; items.forEach((x, i) => { const on = w.every((y) => x.hay.toLowerCase().includes(y)); els[i].hidden = !on; if (on) n++; }); none.hidden = n > 0; } }) : '',
  h('div', { className: 'remark-list' }, ...els), none);
}
