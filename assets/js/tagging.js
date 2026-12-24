// Tagging anything, and asking for a new tag. Both end in a GitHub issue, like every other change.
import { h, propose, send, noteField, noteValue } from './propose.js';
import { categories, category, tex, topicBadge, topics } from './badges.js';
import { plainName } from './categories.js';
import { CYCLE_NOTE, hasCycle } from './cycles.js';
import { MOST, validateTag, validateTags } from './tags.js';

/**
 * The topics of something, and a button that turns the row into an editor on the spot.
 * target: {path, name, statement?, key?, details?}. details {commutes, categories, q}: a stored diagram, whose badges are edited along with them.
 */
export function tagRow(tags, target = null) {
  if (!tags?.length && !target) return null;
  const row = h('div', { className: 'cd-badges topics-row' }), note = h('span', { className: 'quiet', role: 'status' });
  const show = (said = '') => {
    note.textContent = said;
    row.replaceChildren(...(tags ?? []).map((t) => topicBadge(t)), ...(target ? [h('button', { type: 'button', className: 'cd-badge add-topic', textContent: target.details ? 'Edit badges' : '+ Tag', ariaLabel: `Edit the tags of “${target.name}”`, title: 'Edit here', onclick: () => edit() })] : []), note);
    const above = target?.details && row.previousElementSibling;
    if (above) above.hidden = false;
  };
  const edit = () => { const above = target.details && row.previousElementSibling; if (above) above.hidden = true; row.replaceChildren(tagEditor(tags ?? [], target, show)); row.querySelector('input[type=text]').focus(); };
  show();
  return row;
}

/** Chips with a cross, a field that suggests, Save and Cancel. */
function tagEditor(old, { details, ...target }, done) {
  const names = new Map(topics().map((t) => [t.tag, t.name ?? t.tag])); old.forEach((t) => names.has(t) || names.set(t, t));
  const known = new Set(names.keys()), on = new Set(old), cats = new Set(details?.categories);
  let commutes = details?.commutes, pick = 0, offers = [];
  const chips = h('span', { className: 'tag-chips' }), menu = h('div', { className: 'tag-menu', id: 'tag-menu', role: 'listbox', hidden: true }), say = h('p', { className: 'text-danger-emphasis', role: 'alert' });
  const chip = (cls, inside, label, off) => h('span', { className: `cd-badge ${cls}` }, inside, h('button', { type: 'button', className: 'chip-x', textContent: '×', ariaLabel: `Take off ${label}`, onclick: off }));
  const field = h('input', { type: 'text', className: 'tag-field', maxLength: 40, autocomplete: 'off', placeholder: 'Add a tag', role: 'combobox', oninput: () => { pick = 0; suggest(); }, onblur: () => { menu.hidden = true; }, onkeydown: (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : -1) + offers.length) % Math.max(1, offers.length); suggest(true); }
    else if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (field.value.trim() && offers[pick]) add(offers[pick]); else if (e.key === 'Enter' && !field.value.trim()) save(); }
    else if (e.key === 'Backspace' && !field.value && on.size) { on.delete([...on].at(-1)); draw(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
  } });
  field.setAttribute('aria-label', 'Add a tag'); field.setAttribute('aria-controls', 'tag-menu');
  const want = () => field.value.trim().replace(/\s+/g, ' ').toLowerCase();
  function add({ tag, name }) { names.set(tag, name); on.add(tag); field.value = ''; pick = 0; draw(); field.focus(); suggest(); }
  function suggest(open = false) {
    const w = want(), like = [...names.keys()].filter((t) => !on.has(t) && t.includes(w)).sort((a, b) => b.startsWith(w) - a.startsWith(w) || a.localeCompare(b)).slice(0, 8);
    offers = like.map((tag) => ({ tag, name: names.get(tag) }));
    let wrong = '';
    if (w && !names.has(w)) try { offers.push({ tag: w, name: validateTag({ name: field.value }).name, fresh: true }); } catch (e) { wrong = e.message; }
    menu.replaceChildren(...offers.map((o, i) => h('div', { className: `tag-offer${i === pick ? ' is-on' : ''}`, role: 'option', ariaSelected: String(i === pick), textContent: o.fresh ? `Create “${o.name}”` : o.name, onpointerdown: (e) => { e.preventDefault(); add(o); } })));
    menu.hidden = !offers.length || (!w && !open); field.setAttribute('aria-expanded', String(!menu.hidden));
    say.textContent = wrong;
  }
  function draw() {
    const facts = [];
    if (details) {
      const b = h('button', { type: 'button', className: `cd-badge chip-flip ${commutes ? 'is-commutes' : 'is-not'}`, textContent: commutes ? 'Commutes' : 'Non-commutative', title: 'Press to switch', onclick: () => { commutes = !commutes; draw(); chips.querySelector('.chip-flip').focus(); } });
      const rest = categories().filter((c) => !cats.has(c.slug)), more = h('select', { className: 'tag-field', onchange: () => { cats.add(more.value); draw(); } }, h('option', { value: '', textContent: '+ Category' }), ...rest.map((c) => h('option', { value: c.slug, textContent: `${plainName(c.name)} (${c.structure})` })));
      more.setAttribute('aria-label', 'Add a category it is valid in');
      facts.push(b, ...[...cats].map((s) => chip('is-category', tex(category(s).name), s, () => { cats.delete(s); draw(); })), more);
    }
    chips.replaceChildren(...facts, ...[...on].map((t) => chip('is-topic', names.get(t), names.get(t), () => { on.delete(t); draw(); field.focus(); })));
    say.textContent = '';
  }
  async function save() {
    const fail = (...m) => say.replaceChildren(...m);
    const plus = [...on].filter((t) => !old.includes(t)), minus = old.filter((t) => !on.has(t)), retagged = plus.length || minus.length;
    const changed = details && (commutes !== details.commutes || [...cats].sort().join() !== [...details.categories].sort().join());
    if (!retagged && !changed) return done();
    if (on.size > MOST) return fail(`That is ${on.size} tags. ${MOST} is the most.`);
    try { validateTags([...on]); } catch (e) { return fail(e.message); }
    if (details && !cats.size) return fail('It needs at least one category.');
    if (changed && commutes && hasCycle(details.q)) return fail(CYCLE_NOTE);
    const meta = changed ? { action: 'edit-diagram', path: target.path, name: target.name, commutes, categories: [...cats], ...(retagged && { tags: [...on].map((t) => names.get(t)) }) }
      : { action: 'edit-tags', ...target, ...(plus.length && { add: plus.map((t) => names.get(t)) }), ...(minus.length && { remove: minus }) };
    if (await send({ meta }, fail)) done('Opened on GitHub. Submit it there.');
    return null;
  }
  draw();
  return h('div', { className: 'tag-edit' }, h('div', { className: 'tag-box' }, chips, h('span', { className: 'tag-find' }, field, menu)),
    h('div', { className: 'tag-acts' }, h('button', { type: 'button', className: 'btn btn-sm btn-success', textContent: 'Save', title: 'Opens a GitHub issue, filled in', onclick: save }), h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: 'Cancel', onclick: () => done() })), say);
}

export function addTag() {
  const name = h('input', { id: 'tag-name', className: 'form-control', maxLength: 40, autocomplete: 'off', placeholder: 'group theory' }), about = h('input', { id: 'tag-about', className: 'form-control', maxLength: 300, autocomplete: 'off' });
  const shown = h('div', { className: 'cd-badges mb-3' }), show = () => shown.replaceChildren(h('span', { className: 'cd-badge is-topic', textContent: name.value.trim() || '…' }));
  name.oninput = show; show();
  const field = (id, label, input, hint) => h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: id, textContent: label }), input, h('div', { className: 'form-text', textContent: hint }));
  propose({
    title: 'Ask for a new tag',
    body: [field('tag-name', 'Name', name, 'A topic. Capitals only for names, as in “Galois theory”.'), field('tag-about', 'What is it about? (optional)', about, 'One line.'), shown, noteField()],
    build: () => {
      let t; try { t = validateTag({ name: name.value, description: about.value }); } catch (e) { return e.message; }
      if (topics().some((x) => x.tag === t.name.toLowerCase())) return `There is already a tag “${t.name}”.`;
      return { meta: { action: 'add-tag', name: t.name }, blocks: { tag: JSON.stringify(t) }, note: noteValue() };
    },
  });
}
