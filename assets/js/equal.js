// "Equal paths": a panel listing what a commuting diagram says, which can light the paths up in the picture.
// It can be moved about. A highlighted line is shown in the same panel, which stays as it is; only where it would
// hide the diagram, as on a phone, does it shrink to a toolbar beside it.
import { h } from './propose.js';
import { icon } from './icons.js';
import { tex } from './badges.js';
import { roomy } from './draw.js';
import { equalPaths, texBlock } from './paths.js';

const NS = 'http://www.w3.org/2000/svg';
let open = null; // { el, wrap, undo, on, timer }

/* ---- lighting up ---- */
/** The site's own drawing in this view. An embedded Quiver picture is another site's page, so ours stands in for it. */
function picture(wrap, q) {
  const own = wrap.querySelector('.cd');
  if (own) return { cd: own, done: () => {} };
  const frame = wrap.querySelector('iframe');
  if (!frame) return null;
  const stand = h('div', { className: 'stand-in', style: `min-height:${frame.offsetHeight}px` }, roomy(q, Math.max(160, wrap.clientWidth - 32), true));
  const drawn = stand.firstChild, w = drawn.getBoundingClientRect?.();
  frame.hidden = true;
  frame.before(stand);
  if (!drawn.style.zoom && w) { const r = drawn.getBoundingClientRect(); drawn.style.zoom = Math.max(1, Math.min(1.6, (wrap.clientWidth - 40) / r.width, (stand.clientHeight - 24) / r.height)); }
  return { cd: stand.querySelector('.cd'), done: () => { stand.remove(); frame.hidden = false; } };
}
function light(wrap, q, line) {
  const p = picture(wrap, q);
  if (!p) return () => {};
  const { cd } = p, n = q[1], { pos, lines } = cd.geometry, svg = cd.querySelector('svg');
  const arrows = new Set(line.paths.flatMap((x) => x.arrows.map((i) => i - n))), objects = new Set([...arrows].flatMap((i) => [q[2 + n + i][0], q[2 + n + i][1]]));
  const lit = [...cd.querySelectorAll('[data-e]')].filter((e) => arrows.has(Number(e.dataset.e))).concat([...cd.querySelectorAll('[data-v]')].filter((e) => objects.has(Number(e.dataset.v))));
  lit.forEach((e) => e.classList.add('is-lit'));
  // What the paths go round: the space between the first path and each of the others.
  const along = (path) => path.flatMap((i) => { const [a, b] = q[2 + i], l = lines[i - n]; return l ? [pos[a], ...Array.from({ length: 9 }, (_, k) => { const t = k / 8, u = 1 - t; return [0, 1].map((z) => u * u * l[0][z] + 2 * u * t * l[1][z] + t * t * l[2][z]); }), pos[b]] : [pos[a], pos[b]]; });
  const area = document.createElementNS(NS, 'g'), base = along(line.paths[0].arrows).reverse();
  area.setAttribute('class', 'lit-area');
  for (const other of line.paths.slice(1)) {
    const s = document.createElementNS(NS, 'path');
    s.setAttribute('d', `M${[...along(other.arrows), ...base].map((x) => x.map((z) => z.toFixed(1)).join(' ')).join('L')}Z`);
    area.append(s);
  }
  svg.prepend(area);
  return () => { area.remove(); lit.forEach((e) => e.classList.remove('is-lit')); p.done(); };
}

/* ---- the panel ---- */
export function closePaths() {
  if (!open) return;
  open.undo?.(); clearInterval(open.timer);
  document.removeEventListener('keydown', open.onKey, true); window.removeEventListener('routechange', closePaths); window.removeEventListener('resize', open.stay);
  open.el.remove();
  const { back } = open;
  open = null;
  if (back?.isConnected) back.focus({ preventScroll: true });
}

export function showPaths(q, wrap, back) {
  closePaths();
  const { lines, cut } = equalPaths(q), me = { wrap, on: -1, undo: null, back };
  open = me;
  const tool = (glyph, title, onclick, extra = {}) => h('button', { type: 'button', className: 'path-tool', title, ariaLabel: title, innerHTML: icon(glyph), onclick, ...extra });
  const copy = (what, title) => { const b = tool('copy', title, async () => {
    const text = texBlock(what());
    try { await navigator.clipboard.writeText(text); } catch { const t = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
    b.innerHTML = icon('check'); said.textContent = 'Copied.'; setTimeout(() => { b.innerHTML = icon('copy'); said.textContent = ''; }, 1500);
  }); return b; };
  const said = h('span', { className: 'visually-hidden', role: 'status' });
  const row = (l, i) => h('li', {}, h('div', { className: 'path-line' }, tex(l.tex)), copy(() => [l], 'Copy this line'), h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', onclick: () => mark(i) }, 'Highlight'));
  const list = h('div', { className: 'path-list' }, lines.length ? h('ol', {}, ...lines.map(row)) : h('p', { textContent: 'No two objects here are joined by more than one path, so there is nothing to equate.' }), cut ? h('p', { className: 'quiet', textContent: 'This diagram has a very large number of paths. Only the first are listed.' }) : null);
  const now = h('div', { className: 'path-now' }), strip = h('div', { className: 'path-strip', hidden: true }, now);
  const head = h('div', { className: 'path-head' }, h('button', { type: 'button', className: 'path-grip', innerHTML: icon('grip'), title: 'Drag to move', ariaLabel: 'Move this panel: drag, or use the arrow keys', onkeydown: (e) => { const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (d) { e.preventDefault(); move(el.offsetLeft + d[0], el.offsetTop + d[1]); } } }),
    h('h2', { id: 'paths-title', textContent: 'Equal paths' }), said, lines.length ? copy(() => (me.on < 0 ? lines : [lines[me.on]]), 'Copy as KaTeX') : null, tool('close', 'Close', closePaths));
  const el = h('section', { className: 'paths-panel', role: 'dialog', tabIndex: -1 }, head, list, strip);
  el.setAttribute('aria-labelledby', 'paths-title');
  me.el = el;

  function move(x, y) { el.style.left = `${Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8))}px`; el.style.top = `${Math.max(8, Math.min(y, innerHeight - el.offsetHeight - 8))}px`; }
  me.stay = () => move(el.offsetLeft, el.offsetTop);
  /** Beside the diagram if there is room, otherwise under or over it. */
  function beside() {
    const r = wrap.getBoundingClientRect(), w = el.offsetWidth, t = el.offsetHeight, g = 12;
    const spots = me.on < 0 ? [[r.right + g, r.top], [r.left - w - g, r.top], [r.left, r.bottom + g], [r.left, r.top - t - g]] : [[r.left + (r.width - w) / 2, r.bottom + g], [r.left + (r.width - w) / 2, r.top - t - g], [r.right + g, r.top], [r.left - w - g, r.top]];
    const fits = ([x, y]) => x >= 0 && y >= 0 && x + w <= innerWidth && y + t <= innerHeight;
    move(...(spots.find(fits) ?? spots.map(([x, y]) => [Math.max(8, Math.min(x, innerWidth - w - 8)), y]).find(fits) ?? [(innerWidth - w) / 2, innerHeight - t - 8]));
  }
  let moved = false;
  head.onpointerdown = (e) => {
    if (e.button || (e.target.closest('button') && !e.target.closest('.path-grip'))) return;
    const dx = e.clientX - el.offsetLeft, dy = e.clientY - el.offsetTop;
    head.setPointerCapture(e.pointerId); el.classList.add('is-moving');
    head.onpointermove = (m) => { moved = true; move(m.clientX - dx, m.clientY - dy); };
    head.onpointerup = head.onpointercancel = () => { head.onpointermove = null; el.classList.remove('is-moving'); };
  };

  const covers = () => { const a = el.getBoundingClientRect(), b = wrap.getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom; };
  let bar = false;
  /** Highlights line i in this panel; -1 goes back to the list. */
  function mark(i) {
    const one = i >= 0, was = bar;
    if (one && me.on < 0) { bar = covers(); if (!bar) el.style.minHeight = `${el.offsetHeight}px`; }
    if (!one) { bar = false; el.style.minHeight = ''; }
    me.undo?.(); me.undo = null; me.on = i;
    el.classList.toggle('is-bar', bar); el.classList.toggle('is-one', one && !bar); list.hidden = one; strip.hidden = !one;
    if (one) {
      me.undo = light(wrap, q, lines[i]);
      now.replaceChildren(h('div', { className: 'path-line' }, tex(lines[i].tex)));
      strip.replaceChildren(now, h('div', { className: 'path-moves' }, tool('before', 'Previous line', () => mark((i + lines.length - 1) % lines.length), { disabled: lines.length < 2 }), h('span', { className: 'quiet', textContent: `${i + 1} of ${lines.length}` }), tool('after', 'Next line', () => mark((i + 1) % lines.length), { disabled: lines.length < 2 }), h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: 'Back', title: 'Back to the list', onclick: () => mark(-1) })));
      const r = wrap.getBoundingClientRect();
      if (r.bottom < 80 || r.top > innerHeight - 80) wrap.scrollIntoView({ block: 'center' });
    }
    if (bar !== was && !moved) beside(); else me.stay();
  }
  me.onKey = (e) => { if (e.key !== 'Escape' || !el.isConnected) return; e.preventDefault(); e.stopPropagation(); if (me.on >= 0) mark(-1); else closePaths(); };
  document.addEventListener('keydown', me.onKey, true); window.addEventListener('routechange', closePaths); window.addEventListener('resize', me.stay);
  me.timer = setInterval(() => { if (!wrap.isConnected) closePaths(); }, 400);
  document.body.append(el);
  beside();
  el.focus({ preventScroll: true });
}
