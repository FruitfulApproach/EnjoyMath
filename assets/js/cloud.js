// The tag cloud on the front page. The area of a word grows with how much there is under its tag;
// words are packed along a spiral from the middle. Pointing at one draws arrows to the tags it shares content with.
import { h } from './propose.js';
import { topicUrl as tagUrl } from './badges.js';

const NS = 'http://www.w3.org/2000/svg', FONT = '"STIX Two Text", "Times New Roman", serif';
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
  const tags = all.filter((t) => t.count), nameOf = (t) => t.name ?? t.tag;
  const list = h('ul', { className: 'cloud-words' }), lines = document.createElementNS(NS, 'svg'), note = h('p', { className: 'cloud-note', ariaLive: 'polite' });
  const rest = 'The bigger the word, the more there is to read. Blue words are mostly diagram rules, the others mostly pages.';
  lines.setAttribute('class', 'cloud-arrows'); lines.setAttribute('aria-hidden', 'true');
  note.textContent = rest;
  const field = h('div', { className: 'cloud-field' }, lines, list), words = new Map(), ctx = document.createElement('canvas').getContext('2d');
  tags.forEach((t, i) => {
    const a = h('a', { href: tagUrl(t.tag), textContent: nameOf(t), title: '' }), li = h('li', { className: t.rules + t.proofs > t.pages ? 'is-rules' : 'is-pages' }, a);
    a.setAttribute('aria-label', `${nameOf(t)}: ${amount(t)}`); li.style.setProperty('--i', i);
    a.onpointerenter = a.onfocus = () => show(t); a.onpointerleave = a.onblur = () => show(null);
    words.set(t.tag, { t, li }); list.append(li);
  });
  const el = h('section', { className: 'cloud', ariaLabel: 'Topics' }, h('div', { className: 'cloud-head' }, h('h2', { textContent: 'Find your way in' }), h('a', { href: '#/tags', textContent: 'All topics' })), field, note);

  let width = 0;
  function layout() {
    const W = field.clientWidth;
    if (!W || Math.abs(W - width) < 2) return;
    width = W;
    const phone = W < 600, shown = tags.slice(0, phone ? 26 : 60), top = tags[0].count, H = phone ? 520 : Math.max(400, Math.min(540, W * 0.42)), least = phone ? 13 : 15;
    const at = (scale) => pack(shown.map((t) => {
      const size = Math.max(least, scale * Math.sqrt(t.count / top)); ctx.font = `600 ${size}px ${FONT}`;
      const m = ctx.measureText(nameOf(t)), deep = /[gjpqy]/.test(nameOf(t)); return { t, size, w: m.width, h: size * (deep ? 1.0 : 0.86) };
    }), W / H * 0.9, phone ? 5 : 8);
    const span = (p, k, s) => Math.max(...p.map((b) => Math.abs(b[k]) + b[s] / 2)) * 2;
    let lo = 20, hi = phone ? 90 : 170, best = at(lo);
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2, p = at(mid); if (span(p, 'x', 'w') <= W - 8 && span(p, 'y', 'h') <= H) { lo = mid; best = p; } else hi = mid; }
    const x0 = Math.min(...best.map((b) => b.x - b.w / 2)), x1 = Math.max(...best.map((b) => b.x + b.w / 2)), y0 = Math.min(...best.map((b) => b.y - b.h / 2)), y1 = Math.max(...best.map((b) => b.y + b.h / 2)), tall = y1 - y0 + 24;
    field.style.height = `${tall}px`; lines.setAttribute('viewBox', `0 0 ${W} ${tall}`);
    for (const w of words.values()) { w.li.hidden = true; w.box = null; }
    for (const b of best) {
      const w = words.get(b.t.tag); w.li.hidden = false;
      w.box = { x: b.x - (x0 + x1) / 2 + W / 2, y: b.y - y0 + 12, w: b.w, h: b.h };
      w.li.style.fontSize = `${b.size}px`; w.li.style.setProperty('--x', `${w.box.x}px`); w.li.style.setProperty('--y', `${w.box.y}px`);
    }
    field.classList.add('is-laid');
  }
  /** Where the line from the middle of a box towards (x, y) leaves it. */
  const edge = (b, x, y) => { const dx = x - b.x, dy = y - b.y, k = Math.min((b.w / 2 + 7) / Math.max(1e-6, Math.abs(dx)), (b.h / 2 + 5) / Math.max(1e-6, Math.abs(dy))); return [b.x + dx * k, b.y + dy * k]; };
  function show(t) {
    lines.replaceChildren(); field.classList.toggle('is-picked', !!t);
    for (const w of words.values()) w.li.classList.remove('is-on', 'is-near');
    note.textContent = t ? `${nameOf(t)}: ${amount(t)}` : rest;
    if (!t) return;
    const from = words.get(t.tag); from.li.classList.add('is-on');
    const near = Object.entries(t.near).sort((a, b) => b[1] - a[1]).filter(([k]) => words.get(k)?.box).slice(0, 7);
    for (const [k] of near) {
      const to = words.get(k); to.li.classList.add('is-near');
      const a = from.box, b = to.box, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, bend = Math.min(46, len * 0.18);
      const c = [mx - (b.y - a.y) / len * bend, my + (b.x - a.x) / len * bend], [x1, y1] = edge(a, ...c), [x2, y2] = edge(b, ...c);
      const d = Math.atan2(y2 - c[1], x2 - c[0]), tip = (s) => `${x2 - 9 * Math.cos(d + s)} ${y2 - 9 * Math.sin(d + s)}`;
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x1} ${y1}Q${c[0]} ${c[1]} ${x2} ${y2}M${tip(0.45)}L${x2} ${y2}L${tip(-0.45)}`); lines.append(p);
    }
  }
  new ResizeObserver(layout).observe(field);
  document.fonts?.load(`600 40px "STIX Two Text"`).then(() => { width = 0; layout(); }).catch(() => {});
  return el;
}
