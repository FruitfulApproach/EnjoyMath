// Quiver's toolbar, in the bar at the top of the page. Quiver still has its own, hidden (tools/patch-quiver.mjs): a
// button here presses the one there, and shows whether that one can be pressed. So what a button does, and its
// keyboard shortcut, are Quiver's own.
import { h } from '../base.js';

// [name in Quiver, label, what it does if the label does not say]. A list after the label is a menu.
const GROUPS = [
  [['save', 'Save', 'Keep the drawing in the editor’s own address. This does not save it to the database'], ['undo', 'Undo'], ['redo', 'Redo']],
  [['select', 'Select', [['select-all', 'All'], ['select-connected', 'Connected'], ['deselect-all', 'Deselect']]],
    ['delete', 'Delete'],
    ['transform', 'Transform', [['flip-hor', 'Flip horizontally'], ['flip-ver', 'Flip vertically'], ['flip-diag-nw', 'Flip along ↗'], ['flip-diag-ne', 'Flip along ↘'], ['rotate-cw', 'Rotate clockwise'], ['rotate-acw', 'Rotate anticlockwise']]]],
  [['centre-view', 'Centre', 'Centre the view'], ['zoom-out', 'Zoom out'], ['reset-zoom', '100%', 'Reset the zoom'], ['zoom-in', 'Zoom in'], ['hide-grid', 'Grid', 'Show or hide the grid']],
  [['shortcuts', 'Shortcuts', 'Keyboard shortcuts'], ['about', 'About', 'About Quiver']],
];
// Quiver's own settings go with the site's. Its theme follows the site's, so it has no switch of its own.
const SETTINGS = [['show-hints', 'Hints'], ['show-queue', 'Queue'], ['autosave-on', 'Autosave to the editor’s address']];

const theirs = (name) => document.querySelector('.db-frame')?.contentDocument?.querySelector(`.toolbar .action[data-name="${name}"]`);
const textIn = (el, part) => el?.querySelector(`:scope > .${part}`)?.textContent.trim() ?? '';
const isOn = {
  'show-hints': (el) => /^Hide/.test(textIn(el, 'name')), 'show-queue': (el) => /^Hide/.test(textIn(el, 'name')),
  'autosave-on': (el) => !!el.querySelector('.name s'), 'hide-grid': (el) => /^Hide/.test(textIn(el, 'name')),
};

export function initToolbar(bar, settings) {
  const mine = []; // {name, el, title}
  const press = (name) => {
    theirs(name)?.click();
    // The editor is loaded again at every step, and reads this when it is.
    if (name === 'hide-grid') try { localStorage.setItem('quiverdc.grid', isOn[name](theirs(name)) ? 'on' : 'off'); } catch { /* lasts until the next step */ }
    document.querySelector('.db-frame')?.contentWindow.focus(); // so that the keyboard goes on working there
    update();
  };
  const icon = (name) => h('span', { className: 'tool-icon', ariaHidden: 'true', style: `--icon: url("${new URL(`quiver/icons/${name}.svg`, document.baseURI)}")` });
  const keep = (name, el, title) => { mine.push({ name, el, title }); return el; };
  const inside = (name, label) => [icon(name), h('span', { className: 'tool-label', textContent: label })];
  const tool = ([name, label, more]) => {
    if (!Array.isArray(more)) return keep(name, h('button', { type: 'button', className: 'btn btn-sm btn-tool', ariaLabel: more ?? label, onclick: () => press(name) }, inside(name, label)), more ?? label);
    return h('div', { className: 'btn-group', role: 'group' },
      keep(name, h('button', { type: 'button', className: 'btn btn-sm btn-tool dropdown-toggle', ariaLabel: label, 'aria-expanded': 'false', 'data-bs-toggle': 'dropdown' }, inside(name, label)), label),
      h('ul', { className: 'dropdown-menu' }, ...more.map(([sub, text]) => h('li', {}, keep(sub, h('button', { type: 'button', className: 'dropdown-item', onclick: () => press(sub) }, icon(sub), h('span', { textContent: text }), h('kbd', {})), text)))));
  };
  bar.replaceChildren(...GROUPS.map((group) => h('div', { className: 'btn-group', role: 'group' }, ...group.map(tool))));
  settings.replaceChildren(...SETTINGS.map(([name, label]) => h('label', { className: 'form-check form-switch' }, keep(name, h('input', { type: 'checkbox', role: 'switch', className: 'form-check-input', onchange: () => press(name) }), label), h('span', { className: 'form-check-label', textContent: label }))));

  function update() {
    for (const { name, el, title } of mine) {
      const it = theirs(name), off = !it || it.disabled;
      if (el.disabled !== off) el.disabled = off;
      if (!it) continue;
      const keys = textIn(it, 'shortcut'), kbd = el.querySelector('kbd');
      if (name === 'reset-zoom') { const l = el.querySelector('.tool-label'); if (l.textContent !== keys) l.textContent = keys; }
      const says = keys && name !== 'reset-zoom' ? `${title} (${keys})` : title;
      if (el.title !== says) el.title = says;
      if (kbd && kbd.textContent !== keys) kbd.textContent = keys;
      if (el.type === 'checkbox') el.checked = isOn[name](it);
      else if (name in isOn) { el.classList.toggle('active', isOn[name](it)); el.setAttribute('aria-pressed', isOn[name](it)); }
    }
  }
  update();
  setInterval(update, 200);
  // Bootstrap does not hear a click inside the editor, so an open menu would stay open.
  window.addEventListener('blur', () => { if (document.activeElement?.matches('.db-frame')) document.querySelectorAll('.dropdown-toggle.show').forEach((b) => window.bootstrap.Dropdown.getInstance(b)?.hide()); });
}
