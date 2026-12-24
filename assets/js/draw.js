// Draws a Quiver diagram as a small picture, for lists and recent sketches.
import { splitElements } from './labels.js';
import { chain } from './modules.js';
import config from '../../config.js';
import { withRed } from './cycles.js';
const NS = 'http://www.w3.org/2000/svg';
const S = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

export const labelWidth = (tex) => {
  const plain = (tex ?? '').replace(/\\(ker|dim|hom|lim|deg|det|max|min|sup|inf|log|exp)(?![a-zA-Z])/g, '$1').replace(/\\(?:times|sqcup|circ|cong|otimes|oplus|to)(?![a-zA-Z])/g, 'MM').replace(/\\in(?![a-zA-Z])/g, 'MMM').replace(/\\(?:operatorname|mathrm|mathbb|mathbf|mathcal|text)\b/g, '').replace(/\\[a-zA-Z]+/g, 'M').replace(/[{}^_\s\\]/g, '');
  return Math.max(1, plain.length);
};

/** What stands at a node: a short "x \\in X" as it is, otherwise the object with its elements in small lines beside it. */
export function face(label) {
  const { elements, object } = splitElements(label);
  if (!elements.length || (labelWidth(label) <= 9 && !label.includes('='))) return { name: label ?? '', lines: [] };
  return { name: object, lines: elements.flatMap((e) => { const c = chain(e); return labelWidth(e) <= 15 || c.length < 3 ? [e] : c.map((x, k) => (k ? `\\quad = ${x}` : x)).reduce((l, x, k) => (k === 1 ? [`${l[0]} ${x.replace('\\quad ', '')}`] : [...l, x]), []); }) };
}
const nameWidth = (label) => labelWidth(face(label).name);

const css = (c) => (Array.isArray(c) && c.every((x) => typeof x === 'number') && (c[0] || c[1] || c[2]) ? `hsl(${c[0]} ${c[1]}% ${c[2]}% / ${c[3] ?? 1})` : '');

/** commutes: draw any directed cycle in red. */
export function draw(q, { cell = 84, labels = true, interactive = false, commutes = false } = {}) {
  q = withRed(q, commutes);
  const n = q[1], vs = q.slice(2, 2 + n), es = q.slice(2 + n);
  const x0 = Math.min(...vs.map((v) => v[0])), y0 = Math.min(...vs.map((v) => v[1]));
  const pad = labels ? 34 : 14, faces = vs.map((v) => (labels ? face(v[2]) : { lines: [] })), y1 = Math.max(...vs.map((v) => v[1])), LINE = 17;
  // Elements go above the top row and below everything else.
  const above = (i) => vs[i][1] === y0 && y1 > y0, room = (top) => Math.max(0, ...faces.map((f, i) => (above(i) === top && (top || vs[i][1] === y1) ? f.lines.length * LINE : 0)));
  const head = room(true), foot = room(false), ch = Math.max(cell * 0.8, 60 + Math.max(0, ...faces.map((f, i) => (!above(i) && vs[i][1] < y1 ? f.lines.length * LINE : 0))));
  const pos = vs.map(([x, y]) => [pad + (x - x0) * cell, pad + head + (y - y0) * ch]);
  const W = Math.max(...pos.map((p) => p[0])) + pad, H = Math.max(...pos.map((p) => p[1])) + pad + foot;
  const box = document.createElement('div');
  box.className = 'cd';
  box.style.cssText = `width:${W}px;height:${H}px`;
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  box.append(svg);
  const put = (tex, x, y, cls, data = {}, colour = '') => {
    const s = document.createElement('span');
    s.className = cls; s.style.cssText = `left:${x}px;top:${y}px${colour ? `;color:${colour}` : ''}`;
    katex.render(tex, s, { throwOnError: false, macros: { ...config.macros } });
    Object.assign(s.dataset, data);
    box.append(s);
  };
  vs.forEach((v, i) => {
    if (labels && v[2]) {
      put(faces[i].name, ...pos[i], 'cd-v', { v: i }, css(v[3]));
      if (faces[i].lines.length) {
        const note = document.createElement('div'), mid = v[1] > y0 && v[1] < y1;
        note.className = `cd-el${above(i) ? ' is-above' : ''}${mid ? ' is-mid' : ''}`; note.style.cssText = `left:${pos[i][0] + (mid ? 6 : 0)}px;top:${pos[i][1] + (above(i) ? -14 : 13)}px`;
        for (const l of faces[i].lines) { const d = document.createElement('div'); katex.render(l, d, { throwOnError: false, macros: { ...config.macros } }); note.append(d); }
        box.append(note);
      }
    }
    else svg.append(S('circle', { cx: pos[i][0], cy: pos[i][1], r: labels ? 2.5 : 3.2, fill: 'currentColor' }));
  });
  const mids = [], lines = [];
  box.geometry = { pos, lines }; // for lighting up paths afterwards
  const optsOf = (e) => e.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
  es.forEach((e, i) => {
    const o = optsOf(e), st = o.style ?? {}, tint = css(o.colour), ink = css(e.find((x, k) => k > 3 && Array.isArray(x)));
    const end = (k) => (k < n ? pos[k] : mids[k - n]);
    let a = end(e[0]), b = end(e[1]);
    if (!a || !b) return;
    if (/^corner/.test(st.name ?? '')) {
      const u = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])], d = labels ? 18 : 9, l = labels ? 9 : 6;
      const c = [a[0] + u[0] * (d + l), a[1] + u[1] * (d + l)];
      svg.append(S('path', { d: `M${c[0] - u[0] * l} ${c[1]}H${c[0]}V${c[1] - u[1] * l}`, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }));
      mids[i] = c;
      return;
    }
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    if (e[0] === e[1]) { // loop, leaving towards o.angle (clockwise from the top, as in Quiver)
      const w = (o.angle ?? 0) * Math.PI / 180, d = [Math.sin(w), -Math.cos(w)], m = [-d[1], d[0]];
      const hw = labels && vs[e[0]]?.[2] ? 6 + nameWidth(vs[e[0]][2]) * 5 : 8, g = Math.min(hw / Math.max(Math.abs(d[0]), 1e-6), 13 / Math.max(Math.abs(d[1]), 1e-6), Math.hypot(hw, 13));
      const pt = (r, k) => [a[0] + d[0] * (g + r) + m[0] * k, a[1] + d[1] * (g + r) + m[1] * k];
      const [p0, c1, c2, p3] = [pt(0, -6), pt(38, -24), pt(38, 24), pt(0, 6)];
      const L = Math.hypot(p3[0] - c2[0], p3[1] - c2[1]), u = [(p3[0] - c2[0]) / L, (p3[1] - c2[1]) / L];
      const g2 = S('g', { class: 'arrow', 'data-e': i, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const line = `M${p0}C${c1} ${c2} ${p3}`;
      if (interactive) g2.append(S('path', { d: line, class: 'hit' }));
      g2.append(S('path', { d: line, ...(/^dash/.test(st.body?.name) && { 'stroke-dasharray': '5 4' }) }), S('path', { d: `M${p3[0] - u[0] * 5.5 - u[1] * 3.9} ${p3[1] - u[1] * 5.5 + u[0] * 3.9}L${p3}L${p3[0] - u[0] * 5.5 + u[1] * 3.9} ${p3[1] - u[1] * 5.5 - u[0] * 3.9}` }));
      if (tint) g2.style.color = tint;
      svg.append(g2);
      mids[i] = pt(30, 0);
      if (labels && e[2]) put(e[2], ...pt(36 + Math.abs(d[0]) * labelWidth(e[2]) * 3, 0), 'cd-e cd-over', { e: i }, ink);
      return;
    }
    const t = [dx / len, dy / len], nrm = [t[1], -t[0]]; // left of travel
    const off = -(o.offset ?? 0) * 4, bent = -(o.curve ?? 0) * 11;
    // An arrow bent past an object in its way goes well clear of it, and of the labels beside it.
    const past = bent && e[0] < n && e[1] < n && vs.some((v, k) => k !== e[0] && k !== e[1] && (v[0] - vs[e[0]][0]) * (vs[e[1]][1] - vs[e[0]][1]) === (v[1] - vs[e[0]][1]) * (vs[e[1]][0] - vs[e[0]][0]) && (v[0] - vs[e[0]][0]) * (v[0] - vs[e[1]][0]) + (v[1] - vs[e[0]][1]) * (v[1] - vs[e[1]][1]) < 0);
    const curve = past ? Math.sign(bent) * Math.max(Math.abs(bent), 66) : bent;
    a = [a[0] + nrm[0] * off, a[1] + nrm[1] * off]; b = [b[0] + nrm[0] * off, b[1] + nrm[1] * off];
    const gap = (k, t) => {
      if (k >= n) return 7;
      if (!labels || !vs[k][2]) return 8;
      const hw = 8 + nameWidth(vs[k][2]) * 5.4 + (interactive ? 8 : 0), hh = interactive ? 23 : 13;
      return Math.min(hw / Math.max(Math.abs(t[0]), 1e-6), hh / Math.max(Math.abs(t[1]), 1e-6), Math.hypot(hw, hh));
    };
    // Aim each end at the bend, so curved arrows leave and arrive cleanly.
    const m = [(a[0] + b[0]) / 2 + nrm[0] * curve, (a[1] + b[1]) / 2 + nrm[1] * curve];
    const towards = (from, to) => { const L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; return [(to[0] - from[0]) / L, (to[1] - from[1]) / L]; };
    const ta = towards(a, m), tb = towards(b, m), ga = gap(e[0], ta), gb = gap(e[1], tb);
    const p = [a[0] + ta[0] * ga, a[1] + ta[1] * ga], r = [b[0] + tb[0] * gb, b[1] + tb[1] * gb], c = curve ? m : [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; // labels of different lengths move the middle
    lines[i] = [p, c, r];
    const mid = [(p[0] + r[0]) / 4 + c[0] / 2, (p[1] + r[1]) / 4 + c[1] / 2];
    mids[i] = mid;
    const body = st.body?.name, g = S('g', { class: e[0] >= n ? 'cell2' : 'arrow', 'data-e': i, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    // A mono tail is a vee whose point is a little way in: the line starts there, not behind it.
    const inset = (k) => (st.tail?.name === 'mono' ? 5 - Math.abs(k) / 0.7 : 0), lead = towards(p, c);
    const line = (k, from = inset(k)) => `M${p[0] + nrm[0] * k + lead[0] * from} ${p[1] + nrm[1] * k + lead[1] * from}Q${c[0] + nrm[0] * k} ${c[1] + nrm[1] * k} ${r[0] + nrm[0] * k} ${r[1] + nrm[1] * k}`;
    if (interactive) g.append(S('path', { d: line(0, 0), class: 'hit' }));
    if (body !== 'none') for (const k of (o.level ?? (e[0] >= n ? 2 : 1)) > 1 ? [-2, 2] : [0]) g.append(S('path', { d: line(k), ...(/^dash/.test(body) && { 'stroke-dasharray': '5 4' }), ...(/^dot/.test(body) && { 'stroke-dasharray': '1 4' }) }));
    const tip = (at, d, s = 5.5) => S('path', { d: `M${at[0] - d[0] * s - d[1] * s * 0.7} ${at[1] - d[1] * s + d[0] * s * 0.7}L${at[0]} ${at[1]}L${at[0] - d[0] * s + d[1] * s * 0.7} ${at[1] - d[1] * s - d[0] * s * 0.7}` });
    const d1 = towards(c, r), d0 = towards(p, c), head = st.head?.name ?? 'arrowhead', tail = st.tail?.name;
    if (head !== 'none') g.append(tip(r, d1));
    if (head === 'epi') g.append(tip([r[0] - d1[0] * 5, r[1] - d1[1] * 5], d1));
    if (tail === 'mono') g.append(tip([p[0] + d0[0] * 5, p[1] + d0[1] * 5], d0));
    if (tail === 'hook') { const k = st.tail.side === 'bottom' ? -1 : 1; g.append(S('path', { d: `M${p[0]} ${p[1]}c${-d0[0] * 6} ${-d0[1] * 6} ${-d0[0] * 6 + nrm[0] * 7 * k} ${-d0[1] * 6 + nrm[1] * 7 * k} ${nrm[0] * 7 * k} ${nrm[1] * 7 * k}` })); }
    if (tail === 'maps to') g.append(S('path', { d: `M${p[0] + nrm[0] * 4} ${p[1] + nrm[1] * 4}L${p[0] - nrm[0] * 4} ${p[1] - nrm[1] * 4}` }));
    if (tint) g.style.color = tint;
    svg.append(g);
    if (labels && e[2]) {
      const u = (o.label_position ?? 50) / 100, bez = (z) => (1 - u) ** 2 * p[z] + 2 * u * (1 - u) * c[z] + u * u * r[z], mid = [bez(0), bez(1)];
      const side = typeof e[3] === 'number' ? e[3] : 0;
      const k = side === 1 || side === 3 ? 0 : (side === 2 ? -1 : 1) * (9 + Math.abs(nrm[0]) * labelWidth(e[2]) * 3.5 + (/\\(?:prod|coprod|sum|bigoplus|frac)(?![a-zA-Z])/.test(e[2]) ? Math.abs(nrm[1]) * 6 : 0));
      put(e[2], mid[0] + nrm[0] * k, mid[1] + nrm[1] * k, `cd-e${k ? '' : ' cd-over'}`, { e: i }, ink);
    }
  });
  return box;
}

/** Large diagrams get a wider frame: '', ' is-big' or ' is-huge'. */
export const sizeOf = (q) => { const xs = q.slice(2, 2 + q[1]).map((v) => v[0]), w = Math.max(...xs) - Math.min(...xs); return w >= 4 ? ' is-huge' : w >= 3 || q[1] > 9 ? ' is-big' : ''; };
/** Wide diagrams are drawn tighter so they fit a card. */
export const fitted = (q, commutes = false, cell = 84, width = 208) => draw(q, { commutes, cell: Math.min(cell, width / Math.max(1, ...q.slice(2, 2 + q[1]).map((v) => v[0]))) });

/** Spread out enough for long labels such as Hom(A, X), then shrunk to fit a width. */
export function roomy(q, max = Infinity, commutes = false) {
  const n = q[1], vs = q.slice(2, 2 + n), half = (t) => 8 + nameWidth(t ?? '') * 5.4, wide = (t) => Math.max(0, ...face(t ?? '').lines.map((l) => labelWidth(l) * 4.1 + 8));
  const need = q.slice(2 + n).filter((e) => e[0] < n && e[1] < n && vs[e[0]][0] !== vs[e[1]][0])
    .map((e) => (half(vs[e[0]][2]) + half(vs[e[1]][2]) + 26 + (/mono|hook|epi/.test(JSON.stringify(e[4]?.style ?? '')) ? 14 : 0) + (typeof e[2] === 'string' && vs[e[0]][1] === vs[e[1]][1] ? labelWidth(e[2]) * 5 : 0)) / Math.abs(vs[e[0]][0] - vs[e[1]][0]));
  // Lines of elements in one row need room beside each other too.
  for (const [i, a] of vs.entries()) for (const [j, b] of vs.entries()) if (i !== j && a[1] === b[1] && b[0] > a[0] && (wide(a[2]) || wide(b[2])) && !vs.some((c) => c[1] === a[1] && c[0] > a[0] && c[0] < b[0])) need.push((Math.max(wide(a[2]), half(a[2])) + Math.max(wide(b[2]), half(b[2])) + 14) / (b[0] - a[0]));
  const d = draw(q, { cell: Math.min(300, Math.max(84, ...need)), commutes });
  // The end labels may reach past the grid.
  const xs = vs.map((v) => v[0]), over = (x) => Math.max(0, ...vs.filter((v) => v[0] === x).map((v) => Math.max(half(v[2]), wide(v[2])) - 30));
  // So may the labels of upright arrows along either edge.
  const beside = (x, dir) => Math.max(0, ...q.slice(2 + n).filter((e) => typeof e[2] === 'string' && vs[e[0]]?.[0] === x && vs[e[1]]?.[0] === x && Math.sign(vs[e[1]][1] - vs[e[0]][1]) * (e[3] === 2 ? -1 : 1) === dir).map((e) => 9 + labelWidth(e[2]) * 6.2 - 26));
  const lo = Math.min(...xs), hi = Math.max(...xs);
  const [l, r] = [Math.max(over(lo), beside(lo, -1)), Math.max(over(hi), beside(hi, 1))];
  const box = document.createElement('div');
  // And so may arrows that are bent, with their labels.
  const ys = [...d.querySelectorAll('.cd-e')].map((e) => parseFloat(e.style.top)).filter(Number.isFinite), tall = parseFloat(d.style.height);
  const up = Math.max(0, 14 - Math.min(14, ...ys)), down = Math.max(0, Math.max(0, ...ys) + 14 - tall);
  box.className = 'cd-roomy'; box.style.padding = `${up}px ${r}px ${down}px ${l}px`;
  box.append(d);
  const w = parseFloat(d.style.width) + l + r;
  if (w > max) box.style.zoom = Math.max(0.45, max / w);
  box.dataset.natural = w; box.dataset.tall = tall + up + down;
  return box;
}
/** Keeps a drawing as large as its frame allows, up to a little over its natural size. frame: the element it stands in. */
export function fill(frame, most = 1.25) {
  const box = frame.querySelector('.cd-roomy');
  if (!box || !('ResizeObserver' in window)) return frame;
  new ResizeObserver(([e]) => { const wide = e.contentRect.width, w = box.dataset.natural; if (!wide) return; const z = Math.max(0.45, Math.min(most, wide / w)); box.style.zoom = z; frame.classList.toggle('is-under-buttons', (wide - w * z) / 2 < 70 && (180 - box.dataset.tall * z) / 2 < 26); }).observe(frame);
  return frame;
}
