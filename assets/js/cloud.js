// The tag cloud on the front page. The area of a word grows with how much there is under its tag;
// words are packed along a spiral from the middle. Pointing at one brings out the tags it shares content with.
import { h } from './propose.js';
import { topicUrl as tagUrl, withMath } from './badges.js';
import { tagWords } from './tags.js';

const FONT = '"STIX Two Text", "Times New Roman", serif';
const many = (n, one, more) => (n ? `${n} ${n === 1 ? one : more}` : null);
export const amount = (t) => [many(t.rules, 'rule', 'rules'), many(t.proofs, 'diagram proof', 'diagram proofs'), many(t.pages, 'statement on a page', 'statements on pages'), many(t.diagrams, 'diagram', 'diagrams')].filter(Boolean).join(', ');

/** Places boxes [{w, h}] around the origin without overlaps. ratio: how much wider than tall. */
export function pack(boxes, ratio, gap = 6) {
  const done = [];
  for (const b of boxes) {
    for (let a = 0; ; a += 0.17) {
      const r = 2.1 * a, x = r * Math.cos(a) * ratio, y = r * Math.sin(a);
      if (done.every((d) => Math.abs(d.x - x) * 2 >= d.w + b.w + gap * 3 || Math.abs(d.y - y) * 2 >= d.h + b.h + gap)) { done.push({ ...b, x, y }); break; }
    }
  }
  // Pull every box towards the middle while there is room.
  for (let round = 0; round < 3; round++) for (const b of done) for (const k of ['x', 'y']) for (let step = Math.abs(b[k]) / 2; step > 1; step /= 2) {
    const at = b[k]; b[k] -= Math.sign(at) * step;
    if (done.some((d) => d !== b && Math.abs(d.x - b.x) * 2 < d.w + b.w + gap * 3 && Math.abs(d.y - b.y) * 2 < d.h + b.h + gap)) b[k] = at;
  }
  return done;
}

export function cloud(all) {
  const tags = all.filter((t) => t.count), titleOf = (t) => t.title ?? t.name ?? t.tag, nameOf = (t) => tagWords(titleOf(t));
  const list = h('ul', { className: 'cloud-words' }), note = h('p', { className: 'cloud-note', ariaLive: 'polite' });
  const rest = 'The bigger the word, the more there is to read. Coloured words are mostly diagram rules, the others mostly pages.';
  note.textContent = rest;
  const field = h('div', { className: 'cloud-field' }, list), words = new Map(), ctx = document.createElement('canvas').getContext('2d');
  tags.forEach((t, i) => {
    const a = h('a', { href: tagUrl(t.tag), title: '' }, withMath(titleOf(t))), li = h('li', { className: t.rules + t.proofs > t.pages ? 'is-rules' : 'is-pages' }, a);
    a.setAttribute('aria-label', `${nameOf(t)}: ${amount(t)}`); li.style.setProperty('--i', i);
    a.onpointerenter = a.onfocus = () => show(t); a.onpointerleave = a.onblur = () => show(null);
    words.set(t.tag, { t, li }); list.append(li);
  });
  const el = h('section', { className: 'cloud', ariaLabel: 'Topics' }, h('div', { className: 'cloud-head' }, h('h2', { textContent: 'Find your way in' }), h('a', { href: '#/tags', textContent: 'All topics' })), field, note);

  // Typeset mathematics is measured on the page, once for each word.
  const measured = new Map(), wide = (t) => { if (!measured.has(t)) { const s = h('span', { style: `position:absolute;visibility:hidden;white-space:nowrap;line-height:1;font:600 100px ${FONT.replaceAll('"', "'")}` }, withMath(titleOf(t))); field.append(s); measured.set(t, s.getBoundingClientRect().width / 100); s.remove(); } return measured.get(t); };
  let width = 0;
  function layout() {
    const W = field.clientWidth;
    if (!W || Math.abs(W - width) < 2) return;
    width = W;
    const phone = W < 600, shown = tags.slice(0, phone ? 26 : 60), top = tags[0].count, H = phone ? 520 : Math.max(400, Math.min(540, W * 0.42)), least = phone ? 13 : 15;
    const at = (scale) => pack(shown.map((t) => {
      const size = Math.max(least, scale * Math.sqrt(t.count / top)); ctx.font = `600 ${size}px ${FONT}`;
      const w = titleOf(t).includes('$') ? wide(t) * size : ctx.measureText(nameOf(t)).width, deep = /[gjpqy]/.test(nameOf(t)); return { t, size, w, h: size * (deep ? 1.0 : 0.86) };
    }), W / H * 0.9, phone ? 5 : 8);
    const span = (p, k, s) => Math.max(...p.map((b) => Math.abs(b[k]) + b[s] / 2)) * 2;
    let lo = 20, hi = phone ? 90 : 170, best = at(lo);
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2, p = at(mid); if (span(p, 'x', 'w') <= W - 8 && span(p, 'y', 'h') <= H) { lo = mid; best = p; } else hi = mid; }
    const x0 = Math.min(...best.map((b) => b.x - b.w / 2)), x1 = Math.max(...best.map((b) => b.x + b.w / 2)), y0 = Math.min(...best.map((b) => b.y - b.h / 2)), y1 = Math.max(...best.map((b) => b.y + b.h / 2)), tall = y1 - y0 + 24;
    field.style.height = `${tall}px`;
    for (const w of words.values()) { w.li.hidden = true; w.box = null; }
    for (const b of best) {
      const w = words.get(b.t.tag); w.li.hidden = false;
      w.box = { x: b.x - (x0 + x1) / 2 + W / 2, y: b.y - y0 + 12, w: b.w, h: b.h };
      w.li.style.fontSize = `${b.size}px`; w.li.style.setProperty('--x', `${w.box.x}px`); w.li.style.setProperty('--y', `${w.box.y}px`);
    }
    field.classList.add('is-laid');
  }
  function show(t) {
    field.classList.toggle('is-picked', !!t);
    for (const w of words.values()) w.li.classList.remove('is-on', 'is-near');
    note.textContent = t ? `${nameOf(t)}: ${amount(t)}` : rest;
    if (!t) return;
    const from = words.get(t.tag); from.li.classList.add('is-on');
    const near = Object.entries(t.near).sort((a, b) => b[1] - a[1]).filter(([k]) => words.get(k)?.box).slice(0, 7);
    for (const [k] of near) words.get(k).li.classList.add('is-near');
  }
  new ResizeObserver(layout).observe(field);
  Promise.all([document.fonts?.load(`600 40px "STIX Two Text"`), document.fonts?.load('40px KaTeX_Main')]).then(() => { width = 0; measured.clear(); layout(); }).catch(() => {});
  return el;
}
