// Remarks: short pieces of prose with a page of their own, which can also hang on a place in the site and are shown there.
import { siteFetch } from './source.js';
import { h } from './propose.js';
import { getJson, titleOf } from './quiver.js';
import { frontMatter } from './format.js';
import { renderInto } from './render.js';
import { roomy } from './draw.js';
import { aboutText, parseAbout } from './about.js';
import { SLUG } from './categories.js';
import { tagWords } from './tags.js';

let all = [];
export const setRemarks = (pages) => { all = pages.filter((p) => p.path.startsWith('content/remarks/')).map((p) => ({ ...p, on: (p.about ?? []).flatMap((x) => { try { return parseAbout(x); } catch { return []; } }) })); };
const routeOf = (path) => `#/read/${path.replace(/^content\/|\.md$/g, '')}`;
export const writeAbout = (path, at = null) => `#/new/remark/${aboutText({ path, at: at && String(at) })}`;
/** Remarks on exactly this place. */
export const remarksOn = (path, at = null) => all.filter((r) => r.on.some((x) => x.path === path && x.at === (at && String(at))));
/** Every remark on a file and its parts, as [remark, part]. */
const under = (path) => all.flatMap((r) => r.on.filter((x) => x.path === path).map((x) => [r, x.at]));

/** One remark, folded unless it is short. It is read when it is opened. */
function card(r, where = '') {
  const body = h('div', { className: 'prose' }), box = h('details', { className: 'remark' }, h('summary', {}, h('span', { className: 'remark-kind', textContent: where ? `Remark on ${where}` : 'Remark' }), h('span', { className: 'remark-title', textContent: r.title })), body);
  let read = false;
  const open = async () => {
    if (read) return; read = true;
    try {
      const got = await siteFetch(r.path, { cache: 'no-cache' }); if (!got.ok) throw new Error(got.status);
      renderInto(body, frontMatter(await got.text()).body);
    } catch { body.replaceChildren(h('p', { textContent: 'It could not be read. Try again later.' })); read = false; }
    body.after(h('p', { className: 'quiet remark-foot' }, h('a', { href: routeOf(r.path), textContent: 'Open this remark' })));
  };
  box.addEventListener('toggle', () => { if (box.open) open(); });
  if (r.short) box.open = true;
  return box;
}
export const addRemark = (path, at, name, cls = 'btn btn-link btn-sm') => h('a', { className: cls, href: writeAbout(path, at), textContent: '+ Remark', title: `Write a remark on ${name}` });

/**
 * The remarks on a place and a way to add one.
 * loose: also those on parts that found no place of their own. placed: the parts that did. add: false for none.
 */
export function remarkSlot(path, { at = null, name = 'this', loose = false, placed = [], part = 'part', add = true } = {}) {
  const mine = remarksOn(path, at).map((r) => card(r)), rest = loose ? under(path).filter(([, x]) => x && !placed.includes(x)).map(([r, x]) => card(r, /^\d+$/.test(x) ? `${part} ${x}` : '')) : [];
  if (!mine.length && !rest.length && !add) return null;
  return h('div', { className: 'remarks' }, ...mine, ...rest, add ? addRemark(path, at, name) : null);
}
/** Only their names, where there is little room. */
export const remarkLinks = (path) => { const l = remarksOn(path); return l.length ? h('p', { className: 'quiet' }, 'Remarks: ', ...l.flatMap((r, i) => [i ? ', ' : '', h('a', { href: routeOf(r.path), textContent: r.title })])) : null; };

/** What a remark is about, for its page and its editor: {text, href, q?, meta?}. */
export async function describe({ path, at }) {
  const base = path.replace(/\.(json|md)$/, ''), [dir, ...rest] = base.split('/');
  try {
    if (dir === 'content') { const p = ((await getJson('content/index.json')) ?? []).find((x) => x.path === path); return { text: at ? `a statement in ${p.title}` : p.title, href: `${routeOf(path)}${at ? `@${at}` : ''}` }; }
    const d = await getJson(path); if (!d) throw new Error('gone');
    const s = at && d.steps?.[at - 1], more = s ? { q: s.diagram, meta: s } : {};
    if (dir === 'rule_db') return { text: `${at ? `diagram ${at} of ` : ''}the rule “${d.title}”`, href: `#/rules/${rest[0]}`, ...more };
    if (dir === 'chase_db') return { text: `${at ? `step ${at} of ` : ''}the proof “${d.title}”`, href: `#/chases/${rest.join('/')}`, ...more };
    if (dir === 'fct_db') return { text: `the functor “${d.name}”`, href: `#/functors/${rest[0]}` };
    if (dir === 'adj_db') return { text: `the adjunction “${d.name}”`, href: `#/adjunctions/${rest[0]}` };
    if (dir === 'cat_db') { const { plainName } = await import('./categories.js'); return { text: `the category ${plainName(d.name)}`, href: `#/categories/${rest[0]}` }; }
    if (dir === 'tag_db') return { text: `the topic “${tagWords(d.title ?? d.name)}”`, href: `#/tags/${rest[0]}` };
    const m = (await getJson(path.replace(/\.json$/, '.meta.json'))) ?? {};
    return { text: `the diagram “${m.name ?? titleOf(path)}”`, href: '#/diagrams', q: d, meta: { commutes: m.commutes !== false } };
  } catch { return { text: 'something that is no longer on the site', href: null }; }
}
/** "On step 2 of the proof …", with links. picture: also draw the diagram it is about. */
export function aboutLine(about, { picture = false, off = null } = {}) {
  const box = h('div', { className: 'about-line' });
  about.forEach(async (a) => {
    const row = h('p', {}, 'On …'); box.append(row);
    const d = await describe(a);
    row.replaceChildren('On ', d.href ? h('a', { href: d.href, textContent: d.text }) : d.text, off ? h('button', { type: 'button', className: 'btn btn-link btn-sm', textContent: 'Detach', title: 'Keep the remark, but no longer show it there', onclick: () => { off(a); row.remove(); pic?.remove(); } }) : '');
    const pic = picture && d.q ? h('div', { className: 'match-pic' }, roomy(d.q, 300, d.meta.commutes)) : null;
    if (pic) row.after(pic);
  });
  return box;
}

/** Pick a rule to refer to. done(markdown). */
export async function pickRule(done) {
  const rules = (await getJson('rule_db/index.json')) ?? [], el = document.getElementById('info-modal'), list = h('div', { className: 'rule-pick' });
  const modal = bootstrap.Modal.getOrCreateInstance(el);
  const find = h('input', { type: 'search', className: 'form-control mb-3', placeholder: `Find one of ${rules.length} rules`, ariaLabel: 'Find a rule', oninput: () => draw() });
  const draw = () => { const w = find.value.trim().toLowerCase().split(/\s+/); list.replaceChildren(...rules.filter((r) => SLUG.test(r.slug) && w.every((x) => `${r.title} ${(r.tags ?? []).join(' ')}`.toLowerCase().includes(x))).map((r) => h('button', { type: 'button', textContent: r.title, onclick: () => { el.addEventListener('hidden.bs.modal', () => done(`[${r.title.replace(/[[\]]/g, '')}](#/rules/${r.slug})`), { once: true }); modal.hide(); } }))); };
  draw();
  document.getElementById('info-title').textContent = 'Refer to a rule';
  document.getElementById('info-body').replaceChildren(find, list);
  el.addEventListener('shown.bs.modal', () => find.focus(), { once: true });
  modal.show();
}
