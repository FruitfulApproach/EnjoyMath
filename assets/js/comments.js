// Comments on anything that is stored in a file: a proof, a rule, a category, a functor, a diagram. Like every change, they become a GitHub issue.
import { h, propose, noteField, noteValue } from './propose.js';
import { roomy } from './draw.js';
import { badges } from './badges.js';
import { getJson, titleOf } from './quiver.js';
import { here } from './nav.js';
import { toPath } from './routes.js';

/** target: {path, name}. parts: [{label, q, meta}], the diagrams the comment may be about. at: which of them it starts with. */
export function comment({ path, name, page }, parts = [], at = -1) {
  const shown = h('div', {}), pick = h('select', { className: 'form-select', id: 'comment-about', onchange: () => show() }, h('option', { value: -1, textContent: 'All of it' }), ...parts.map((p, i) => h('option', { value: i, textContent: p.label })));
  const show = () => { const p = parts[pick.value]; shown.replaceChildren(...(p ? [h('div', { className: 'pic-wrap comment-pic' }, h('div', { className: 'match-pic' }, roomy(p.q, 430, p.meta.commutes)), badges({ ...p.meta, category: p.meta.category ?? p.meta.categories?.[0] }, { link: false, q: p.q }))] : [])); };
  pick.value = String(at); show();
  propose({
    title: `Comment on “${name}”`,
    body: [parts.length ? h('div', { className: 'comment-about' }, h('label', { className: 'form-label', htmlFor: 'comment-about', textContent: 'About' }), pick) : '', shown, noteField('Your comment')],
    build: () => {
      const p = parts[pick.value], note = noteValue();
      return note.trim() ? { meta: { action: 'comment', path, name, ...(page && { page }), ...(p && { about: p.label }) }, blocks: p ? { diagram: JSON.stringify(p.q) } : {}, note } : 'Write a comment first.';
    },
  });
}
export const commentButton = (target, parts = () => []) => h('button', { type: 'button', className: 'btn btn-outline-primary is-comment', textContent: 'Comment', onclick: () => comment(target, parts()) });

/** [path, part] for a diagram: see inplace.js for homes and about.js for parts. */
export const placeOf = (home, el = null) => (home.db ? [home.db, null] : home.page ? [home.page, el?.closest('.blk[data-key]')?.dataset.key ?? null] : home.rule ? [`rule_db/${home.rule}.json`, home.step === undefined ? null : home.step + 1] : [`chase_db/${home.chase.join('/')}.json`, home.step === undefined ? null : home.step + 1]);
/** A comment on one diagram, from its own menu. home: see inplace.js. */
export async function commentOnDiagram(home, q, meta) {
  const [path] = placeOf(home);
  let name = titleOf(path.replace(/\.md$/, ''));
  if (home.db) name = meta.name || name; else if (home.page) name = ((await getJson('content/index.json')) ?? []).find((p) => p.path === path)?.title ?? name; else name = (await getJson(path))?.title ?? name;
  const label = home.step === undefined ? 'This diagram' : `${home.rule ? 'Diagram' : 'Step'} ${home.step + 1}`;
  comment({ path, name }, [{ label, q, meta }], 0);
}

/** An answer to a proposal, which goes under it on GitHub. */
export const replyButton = (issue) => h('button', { type: 'button', className: 'btn btn-outline-primary is-comment', textContent: 'Comment', onclick: () => propose({
  title: `Comment on proposal #${issue}`, body: [noteField('Your comment')],
  build: () => { const note = noteValue(); return note.trim() ? { meta: { action: 'reply', issue: Number(issue) }, note } : 'Write a comment first.'; },
}) });

const FORMS = { new: 'Write a page', 'new-rule': 'Write a rule', edit: 'The page editor', 'edit-rule': 'The rule editor', prove: 'The prover' };
/** What the page on screen is called in a comment about it. */
function pageName(main) {
  const route = here(), view = route.split('/')[1] ?? '', h1 = main.querySelector('h1');
  if (route === '#/') return 'The front page';
  const tab = main.querySelector('.page-head.is-tabbed .nav-link.active');
  if (tab) return `${h1.textContent.trim()}: ${tab.textContent.replace(/ \(\d+\)$/, '').toLowerCase()}`;
  if (main.querySelector('.page-head.is-tabbed')) return document.title.replace(/ · HomeyMath$/, '');
  return FORMS[view] ?? (h1 && !h1.querySelector('.katex') ? h1.textContent.trim() : document.title.replace(/ · HomeyMath$/, ''));
}
/** Every page can be commented on. One that has no button of its own for it gets one: beside its title, or at its end. */
export function commentable(main) {
  if (main.querySelector('.is-comment')) return;
  const page = here(), target = { path: toPath(page)?.split('#')[0] || page.slice(2) || 'index.html', name: pageName(main), page }, head = main.querySelector('.page-head');
  if (!head) { const foot = main.querySelector(':scope > .home-foot'), bar = h('div', { className: 'page-comment' }, h('span', { textContent: 'Something wrong or missing here?' }), commentButton(target)); if (foot) foot.before(bar); else main.append(bar); return; }
  let acts = head.querySelector('.page-acts');
  if (!acts) { acts = h('div', { className: 'page-acts' }); const tabs = head.querySelector(':scope > nav'); if (tabs) tabs.before(acts); else head.append(acts); }
  acts.append(commentButton(target));
}
