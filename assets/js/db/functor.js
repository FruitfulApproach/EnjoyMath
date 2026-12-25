// The window that asks for the details of a functor. A point stands for what it is applied to: F(.) gives F(X), F. gives FX.
import { h, withMath } from '../base.js';
import { fill, catTex } from '../proof/words.js';

const tidy = (s) => s.trim().replace(/\\Hom(?![A-Za-z])/g, '\\operatorname{Hom}').replace(/(^|[^\\{A-Za-z])Hom(?=\s*[(_])/g, '$1\\operatorname{Hom}');
/** F for F(.) and F.; Hom(-, X) for Hom(., X). */
const nameOf = (objects) => objects.match(/^([^.]+?)\s*(?:\(\s*\.\s*\)|\.)$/)?.[1] ?? objects.replace(/\./g, '-');
/** How it is on arrows, by custom, from how it is on objects: {arrows, contra}. */
function custom(objects) {
  const hom = objects.match(/Hom\}?(?:_\{[^{}]*\}|_\w)?\s*\((.*),(.*)\)\s*$/);
  if (hom && hom[1].trim() === '.') return { arrows: '\\circ .', contra: true };
  if (hom && hom[2].trim() === '.') return { arrows: '. \\circ', contra: false };
  return { arrows: objects, contra: false };
}

/**
 * Opens it. from: the category it is taken of; to: a guess at where it goes; object, arrow: {name, src, tgt} to show
 * it on; what: what it will be applied to, in words. take({name, from, to, objects, arrows, contra}) does it, and throws if it cannot.
 */
export function askFunctor({ from, to, object = 'X', arrow = { name: 'f', src: 'X', tgt: 'Y' }, what, take }) {
  const field = (id, value, max = 80) => h('input', { id, className: 'form-control', value, maxLength: max, autocomplete: 'off', spellcheck: false, required: true });
  const objects = field('fun-objects', 'F(.)'), arrows = field('fun-arrows', 'F(.)'), target = field('fun-to', to, 40);
  const contra = h('input', { id: 'fun-contra', type: 'checkbox', className: 'form-check-input', role: 'switch' });
  const shown = h('div', { className: 'db-functor-shown', ariaLive: 'polite' }), wrong = h('p', { className: 'text-danger-emphasis mb-0', role: 'alert' });
  let own = false; // the reader has said how it is on arrows
  const show = () => {
    const o = tidy(objects.value), a = tidy(arrows.value), on = (x) => fill(o, x), [s, t] = contra.checked ? [arrow.tgt, arrow.src] : [arrow.src, arrow.tgt];
    wrong.textContent = '';
    shown.replaceChildren(...(o.includes('.') && a.includes('.') ? [h('div', {}, withMath(`$${object} \\;\\mapsto\\; ${on(object)}$`)), h('div', {}, withMath(`$(${arrow.name} : ${arrow.src} \\to ${arrow.tgt}) \\;\\mapsto\\; (${fill(a, arrow.name)} : ${on(s)} \\to ${on(t)})$`))] : [h('div', { className: 'quiet' }, 'Put a point where the object or the arrow goes.')]));
  };
  objects.oninput = () => { if (!own) { const c = custom(objects.value); arrows.value = c.arrows; contra.checked = c.contra; } show(); };
  arrows.oninput = () => { own = true; show(); };
  contra.onchange = () => { own = true; show(); };
  const example = (text) => h('button', { type: 'button', className: 'badge rounded-pill db-pill', textContent: text, onclick: () => { own = false; objects.value = text; objects.oninput(); objects.focus(); } });
  const row = (input, label) => h('div', { className: 'col-sm-6' }, h('label', { className: 'form-label', htmlFor: input.id }, label), input);
  const form = h('form', { className: 'modal-content' },
    h('div', { className: 'modal-header' }, h('h2', { className: 'modal-title fs-5', id: 'fun-title', textContent: 'Take a functor' }), h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Close', 'data-bs-dismiss': 'modal' })),
    h('div', { className: 'modal-body' },
      h('div', { className: 'row g-3' }, row(objects, 'On objects'), row(arrows, 'On arrows')),
      h('p', { className: 'quiet mt-2' }, 'The point stands for the object or the arrow: F(.) gives F(X), and F. gives FX.'),
      h('div', { className: 'db-pills mt-2' }, ...['F(.)', 'F.', 'Hom(., X)', 'Hom(X, .)'].map(example)),
      h('div', { className: 'row g-3 mt-0 align-items-end' }, row(target, withMath(`From $${catTex(from)}$ to the category`)),
        h('div', { className: 'col-sm-6' }, h('div', { className: 'form-check form-switch mb-2' }, contra, h('label', { className: 'form-check-label', htmlFor: contra.id, textContent: 'Reverses arrows' })))),
      shown, wrong),
    h('div', { className: 'modal-footer' }, h('span', { className: 'quiet me-auto' }, withMath(`Applied to ${what}.`)), h('button', { type: 'button', className: 'btn btn-outline-secondary', textContent: 'Cancel', 'data-bs-dismiss': 'modal' }), h('button', { type: 'submit', className: 'btn btn-primary', textContent: 'Take functor' })));
  const el = h('div', { className: 'modal fade', tabIndex: -1, 'aria-labelledby': 'fun-title' }, h('div', { className: 'modal-dialog modal-dialog-centered' }, form));
  form.onsubmit = async (e) => {
    e.preventDefault();
    const o = tidy(objects.value), a = tidy(arrows.value);
    if (!o.includes('.') || !a.includes('.')) { wrong.textContent = 'Both need a point, where the object or the arrow goes.'; return; }
    try { await take({ name: nameOf(o), from, to: target.value.trim(), objects: o, arrows: a, contra: contra.checked }); modal.hide(); } catch (x) { wrong.replaceChildren(withMath(x.message)); }
  };
  document.body.append(el);
  const modal = new window.bootstrap.Modal(el);
  el.addEventListener('shown.bs.modal', () => { objects.focus(); objects.select(); });
  el.addEventListener('hidden.bs.modal', () => { modal.dispose(); el.remove(); });
  show(); modal.show();
}
