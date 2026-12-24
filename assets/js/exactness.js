// Choosing where a diagram is exact.
import { h } from './propose.js';
import { tex } from './badges.js';
import { places, straight, exactAt } from './exact.js';
import { blank, normal } from './labels.js';

export function editExact(s, done) {
  const q = s.diagram, all = places(q), key = String, name = (k) => q[2 + k][2] || '\\bullet';
  const boxes = all.map((p) => ({ p, box: h('input', { type: 'checkbox', className: 'form-check-input', checked: exactAt(s, p) }) }));
  const set = (list) => { const on = new Set(list.map(key)), every = list.every((p) => boxes.find((b) => key(b.p) === key(p)).box.checked); boxes.forEach((b) => { if (on.has(key(b.p))) b.box.checked = !every; }); };
  const quick = (label, axis) => { const l = straight(q, axis); return l.length ? h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: label, onclick: () => set(l) }) : null; };
  const m = bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal'));
  document.getElementById('info-title').textContent = 'Where is it exact?';
  document.getElementById('info-body').replaceChildren(h('p', { textContent: 'Exact at an object means that the image of the arrow coming in is the kernel of the arrow going out.' }), h('div', { className: 'd-flex gap-2 mb-3' }, quick('All rows', 1), quick('All columns', 0)),
    ...boxes.map(({ p: [i, j], box }) => h('label', { className: 'form-check exact-row', 'data-at': [i, j].map((x) => [q[2 + q[2 + x][0]][2], q[2 + x][2], q[2 + q[2 + x][1]][2]].map((l) => (blank(l) ? 'null' : normal(l))).join('>')).join(' ') }, box, tex(`${name(q[2 + i][0])} \\xrightarrow{${q[2 + i][2] ?? ''}} \\boxed{${name(q[2 + i][1])}} \\xrightarrow{${q[2 + j][2] ?? ''}} ${name(q[2 + j][1])}`))),
    h('button', { type: 'button', className: 'btn btn-success mt-3', textContent: 'Done', onclick: () => { m.hide(); const on = boxes.filter((b) => b.box.checked).map((b) => b.p); done(on.length ? on : null); } }));
  m.show();
}
