// Comments on anything that is stored in a file: a proof, a rule, a category, a functor, a diagram. Like every change, they become a GitHub issue.
import { h, propose, noteField, noteValue } from './propose.js';
import { roomy } from './draw.js';
import { badges } from './badges.js';
import { getJson, titleOf } from './quiver.js';

/** target: {path, name}. parts: [{label, q, meta}], the diagrams the comment may be about. at: which of them it starts with. */
export function comment({ path, name }, parts = [], at = -1) {
  const shown = h('div', {}), pick = h('select', { className: 'form-select', id: 'comment-about', onchange: () => show() }, h('option', { value: -1, textContent: 'All of it' }), ...parts.map((p, i) => h('option', { value: i, textContent: p.label })));
  const show = () => { const p = parts[pick.value]; shown.replaceChildren(...(p ? [h('div', { className: 'pic-wrap comment-pic' }, h('div', { className: 'match-pic' }, roomy(p.q, 430, p.meta.commutes)), badges({ ...p.meta, category: p.meta.category ?? p.meta.categories?.[0] }, { link: false, q: p.q }))] : [])); };
  pick.value = String(at); show();
  propose({
    title: `Comment on “${name}”`,
    body: [parts.length ? h('div', { className: 'comment-about' }, h('label', { className: 'form-label', htmlFor: 'comment-about', textContent: 'About' }), pick) : '', shown, noteField('Your comment')],
    build: () => {
      const p = parts[pick.value], note = noteValue();
      return note.trim() ? { meta: { action: 'comment', path, name, ...(p && { about: p.label }) }, blocks: p ? { diagram: JSON.stringify(p.q) } : {}, note } : 'Write a comment first.';
    },
  });
}
export const commentButton = (target, parts = () => []) => h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: 'Comment', onclick: () => comment(target, parts()) });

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
