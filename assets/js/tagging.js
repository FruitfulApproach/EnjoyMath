// Tagging anything, and asking for a new tag. Both end in a GitHub issue, like every other change.
import { h, propose, noteField, noteValue } from './propose.js';
import { topicBadge, topics } from './badges.js';
import { MOST, validateTag, validateTags } from './tags.js';

/** The topics of something, and a button to change them. target: {path, name, statement?, key?} */
export function tagRow(tags, target = null) {
  if (!tags?.length && !target) return null;
  return h('div', { className: 'cd-badges topics-row' }, ...(tags ?? []).map((t) => topicBadge(t)),
    target ? h('button', { type: 'button', className: 'cd-badge add-topic', textContent: tags?.length ? 'Tag…' : '+ Tag', ariaLabel: `Tag “${target.name}”`, title: 'Add or remove topics', onclick: () => editTags(tags ?? [], target) }) : null);
}

export function editTags(old, target) {
  const names = new Map(topics().map((t) => [t.tag, t.name ?? t.tag])); old.forEach((t) => names.has(t) || names.set(t, t));
  const known = new Set(names.keys()), on = new Set(old);
  const box = h('div', { className: 'topic-picker', role: 'group', ariaLabel: 'Tags' }), make = h('div', {}), sum = h('p', { className: 'form-text', role: 'status' });
  const find = h('input', { id: 'tag-find', type: 'text', className: 'form-control', maxLength: 40, autocomplete: 'off', placeholder: 'group theory', oninput: () => draw(), onkeydown: (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault(); // Enter picks a tag; it does not send the form
    const w = want(), like = w ? [...names.keys()].filter((t) => !on.has(t) && t.includes(w)) : [];
    if (names.has(w)) toggle(w, true); else if (like.length === 1) toggle(like[0], true); else if (!like.length) make.querySelector('button')?.click();
  } });
  const want = () => find.value.trim().replace(/\s+/g, ' ').toLowerCase();
  const toggle = (t, add = !on.has(t)) => { if (add) on.add(t); else on.delete(t); if (add) find.value = ''; draw(); };
  function draw() {
    const w = want(), had = document.activeElement?.dataset?.tag;
    const shown = [...names.keys()].filter((t) => on.has(t) || t.includes(w)).sort((a, b) => on.has(b) - on.has(a) || a.localeCompare(b));
    box.replaceChildren(...shown.map((t) => { const b = h('button', { type: 'button', className: 'cd-badge is-topic', ariaPressed: String(on.has(t)), textContent: names.get(t), onclick: () => toggle(t) }); b.dataset.tag = t; return b; }));
    if (had) box.querySelector(`[data-tag="${had}"]`)?.focus();
    make.replaceChildren();
    if (w && !names.has(w)) {
      try { const t = validateTag({ name: find.value }); make.append(h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: `Create the tag “${t.name}”`, onclick: () => { names.set(w, t.name); toggle(w, true); find.focus(); } })); } catch (e) { make.append(h('p', { className: 'form-text', textContent: e.message })); }
    }
    const fresh = [...on].filter((t) => !known.has(t));
    sum.textContent = on.size > MOST ? `That is ${on.size} tags. ${MOST} is the most.` : fresh.length ? `New to the site: ${fresh.map((t) => names.get(t)).join(', ')}.` : `${on.size} of at most ${MOST}.`;
  }
  draw();
  propose({
    title: `Tag “${target.name}”`,
    body: [h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: 'tag-find', textContent: 'Find a tag, or type a new one' }), find), make, box, sum, noteField()],
    build: () => {
      const add = [...on].filter((t) => !old.includes(t)), remove = old.filter((t) => !on.has(t));
      if (!add.length && !remove.length) return 'Nothing has changed yet. Press a tag to add it or take it off.';
      try { validateTags([...on]); } catch (e) { return e.message; }
      return { meta: { action: 'edit-tags', ...target, ...(add.length && { add: add.map((t) => names.get(t)) }), ...(remove.length && { remove }) }, note: noteValue() };
    },
  });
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
