import { inWords } from './types.js';
import config from '../../config.js';
import { phrase } from './categories.js';
import { exactPhrase } from './exact.js';
import { hasCycle, CYCLE_NOTE } from './cycles.js';
import { tagSlug, tagWords } from './tags.js';
import { h } from './propose.js';

let fcts = [];
export const setFunctors = (all) => { fcts = all; };
export const functors = () => fcts;
export const functor = (slug) => fcts.find((f) => f.slug === slug);

// Topics are gold, so they are never taken for the badges that say something about a diagram.
let known = [];
export const setTopics = (all) => { known = all; };
export const topics = () => known;
/** As written, perhaps with $…$. To show it, use topicTitle; where only words can stand, topicName. */
export const topicSource = (tag) => { const t = known.find((x) => x.tag === tag); return t?.title ?? t?.name ?? tag; };
export const topicName = (tag) => tagWords(topicSource(tag));
export const topicTitle = (tag) => withMath(topicSource(tag));
export const topicUrl = (tag) => `#/tags/${tagSlug(tag)}`;
export const topicBadge = (tag, link = true) => h(link ? 'a' : 'span', { className: 'cd-badge is-topic', ...(link && { href: topicUrl(tag) }) }, topicTitle(tag));

let list = [];
export const setCategories = (all) => { list = all; };
export const categories = () => list;
// A category that was proposed but isn't published yet still gets a readable badge.
export const category = (slug) => list.find((c) => c.slug === slug) ?? { slug, name: `\\text{${slug}}`, structure: 'category', size: '', missing: true };

export function tex(source) {
  const s = h('span', { className: 'cat-name' });
  katex.render(source, s, { throwOnError: false, macros: { ...config.macros } });
  return s;
}
/** One line of text with its $…$ typeset. */
export const withMath = (text) => h('span', { className: 'with-math' }, ...String(text).split('$').flatMap((x, i, all) => (!x ? [] : i % 2 && i < all.length - 1 ? [tex(x)] : [i % 2 ? `$${x}` : x])));
/** With a link, it leads to the remark that says what it means. */
export const commutesBadge = (on, link = false) => h(link ? 'a' : 'span', { className: `cd-badge ${on ? 'is-commutes' : 'is-not'}`, textContent: on ? 'Commutes' : 'Non-commutative', ...(link && { href: `#/read/remarks/${on ? 'commutes' : 'non-commutative'}`, title: 'What does this mean?' }) });
/** "n ∈ ℕ, k is a field": what the letters stand for. Letters without a type are integers. */
export function typesLine(list) {
  if (!list.length) return null;
  const words = (t) => t.split('$').flatMap((x, i) => (x ? [i % 2 ? tex(x) : x] : []));
  return h('p', { className: 'types' }, h('a', { href: '#/read/remarks/types-of-variables', textContent: 'Variables' }), ': ', ...list.flatMap((x, i) => [i ? ', ' : '', ...(inWords(x.type) ? [tex(x.name), ' is ', ...words(x.type)] : [tex(`${x.name} \\in ${x.type.replace(/^\$|\$$/g, '')}`)])]));
}
export function categoryBadge(slug, { link = true, short = false } = {}) {
  const c = category(slug);
  return h(link ? 'a' : 'span', { className: 'cd-badge is-category', ...(link && { href: `#/categories/${slug}` }) }, ...(short ? [] : [`${phrase(c)} `]), tex(c.name));
}

/** meta is {commutes, category} on a page, or {commutes, categories} in the database. */
export const cycleBadge = () => h('span', { className: 'cd-badge is-cycle', textContent: 'Has a cycle', title: CYCLE_NOTE });
export function exactBadge(s) {
  const e = exactPhrase(s);
  return e && h('span', { className: 'cd-badge is-exact', title: 'The image of each arrow is the kernel of the next' }, e.text, e.at.length ? h('span', {}, ...e.at.flatMap((o, i) => [i ? ', ' : '', tex(o)])) : null);
}
export function badges(meta, { link = true, short = false, q = null } = {}) {
  const box = h('div', { className: 'cd-badges' }, commutesBadge(meta.commutes, link));
  if (meta.name && !short) box.prepend(h('span', { className: 'cd-name', textContent: meta.name }));
  if (meta.categories?.length > 1) box.append(h('span', { className: 'cd-valid' }, 'Valid in ', ...meta.categories.map((s) => categoryBadge(s, { link, short: true }))));
  else box.append(categoryBadge(meta.category ?? meta.categories?.[0] ?? 'any', { link, short }));
  if (q && meta.exact) { const e = exactBadge({ diagram: q, exact: meta.exact }); if (e) box.append(e); }
  if (q && meta.commutes && hasCycle(q)) box.append(cycleBadge());
  return box;
}

let ids = 0;
/** The switch itself, with the badge it controls. */
export function commutesSwitch(on, onchange = () => {}) {
  const id = `commutes-${++ids}`, out = h('label', { className: 'form-check-label', htmlFor: id }, commutesBadge(on));
  const box = h('input', { type: 'checkbox', className: 'form-check-input', id, checked: on, role: 'switch', ariaLabel: 'Commutes' });
  box.onchange = () => { out.replaceChildren(commutesBadge(box.checked)); onchange(box.checked); };
  const el = h('div', { className: 'form-check form-switch commutes-switch' }, box, out);
  return { el, get value() { return box.checked; }, set value(v) { box.checked = v; out.replaceChildren(commutesBadge(v)); } };
}

/** Tick boxes for the set of categories a diagram is valid in. */
export function categoryPicker(chosen) {
  const boxes = list.map((c) => {
    const box = h('input', { type: 'checkbox', className: 'form-check-input', id: `valid-${c.slug}`, value: c.slug, checked: chosen.includes(c.slug) });
    return { box, row: h('div', { className: 'form-check' }, box, h('label', { className: 'form-check-label', htmlFor: box.id }, tex(c.name), h('span', { className: 'quiet', textContent: c.structure }))) };
  });
  boxes.sort((a, b) => b.box.checked - a.box.checked);
  return { el: h('fieldset', { className: 'mb-3' }, h('legend', { className: 'form-label', textContent: 'Valid in' }), h('div', { className: 'cat-picker' }, ...boxes.map((b) => b.row))),
    get value() { return boxes.filter((b) => b.box.checked).map((b) => b.box.value); } };
}
