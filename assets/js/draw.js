// Draws a Quiver diagram as a small picture, for lists and recent sketches.
import config from '../../config.js';
const NS = 'http://www.w3.org/2000/svg';
const S = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

const width = (tex) => {
  const plain = (tex ?? '').replace(/\\(?:times|sqcup|circ|cong|otimes|oplus|to)(?![a-zA-Z])/g, 'MM').replace(/\\(?:operatorname|mathrm|mathbb|mathbf|mathcal|text)\b/g, '').replace(/\\[a-zA-Z]+/g, 'M').replace(/[{}^_\s\\]/g, '');
  return Math.max(1, plain.length);
};

export function draw(q, { cell = 84, labels = true } = {}) {
  const n = q[1], vs = q.slice(2, 2 + n), es = q.slice(2 + n);
  const x0 = Math.min(...vs.map((v) => v[0])), y0 = Math.min(...vs.map((v) => v[1]));
  const pad = labels ? 34 : 14, ch = cell * 0.8;
  const pos = vs.map(([x, y]) => [pad + (x - x0) * cell, pad + (y - y0) * ch]);
  const W = Math.max(...pos.map((p) => p[0])) + pad, H = Math.max(...pos.map((p) => p[1])) + pad;
  const box = document.createElement('div');
  box.className = 'cd';
  box.style.cssText = `width:${W}px;height:${H}px`;
  const svg = S('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  box.append(svg);
  const put = (tex, x, y, cls) => {
    const s = document.createElement('span');
    s.className = cls; s.style.cssText = `left:${x}px;top:${y}px`;
    katex.render(tex, s, { throwOnError: false, macros: { ...config.macros } });
    box.append(s);
  };
  vs.forEach((v, i) => {
    if (labels && v[2]) put(v[2], ...pos[i], 'cd-v');
    else svg.append(S('circle', { cx: pos[i][0], cy: pos[i][1], r: labels ? 2.5 : 3.2, fill: 'currentColor' }));
  });
  const mids = [];
  const optsOf = (e) => e.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
  es.forEach((e, i) => {
    const o = optsOf(e), st = o.style ?? {};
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
    if (e[0] === e[1]) { // loop
      svg.append(S('path', { d: `M${a[0] - 6} ${a[1] - 12}c-14 -26 26 -26 12 0`, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.2 }));
      mids[i] = [a[0], a[1] - 30];
      if (labels && e[2]) put(e[2], a[0], a[1] - 34, 'cd-e');
      return;
    }
    const t = [dx / len, dy / len], nrm = [t[1], -t[0]]; // left of travel
    const off = -(o.offset ?? 0) * 4, curve = -(o.curve ?? 0) * 11;
    a = [a[0] + nrm[0] * off, a[1] + nrm[1] * off]; b = [b[0] + nrm[0] * off, b[1] + nrm[1] * off];
    const gap = (k, t) => {
      if (k >= n) return 7;
      if (!labels || !vs[k][2]) return 8;
      const hw = 8 + width(vs[k][2]) * 5.4, hh = 13;
      return Math.min(hw / Math.max(Math.abs(t[0]), 1e-6), hh / Math.max(Math.abs(t[1]), 1e-6), Math.hypot(hw, hh));
    };
    // Aim each end at the bend, so curved arrows leave and arrive cleanly.
    const m = [(a[0] + b[0]) / 2 + nrm[0] * curve, (a[1] + b[1]) / 2 + nrm[1] * curve];
    const towards = (from, to) => { const L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; return [(to[0] - from[0]) / L, (to[1] - from[1]) / L]; };
    const ta = towards(a, m), tb = towards(b, m), ga = gap(e[0], ta), gb = gap(e[1], tb);
    const p = [a[0] + ta[0] * ga, a[1] + ta[1] * ga], r = [b[0] + tb[0] * gb, b[1] + tb[1] * gb], c = m;
    const mid = [(p[0] + r[0]) / 4 + c[0] / 2, (p[1] + r[1]) / 4 + c[1] / 2];
    mids[i] = mid;
    const body = st.body?.name, g = S('g', { class: e[0] >= n ? 'cell2' : 'arrow', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.25, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const line = (k) => `M${p[0] + nrm[0] * k} ${p[1] + nrm[1] * k}Q${c[0] + nrm[0] * k} ${c[1] + nrm[1] * k} ${r[0] + nrm[0] * k} ${r[1] + nrm[1] * k}`;
    if (body !== 'none') for (const k of (o.level ?? (e[0] >= n ? 2 : 1)) > 1 ? [-2, 2] : [0]) g.append(S('path', { d: line(k), ...(/^dash/.test(body) && { 'stroke-dasharray': '5 4' }), ...(/^dot/.test(body) && { 'stroke-dasharray': '1 4' }) }));
    const tip = (at, d, s = 5.5) => S('path', { d: `M${at[0] - d[0] * s - d[1] * s * 0.7} ${at[1] - d[1] * s + d[0] * s * 0.7}L${at[0]} ${at[1]}L${at[0] - d[0] * s + d[1] * s * 0.7} ${at[1] - d[1] * s - d[0] * s * 0.7}` });
    const d1 = towards(c, r), d0 = towards(p, c), head = st.head?.name ?? 'arrowhead', tail = st.tail?.name;
    if (head !== 'none') g.append(tip(r, d1));
    if (head === 'epi') g.append(tip([r[0] - d1[0] * 5, r[1] - d1[1] * 5], d1));
    if (tail === 'mono') g.append(tip([p[0] + d0[0] * 5, p[1] + d0[1] * 5], d0));
    if (tail === 'hook') { const k = st.tail.side === 'bottom' ? -1 : 1; g.append(S('path', { d: `M${p[0]} ${p[1]}c${-d0[0] * 6} ${-d0[1] * 6} ${-d0[0] * 6 + nrm[0] * 7 * k} ${-d0[1] * 6 + nrm[1] * 7 * k} ${nrm[0] * 7 * k} ${nrm[1] * 7 * k}` })); }
    if (tail === 'maps to') g.append(S('path', { d: `M${p[0] + nrm[0] * 4} ${p[1] + nrm[1] * 4}L${p[0] - nrm[0] * 4} ${p[1] - nrm[1] * 4}` }));
    svg.append(g);
    if (labels && e[2]) {
      const side = typeof e[3] === 'number' ? e[3] : 0;
      const k = side === 1 || side === 3 ? 0 : (side === 2 ? -1 : 1) * (9 + Math.abs(nrm[0]) * width(e[2]) * 3);
      put(e[2], mid[0] + nrm[0] * k, mid[1] + nrm[1] * k, `cd-e${k ? '' : ' cd-over'}`);
    }
  });
  return box;
}

/** Wide diagrams are drawn tighter so they fit a card. */
export const fitted = (q, cell = 84, width = 208) => draw(q, { cell: Math.min(cell, width / Math.max(1, ...q.slice(2, 2 + q[1]).map((v) => v[0]))) });
