// "Teach me this proof": the visitor builds the proof in the prover, and an arrow points at the next thing to click, type or draw.
// Nothing is locked. Several times a second the lesson compares what is there with the proof, and works out what comes next,
// so it does not matter how the visitor got there. next() gives that hint:
//   { at: element | {in the Quiver frame}, also?: a second one, title, text: [words and KaTeX], type?: text to enter, step }
import { h } from './propose.js';
import { tex, category, functor } from './badges.js';
import { roomy } from './draw.js';
import { here as route, reroute } from './nav.js';
import { atWork, offerCategories } from './quiver.js';
import { includes, covers, lifted, mapped, take } from './elements.js';
import { chain } from './modules.js';
import { blank, joinElements, normal, splitElements } from './labels.js';
import { exactAt } from './exact.js';
import { seam } from './glue.js';
import { board, pictureOf, reasonFor, same } from './chases.js';
import { bringBack, closeDialogs, setAside, visible } from './tour.js';

const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const marks = (c) => { const s = optsOf(c).style ?? {}; return { mono: ['mono', 'hook'].includes(s.tail?.name), epi: s.head?.name === 'epi' }; };
const bareName = (l) => (blank(l) ? null : normal(l));
const $ = (s, root = document) => root.querySelector(s), all = (s, root = document) => [...root.querySelectorAll(s)];
let run = null;

/* ---- where the proof stands ---- */
/** Which step on the board is which step of the proof: [index on the board or -1]. */
function placed(proof, S) {
  const free = new Set(S.keys()), take1 = (ok) => { for (const j of free) if (ok(S[j])) { free.delete(j); return j; } return -1; };
  return proof.map((p) => take1((s) => same(p, s) && covers(p, s)));
}
const loosely = (p, s) => { const { exact: a, ...x } = p, { exact: b, ...y } = s; return !!a && same(x, y) && covers(p, s) && !a.every((k) => exactAt(s, k)); };

/* ---- the drawing in the editor ---- */
/** Matches the cells of what is drawn with the cells wanted, so that the least is left to do. */
const known = new Map();
function compare(cur, want) {
  const key = JSON.stringify([cur, want]);
  if (!known.has(key)) { if (known.size > 40) known.clear(); known.set(key, match(cur, want)); }
  return known.get(key);
}
function match(cur, want) {
  const n = want[1], m = cur[1], groups = new Map(), wants = want.slice(2 + n), has = cur.slice(2 + m);
  const put = (key, side, i) => { if (!groups.has(key)) groups.set(key, [[], []]); groups.get(key)[side].push(i); };
  for (let i = 0; i < n; i++) put(String(bareName(want[2 + i][2])), 0, i);
  for (let j = 0; j < m; j++) { const key = String(bareName(cur[2 + j][2])); if (groups.has(key)) put(key, 1, j); }
  const list = [...groups.values()].filter(([a, b]) => a.length && b.length), node = new Map();
  const pool = new Map(); for (const c of has) { const k = `${c[0]},${c[1]}`; pool.set(k, [...(pool.get(k) ?? []), bareName(c[2])]); }
  const worth = () => {
    const left = new Map(), done = new Set(); let s = 0;
    for (const strict of [true, false]) for (const c of wants) { const k = `${node.get(c[0])},${node.get(c[1])}`; if (!pool.has(k)) continue; if (!left.has(k)) left.set(k, [...pool.get(k)]); const l = left.get(k), at = strict ? l.indexOf(bareName(c[2])) : -1; if (at >= 0) { l.splice(at, 1); s += 1; done.add(c); } else if (!strict && !done.has(c) && l.length) { const b = l.indexOf(null); l.splice(Math.max(b, 0), 1); s += b >= 0 ? 0.6 : 0.4; } }
    for (const l of left.values()) s -= l.length * 0.01;
    for (const [i, j] of node) if (covers1(want[2 + i][2], cur[2 + j][2])) s += 0.001;
    return s;
  };
  // Objects with the same name: try every way when there are few, and improve by swapping when there are many.
  const slots = list.map(([a, b]) => [a, [...b, ...Array(Math.max(0, a.length - b.length)).fill(null)]]), ways = slots.reduce((w, [a, b]) => w * [...a.keys()].reduce((x, k) => x * (b.length - k), 1), 1);
  const set = () => { node.clear(); for (const [a, b] of slots) a.forEach((i, k) => { if (b[k] !== null) node.set(i, b[k]); }); };
  if (ways <= 2000) {
    let best = -Infinity, keep = null;
    const go = (g, k) => {
      if (g === slots.length) { set(); const w = worth(); if (w > best) { best = w; keep = slots.map(([, b]) => [...b]); } return; }
      const [a, b] = slots[g]; if (k === a.length) return go(g + 1, 0);
      const seen = new Set(); for (let x = k; x < b.length; x++) { if (seen.has(b[x])) continue; seen.add(b[x]); [b[k], b[x]] = [b[x], b[k]]; go(g, k + 1); [b[k], b[x]] = [b[x], b[k]]; }
    };
    go(0, 0); keep?.forEach((b, g) => { slots[g][1] = b; });
  } else {
    set(); let best = worth();
    for (let again = true, round = 0; again && round < 8; round++) { again = false; for (const [a, b] of slots) for (let x = 0; x < a.length; x++) for (let y = x + 1; y < b.length; y++) { [b[x], b[y]] = [b[y], b[x]]; set(); const w = worth(); if (w > best + 1e-9) { best = w; again = true; } else [b[x], b[y]] = [b[y], b[x]]; } }
  }
  set();
  const used = new Set(node.values());
  const arrow = new Map(), taken = new Set(), at = (i) => cur[2 + m + i], count = cur.length - 2 - m;
  for (const strict of [true, false]) for (let i = 2 + n; i < want.length; i++) {
    if (arrow.has(i - 2)) continue;
    const [s, t, l] = want[i], j = [...Array(count).keys()].find((k) => !taken.has(k) && at(k)[0] === node.get(s) && at(k)[1] === node.get(t) && (!strict || bareName(at(k)[2]) === bareName(l)));
    if (j !== undefined) { arrow.set(i - 2, m + j); taken.add(j); }
  }
  return { node, arrow, spareNodes: [...Array(m).keys()].filter((j) => !used.has(j)), spareArrows: [...Array(count).keys()].filter((k) => !taken.has(k)).map((k) => m + k) };
}
const covers1 = (want, have) => { const a = splitElements(want ?? ''), b = splitElements(have ?? '').elements.map((x) => chain(x).map(normal)); return a.elements.every((x) => { const c = chain(x).map(normal); return b.some((y) => c.every((z) => y.includes(z))); }); };
/** What a node still lacks, as a full label that keeps what is there. */
function completed(want, have) {
  const a = splitElements(want), b = splitElements(have), list = b.elements.map((x) => chain(x));
  for (const x of a.elements) {
    const c = chain(x), hit = list.filter((y) => y.some((z) => z !== '0' && c.some((w) => normal(w) === normal(z))));
    if (hit.some((y) => c.every((z) => y.some((w) => normal(w) === normal(z))))) continue;
    const merged = [...c, ...hit.flat().filter((z) => !c.some((w) => normal(w) === normal(z)))], tidy = merged.includes('0') ? [...merged.filter((z) => z !== '0'), '0'] : merged;
    if (hit.length) list.splice(list.indexOf(hit[0]), 1, tidy); else list.push(tidy);
    hit.slice(1).forEach((y) => list.splice(list.indexOf(y), 1));
  }
  return joinElements(list.map((x) => x.join(' = ')), b.object || a.object);
}

function drawing(want) {
  const W = atWork(), w = W.frame, step = { title: '', text: [] };
  if (!W.ready) return { at: $('#quiver-frame'), title: 'The editor is loading', text: ['One moment.'] };
  const cur = W.q ?? [0, 0], q = want.diagram, c = compare(cur, q), m = cur[1], n = q[1];
  const vertex = (j) => ({ frame: w, el: w.quiverdcCell(j) }), arrowAt = (j) => { const p = middle(w.quiverdcCell(j)); return p ? { frame: w, point: p, small: 14, arrow: j } : vertex(j); };
  const inside = (s) => ({ frame: w, el: w.document.querySelector(s) }), only = (j) => W.picked.length === 1 && W.picked[0] === j, label = '.label-input-container';
  const nameOf = (i) => splitElements(q[2 + i][2]).object;
  const typed = (j, what, value, where) => (only(j) ? { ...step, at: inside(label), title: `Type ${what}`, text: ['Enter this in the black box. The drawing changes as you type.'], type: value } : { ...step, at: where, title: 'Select it', text: ['Click it once.'] });
  // Things that should not be there.
  if (c.spareArrows.length) { const j = c.spareArrows.at(-1), e = cur[2 + j]; if (!c.arrowMissing) return only(j) ? { ...step, at: inside('.action[data-name="delete"]'), title: 'Delete it', text: ['Press the Delete key, or this button.'] } : { ...step, at: arrowAt(j), title: 'This arrow is not part of the step', text: ['Click ', ...(blank(e[2]) ? ['the arrow'] : [{ tex: e[2] }]), ' to select it.'] }; }
  const missing = [...Array(n).keys()].filter((i) => !c.node.has(i)), unnamed = c.spareNodes.filter((j) => blank(cur[2 + j][2]));
  if (c.spareNodes.length && !(missing.length && unnamed.length)) { const j = c.spareNodes[0], half = missing.length && only(j); if (!half) return only(j) ? { ...step, at: inside('.action[data-name="delete"]'), title: 'Delete it', text: ['Press the Delete key, or this button.'] } : missing.length && c.spareNodes.length <= missing.length ? { ...step, at: vertex(j), title: 'This name is not in the step yet', text: ['Click it, and give it the name ', { tex: nameOf(missing[0]) }, '.'] } : { ...step, at: vertex(j), title: 'This object is not part of the step', text: ['Click it to select it.'] }; return typed(j, 'its name', q[2 + missing[0]][2], vertex(j)); }
  if (missing.length) {
    if (unnamed.length) return { ...typed(unnamed[0], 'its name', q[2 + missing[0]][2], vertex(unnamed[0])), ...(only(unnamed[0]) && { title: 'Give the object a name' }) };
    return { ...step, at: spot(w, cur, q, c, missing[0]) ?? { frame: w, point: [-99, -99] }, title: 'Add an object', text: ['Double-click an empty place in the drawing. It will be ', { tex: nameOf(missing[0]) }, '.'], double: true };
  }
  // Arrows.
  for (let i = 2 + n; i < q.length; i++) {
    const [s, t, l] = q[i], j = c.arrow.get(i - 2), at = [c.node.get(s), c.node.get(t)];
    if (j === undefined && run) { const go = untangle(w, cur, q.slice(2 + n).map((e) => [c.node.get(e[0]), c.node.get(e[1])]), at); if (go) return { ...step, ...go }; }
    if (j === undefined) return { ...step, at: vertex(at[0]), also: vertex(at[1]), title: 'Draw an arrow', text: ['Press on ', { tex: nameOf(s) }, ', drag to ', { tex: nameOf(t) }, ', and let go.'], drag: true };
    if (bareName(l) !== bareName(cur[2 + j][2])) return typed(j, 'its name', l ?? '', arrowAt(j));
    const a = marks(q[i]), b = marks(cur[2 + j]);
    for (const [k, on, off, word] of [['mono', 'mono', 'none', 'a monomorphism'], ['epi', 'epi', 'arrowhead', 'an epimorphism']]) if (a[k] !== b[k]) {
      if (!only(j)) return { ...step, at: arrowAt(j), title: a[k] ? `Make it ${word}` : `It need not be ${word}`, text: ['Click ', ...(blank(l) ? ['this arrow'] : [{ tex: l }]), ' to select it.'] };
      return { ...step, at: inside(`input[name="${k === 'mono' ? 'tail' : 'head'}-type"][value="${a[k] ? on : off}"]`), title: a[k] ? `Make it ${word}` : 'A plain arrow', text: [a[k] ? (k === 'mono' ? 'Choose the tail with a vee.' : 'Choose the double head.') : `Choose the plain ${k === 'mono' ? 'tail' : 'head'}.`] };
    }
  }
  // Elements: with the buttons where they do it, by typing otherwise.
  const lacking = [...Array(n).keys()].filter((i) => !covers1(q[2 + i][2], cur[2 + c.node.get(i)][2]));
  if (lacking.length) {
    const wantAt = new Map([...c.node].map(([i, j]) => [j, q[2 + i][2]])), fits = (j, l) => { const now = splitElements(cur[2 + j][2]).elements, w0 = splitElements(wantAt.get(j) ?? '').elements.map((x) => chain(x).map(normal)), old = now.map((x) => chain(x).map(normal)); return splitElements(l).elements.every((x) => { const y = chain(x).map(normal); return [...w0, ...old].some((z) => y.every((k) => z.includes(k))); }); };
    if (category(W.meta.category).concrete) {
      const acts = (name) => $(`#element-acts [data-do="${name}"]`);
      for (const i of lacking) { const j = c.node.get(i), l = take(cur, j); if (fits(j, l) && !splitElements(q[2 + i][2]).elements.every((x) => chain(x).length > 1 && !splitElements(l).elements.includes(x))) return only(j) ? { ...step, at: $('#element-acts button'), title: 'Take an element', text: ['Press this button. It writes ', { tex: l }, '.'] } : { ...step, at: vertex(j), title: 'Take an element', text: ['Start in ', { tex: nameOf(i) }, '. Click it once.'] }; }
      for (let j = m; j < cur.length - 2; j++) {
        const e = cur[2 + j]; if (e[0] >= m || e[1] >= m) continue;
        const up = lifted(cur, j), to = mapped(cur, j);
        if (up && Object.entries(up).every(([k, l]) => fits(Number(k), l)) && Object.keys(up).some((k) => lacking.some((i) => c.node.get(i) === Number(k)))) return only(j) ? { ...step, at: acts('lift'), title: 'Lift it', text: ['Press this button. It names an element that ', { tex: e[2] }, ' sends there.'] } : { ...step, at: arrowAt(j), title: 'Lift along this arrow', text: ['Click ', { tex: e[2] }, ' to select it.'] };
        if (to && fits(e[1], to) && lacking.some((i) => c.node.get(i) === e[1])) return only(j) ? { ...step, at: acts('map'), title: 'Map it', text: ['Press this button to see where ', { tex: e[2] }, ' sends the element.'] } : { ...step, at: arrowAt(j), title: 'Map along this arrow', text: ['Click ', { tex: e[2] }, ' to select it.'] };
      }
    }
    const i = lacking[0], j = c.node.get(i), full = completed(q[2 + i][2], cur[2 + j][2]);
    return only(j) ? { ...step, at: inside(label), title: 'Write what you know', text: ['Change the text in the black box to this:'], type: full } : { ...step, at: vertex(j), title: 'Something new here', text: ['Click ', { tex: nameOf(i) }, ' to select it.'] };
  }
  if (W.meta.commutes !== want.commutes) return { ...step, at: $('#commutes-slot'), title: want.commutes ? 'It commutes' : 'It need not commute', text: ['Turn this switch ', want.commutes ? 'on.' : 'off.'] };
  if (W.meta.category !== want.category) {
    const menu = $('#category-menu.show'), item = menu && all('.dropdown-item', menu).find((x) => x.dataset.category === want.category);
    return { ...step, at: item || $('#category-button'), title: 'Set the category', text: ['It should say ', { tex: category(want.category).name }, '.'] };
  }
  return { ...step, at: $('[data-act="insert-diagram"]'), title: 'That is the step', text: ['Put it into your proof.'] };
}
const PANELS = '.side.panel, .toolbar, .panel.global, .label-input-container';
/** Can this point of the editor be clicked, or is a panel over it? */
const open = (w, x, y) => x > 8 && y > 8 && x < w.innerWidth - 8 && y < w.innerHeight - 8 && !w.document.elementFromPoint(x, y)?.closest(PANELS);
const clear = (w, x, y) => open(w, x, y) && !w.document.elementFromPoint(x, y).closest('.cell');
/** An empty place for a new object: about where it stands in the proof, next to what is there. */
function spot(w, cur, q, c, i) {
  const known = [...c.node][0], o = known ? q[2 + known[0]] : [0, 0], [x0, y0] = known ? [q[2 + i][0] - o[0], q[2 + i][1] - o[1]] : [-1, 0], raw = known ? cur[2 + known[1]] : null;
  const full = (dx, dy) => raw && [...Array(cur[1]).keys()].some((j) => cur[2 + j][0] === raw[0] + dx && cur[2 + j][1] === raw[1] + dy);
  const near = []; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) near.push([a, b]);
  near.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [a, b] of near) { const [dx, dy] = [Math.round(x0) + a, Math.round(y0) + b]; if (full(dx, dy)) continue; const [x, y] = w.quiverdcPlace(known?.[1] ?? -1, dx, dy); if (x > 40 && y > 90 && clear(w, x, y) && [[-34, -34], [34, 34]].every(([u, v]) => open(w, x + u, y + v))) return { frame: w, point: [x, y] }; }
  return null;
}
/** Does an object stand on the straight way between two others? */
const on = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) === (b[1] - a[1]) * (p[0] - a[0]) && (p[0] - a[0]) * (p[0] - b[0]) + (p[1] - a[1]) * (p[1] - b[1]) < 0;
/** Before an arrow is drawn across another object: which object to move, and where to. */
function untangle(w, cur, ends, [s, t], why = 'The next arrow would run across another object.') {
  const m = cur[1], at = cur.slice(2, 2 + m).map(([x, y]) => [x, y]);
  const crossed = (pos, list) => list.reduce((n, [a, b]) => n + pos.filter((p, j) => j !== a && j !== b && on(p, pos[a], pos[b])).length, 0), now = crossed(at, [[s, t]]);
  if (!now) return null;
  let best = null;
  for (const j of new Set([...at.keys()].filter((k) => k === s || k === t || on(at[k], at[s], at[t])))) for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) {
    const to = [at[j][0] + dx, at[j][1] + dy]; if (at.some((p) => p[0] === to[0] && p[1] === to[1])) continue;
    const bad = crossed(at.map((p, k) => (k === j ? to : p)), ends), far = Math.hypot(dx, dy) + bad * 100; if (best && far >= best.far) continue;
    const [x, y] = w.quiverdcPlace(j, dx, dy); if (x > 70 && y > 130 && [[0, 0], [-40, -34], [40, 34]].every(([a, b]) => open(w, x + a, y + b))) best = { j, far, bad, to: [x, y] };
  }
  if (!best || best.bad > crossed(at, ends) - 1) return null;
  const cell = w.quiverdcCell(best.j), b = cell.getBoundingClientRect(), grip = [[b.left + 12, b.top + 12], [b.right - 12, b.top + 12], [b.left + 12, b.bottom - 12], [b.right - 12, b.bottom - 12]].find((p) => { const e = w.document.elementFromPoint(...p); return e?.closest('.cell') === cell && !e.closest('.content'); });
  if (!grip) return null;
  return { at: { frame: w, point: grip, small: 12 }, also: { frame: w, point: best.to }, title: 'Make room', text: [`${why} Take `, { tex: splitElements(cur[2 + best.j][2] ?? '').object || '\\bullet' }, ' by the corner of its square, and drag it here.'], drag: true };
}
/** The middle of what is drawn of an arrow, bent or not. */
function middle(el) {
  const path = el.querySelector('.arrow-background path'); if (!path) return null;
  const [, gap, len] = (path.getAttribute('stroke-dasharray') ?? '').split(/[ ,]+/).map(Number), total = path.getTotalLength(), m = path.getScreenCTM();
  const at = (t) => { const p = path.getPointAtLength(gap && len ? gap + len * t : total * t).matrixTransform(m); return [p.x, p.y]; };
  // Another arrow or label may lie on top of the middle: go along it, and then a little to its sides.
  const [a, b] = [at(0.45), at(0.55)], len1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, side = [(a[1] - b[1]) / len1, (b[0] - a[0]) / len1];
  for (const d of [0, 8, -8, 13, -13]) for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) { const p = at(t), z = [p[0] + side[0] * d, p[1] + side[1] * d]; if (el.ownerDocument.elementFromPoint(...z)?.closest('.cell') === el) return z; }
  return at(0.5);
}
/** What is pointed at must be in sight: put panels away, or move the drawing. */
function inSight(w, W, s) {
  const pts = (t) => (t?.point ? [t.point] : t?.el?.classList?.contains('vertex') ? [(({ left, top, width, height }) => [left + width / 2, top + height / 2])((t.el.querySelector('.content') ?? t.el).getBoundingClientRect())] : []);
  if ([...pts(s.at), ...pts(s.also)].every(([x, y]) => open(w, x, y))) return s;
  if (W.picked.length) { for (let y = 120; y < w.innerHeight - 140; y += 40) for (let x = 60; x < w.innerWidth - 60; x += 40) if ([[0, 0], [-30, -30], [30, 30], [30, -30], [-30, 30]].every(([a, b]) => clear(w, x + a, y + b))) return { at: { frame: w, point: [x, y] }, title: 'Put the panel away', text: ['It covers what we need. Click an empty place once.'] }; }
  const zoom = parseInt(w.document.querySelector('.action[data-name="reset-zoom"]')?.textContent.match(/(\d+)%/)?.[1] ?? 100, 10);
  if (zoom < 45) return { at: $('.teach-card .tour-acts .btn'), title: 'This one is large', text: ['The drawing no longer fits here at a size you can work with. Let the lesson do this step.'] };
  const act = (n) => ({ frame: w, el: w.document.querySelector(`.action[data-name="${n}"]`) });
  return w.quiverdcPlace && !centred(w) ? { at: act('centre-view'), title: 'Bring it into view', text: ['Part of the drawing is out of sight. Centre it.'] } : { at: act('zoom-out'), title: 'Zoom out a little', text: ['Part of the drawing is out of sight.'] };
}
const centred = (w) => { const b = [...w.document.querySelectorAll('.vertex.cell .content')].map((e) => e.getBoundingClientRect()); if (!b.length) return true; const x = (Math.min(...b.map((r) => r.left)) + Math.max(...b.map((r) => r.right))) / 2, y = (Math.min(...b.map((r) => r.top)) + Math.max(...b.map((r) => r.bottom))) / 2; return Math.abs(x - w.innerWidth / 2) < 150 && Math.abs(y - w.innerHeight / 2) < 150; };

const inView = (P) => {
  const s = drawing(P), W = atWork(), w = W.frame;
  if (!s.at?.frame) return s;
  const seen = inSight(w, W, s), j = s.at.arrow;
  if (seen !== s || j === undefined || w.document.elementFromPoint(...s.at.point)?.closest('.cell') === w.quiverdcCell(j)) return seen;
  // Something lies on top of the whole arrow. If another arrow runs through an object, pull them apart.
  const m = W.q[1], ends = W.q.slice(2 + m).filter((e) => e[0] < m && e[1] < m).map((e) => [e[0], e[1]]);
  for (const e of ends) { const go = untangle(w, W.q, ends, e, 'Two arrows lie on top of each other.'); if (go) return go; }
  return s;
};

/* ---- the board ---- */
const card = (j) => all('.sequence .step')[j];
function next() {
  const { proof } = run, B = board();
  if (!B) return { title: 'Opening the prover', text: ['One moment.'] };
  offerCategories(proof.map((s) => s.category));
  const S = B.steps(), idx = run.seen === S && run.size === S.length ? run.idx : placed(proof, S), k = idx.indexOf(-1), P = proof[k];
  Object.assign(run, { seen: S, size: S.length, idx });
  run.k = k;
  const modal = $('.modal.show'), W = atWork();
  const near = P && !modal ? S.findIndex((s, j) => !idx.includes(j) && loosely(P, s)) : -1;
  if (modal?.id === 'info-modal' && $('#info-body .exact-row') && P?.exact) {
    const want = new Set(P.exact.map((p) => names(P.diagram, p))), row = all('.exact-row').find((r) => $('input', r).checked !== want.has(r.dataset.at));
    return { k, at: row ?? $('#info-body .btn-success'), title: row ? 'Exact here' : 'Done', text: row ? [$('input', row).checked ? 'Clear this one.' : 'Tick this one.'] : ['Close the dialog.'] };
  }
  if (modal && modal.id !== 'quiver-modal') return { k, at: $('.btn-close', modal), title: 'Back to the proof', text: ['Close this when you have seen it.'] };
  if (modal) return P && W.inserting ? { k, ...inView(P) } : { k, at: $('.btn-close', modal), title: 'Back to the proof', text: ['Close the editor to go on.'] };
  // Goals and premises that the proof declares.
  for (const [i, j] of idx.entries()) if (j >= 0 && proof[i].by?.as && S[j].by?.as !== proof[i].by.as) { const b = all('.obligation button', card(j)).find((x) => x.textContent === (proof[i].by.as === 'goal' ? '+ Goal' : '+ Premise')); if (b) return { k: i, at: b, title: proof[i].by.as === 'goal' ? 'To be shown' : 'Assume it', text: [proof[i].by.as === 'goal' ? 'The rule needs this. The proof shows it in a later step, so make it a goal.' : 'The proof takes this as an extra premise.'] }; }
  if (k < 0) {
    if (idx.at(-1) === S.length - 1) return { done: true };
    const j = idx.at(-1), b = all('.between')[j] && all('.between button', $('.sequence')).find((x) => x.ariaLabel === `Swap steps ${j + 1} and ${j + 2}`);
    return { k: proof.length - 1, at: b ?? card(j), title: 'The goal comes last', text: b ? ['Swap it towards the end.'] : ['Everything is there, but a proof has to end with its goal.'] };
  }
  const by = P.by ?? {}, from = by.from === undefined ? -1 : idx[by.from], tool = (j, sel) => { const c = card(j); return c && !c.classList.contains('is-picked') ? { at: $('.pick', c), pick: true } : { at: $(sel, c) }; };
  const first = (j, sel, title, text) => { const t = tool(j, sel); return { k, at: t.at, title: t.pick ? `Select step ${j + 1}` : title, text: t.pick ? ['Click it. Its buttons appear.'] : text }; };
  if (near >= 0) return first(near, '.prove-tools [aria-label^="Exact at"]', 'Say where it is exact', ['The drawing is right. Press this to mark where it is exact.']);
  if (by.given !== undefined) { const b = all('.step-add button').find((x) => x.dataset.given === String(by.given)); if (b) return { k, at: b, title: 'Start from what is given', text: ['Add this diagram.'] }; }
  if (by.rule && from >= 0) {
    const panel = $('#rules-panel.show'), name = B.rule(by.rule)?.title ?? by.rule;
    if (!panel || B.panelAt() !== from) return first(from, '.is-rules', 'Look for a rule', [`This step uses “${name}” on step ${from + 1}. Press Rules.`]);
    const hits = all('.result', panel).filter((r) => r.dataset.rule === by.rule), sub = (r) => JSON.parse(r.dataset.sub), open = (r) => JSON.parse(r.dataset.choose), fits = (r) => Object.entries(by.with ?? {}).every(([v, x]) => open(r).includes(v) || !(v in sub(r)) || normal(sub(r)[v]) === normal(x));
    const hit = hits.find(fits), find = $('.rules-find input', panel);
    if (!hit) return find.value ? { k, at: find, title: 'Show all rules again', text: ['Clear this box.'], type: '' } : { k, at: panel, title: 'This one is hard to find', text: [`“${name}” can be used here in many ways, and the one we need is not listed. Let the lesson do this step.`] };
    if (all('.result', panel).length > 4 && !find.value.trim()) return { k, at: find, title: 'Find the rule', text: ['Type a part of its name, or scroll down to it.'], type: name.split(':')[0] };
    const field = all('.name-field input', hit).find((x) => by.with[x.dataset.name] !== undefined && normal(x.value) !== normal(by.with[x.dataset.name]));
    if (field) return { k, at: field, title: 'Name what is new', text: ['The proof calls it this:'], type: by.with[field.dataset.name] };
    return { k, at: $('.btn-success', hit), title: `“${name}”`, text: ['This is the way we need. Press Apply.'] };
  }
  if (by.functor && from >= 0) {
    const item = $(`.functor-pick [data-functor="${by.functor}"]`);
    if (item) return { k, at: item, title: 'Choose the functor', text: [functor(by.functor)?.name ?? by.functor] };
    return first(from, '.is-functor', 'Apply a functor', [`Take the image of step ${from + 1}.`]);
  }
  if (by.glue) {
    const [a, b] = by.glue.map((x) => idx[x]), item = $(`.glue-pick [data-glue="${a} ${b} ${by.side}"]`);
    if (item) return { k, at: item, title: 'Glue them', text: [`Steps ${a + 1} and ${b + 1} share this side. The result goes to the end of the proof.`] };
    // Sides are a matter of layout: lay the two out as the proof does. The arrows stay as they are.
    if (a >= 0 && b >= 0 && !seam(S[a], S[b], by.side) && !run.laid?.has(k)) { (run.laid ??= new Set()).add(k); B.redraw([[a, proof[by.glue[0]].diagram], [b, proof[by.glue[1]].diagram]]); }
    if (a >= 0 && b >= 0) return first(a, '.is-glue', 'Glue two diagrams', [`Steps ${a + 1} and ${b + 1} have a side in common. Press this to see what step ${a + 1} can be glued to.`]);
  }
  // Drawn by hand: start from the step that leaves the least to do.
  const cost = (s) => { if (!s) return P.diagram.length - 2; const c = compare(s.diagram, P.diagram); return c.spareArrows.length + c.spareNodes.length + (P.diagram.length - 2 - c.node.size - c.arrow.size) + (s.category === P.category ? 0 : 1); };
  const tries = [...new Set([S.length - 1, ...(k < proof.length - 1 && from >= 0 ? [from] : [])])].filter((j) => j >= 0), best = tries.sort((x, y) => cost(S[x]) - cost(S[y]))[0];
  if (best !== undefined && cost(S[best]) < cost(null)) return first(best, '.prove-tools [aria-label^="Draw the next step"]', 'Draw the next step', [`It is like step ${best + 1}, so start from that.`]);
  return { k, at: $('.step-add .btn-primary'), title: 'Draw the next step', text: ['Start with an empty drawing.'] };
}
/** The next hint, unless the list of rules covers what it points at. */
function hint() {
  const s = next(), panel = $('#rules-panel.show'), t = s.at;
  if (!panel || !(t instanceof Element) || panel.contains(t) || $('.modal.show')) return s;
  const under = () => { const r = t.getBoundingClientRect(); return r.right > panel.getBoundingClientRect().left && r.bottom > panel.getBoundingClientRect().top; };
  if (under()) t.scrollIntoView({ block: 'center', inline: 'center' });
  return under() ? { k: s.k, at: $('.btn-close', panel), title: 'Close the rules', text: ['They cover what comes next.'] } : s;
}
const names = (q, [i, j]) => [i, j].map((x) => `${bareName(q[2 + q[2 + x][0]][2])}>${bareName(q[2 + x][2])}>${bareName(q[2 + q[2 + x][1]][2])}`).join(' ');

/** Puts the step in as it stands in the proof. */
function doIt() {
  const { proof } = run, B = board(); if (!B) return;
  closeDialogs();
  const go = () => {
    const idx = placed(proof, B.steps()), k = idx.indexOf(-1); if (k < 0) { if (idx.at(-1) !== B.steps().length - 1) B.last(idx.at(-1)); return; }
    const by = { ...proof[k].by }, ok = (x) => idx[x] >= 0;
    if (by.from !== undefined) { if (ok(by.from)) by.from = idx[by.from]; else delete by.from; }
    if (by.glue) by.glue = by.glue.map((x) => idx[x]);
    B.add({ ...proof[k], by });
  };
  $('.modal.show') ? setTimeout(go, 450) : go();
}

/* ---- on the screen ---- */
const rectOf = (t) => {
  if (!t) return null;
  if (t instanceof Element) return visible(t) || t.matches?.('input') ? (visible(t) ? t : t.closest('.option, label') ?? t).getBoundingClientRect() : null;
  const f = $('#quiver-frame').getBoundingClientRect(), move = (r) => new DOMRect(r.left + f.left, r.top + f.top, r.width, r.height);
  if (t.point) { const d = t.small ?? 34; return move(new DOMRect(t.point[0] - d, t.point[1] - d, 2 * d, 2 * d)); }
  if (!t.el) return null;
  const r = (t.el.querySelector?.('.content') ?? t.el).getBoundingClientRect(); return r.width ? move(r) : null;
};
const words = (list) => list.map((x) => (typeof x === 'string' ? x : tex(x.tex)));
const button = (text, cls, onclick, more = {}) => h('button', { type: 'button', className: `btn btn-sm ${cls}`, textContent: text, onclick, ...more });

function tick() {
  if (!run) return;
  if (!route().startsWith(run.route)) return stop();
  let s; try { s = hint(); } catch (e) { console.error(e); return; }
  const { layer, card: box, ring, ring2, pointer } = run;
  const home = $('.modal.show') ?? document.body; if (layer.parentElement !== home) home.append(layer);
  if (s.done) return finished();
  run.hint = s;
  const key = JSON.stringify([s.k, s.title, s.text, s.type]);
  if (key !== run.key) {
    run.key = key; run.fresh = true;
    const P = run.proof[s.k], why = P && (run.why === s.k ? run.whyEl : (run.why = s.k, run.whyEl = h('div', { className: 'teach-why' }, h('div', { className: 'match-pic' }, pictureOf(P, 250)), reasonFor(run.proof, s.k, run.aim))));
    const copy = s.type ? h('button', { type: 'button', className: 'teach-type', title: 'Copy it', onclick: () => { navigator.clipboard?.writeText(s.type).then(() => { said.textContent = 'Copied'; }, () => {}); } }, h('code', { textContent: s.type }), h('small', {}, 'Copy')) : null, said = copy?.lastChild;
    box.replaceChildren(h('div', { className: 'tour-top' }, h('span', { textContent: s.k === undefined ? 'Teach me this proof' : `Step ${s.k + 1} of ${run.proof.length}` }), h('button', { type: 'button', className: 'btn-close', ariaLabel: 'End the lesson', onclick: () => stop() })),
      h('div', { className: 'tour-bar', ariaHidden: 'true' }, h('i', { style: `width:${((s.k ?? 0) / run.proof.length) * 100}%` })),
      h('div', { ariaLive: 'polite' }, h('h3', {}, s.title), h('p', {}, ...words(s.text)), copy),
      why ? h('details', { open: run.open, ontoggle: (e) => { run.open = e.target.open; } }, h('summary', { textContent: 'What this step says' }), why) : null,
      h('div', { className: 'tour-acts' }, button('Do this step for me', 'btn-link', doIt)));
  }
  let r = rectOf(s.at);
  if (r && s.at instanceof Element && run.fresh) { run.fresh = false; if (r.top < 80 || r.bottom > innerHeight - 10 || r.left < 0 || r.right > innerWidth) { s.at.scrollIntoView({ block: 'center', inline: 'center' }); r = rectOf(s.at); } }
  const put = (el, b) => { el.hidden = !b; if (b) Object.assign(el.style, { left: `${b.left - 6}px`, top: `${b.top - 6}px`, width: `${b.width + 12}px`, height: `${b.height + 12}px` }); };
  put(ring, r); const r2 = rectOf(s.also); put(ring2, r2);
  // The card stands beside what it talks about and never on it. In the editor it keeps to a corner, out of the way of the drawing.
  const w = innerWidth, t = innerHeight, cw = box.offsetWidth, ch = box.offsetHeight, gap = 30, clash = (x, y, b) => b && x < b.right + 14 && x + cw > b.left - 14 && y < b.bottom + 14 && y + ch > b.top - 14;
  const clampX = (x) => Math.max(10, Math.min(x, w - cw - 10)), clampY = (y) => Math.max(10, Math.min(y, t - ch - 10)), corner = [[w - cw - 14, t - ch - 14], [w - cw - 14, 76], [14, t - ch - 14], [14, 76]];
  const mx = r ? r.left + r.width / 2 : w / 2, my = r ? r.top + r.height / 2 : t / 2, by = r ? [[clampX(mx - cw / 2), r.bottom + gap], [clampX(mx - cw / 2), r.top - gap - ch], [r.right + gap, clampY(my - ch / 2)], [r.left - gap - cw, clampY(my - ch / 2)]] : [];
  const spots = $('#quiver-modal.show') ? [...corner, ...by] : [...by, ...corner], [x, y] = spots.find(([a, b]) => a >= 6 && b >= 6 && a + cw <= w - 4 && b + ch <= t - 4 && !clash(a, b, r) && !clash(a, b, r2)) ?? corner[0];
  Object.assign(box.style, { left: `${x}px`, top: `${y}px` });
  // An arrow from the card to the target.
  pointer.toggleAttribute('hidden', !r);
  if (r) {
    const from = [Math.max(x, Math.min(mx, x + cw)), Math.max(y, Math.min(my, y + ch))], end = [Math.max(r.left - 9, Math.min(from[0], r.right + 9)), Math.max(r.top - 9, Math.min(from[1], r.bottom + 9))], d = Math.hypot(end[0] - from[0], end[1] - from[1]);
    pointer.toggleAttribute('hidden', d < 12);
    pointer.firstChild.setAttribute('d', `M${from}L${end}`);
    const drag = pointer.lastChild; drag.toggleAttribute('hidden', !s.drag || !r2);
    if (s.drag && r2) { const [p, q] = [r, r2].map((b) => [b.left + b.width / 2, b.top + b.height / 2]), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], a = Math.min(l / 3, Math.min(24, r.width / 2 + 4)); drag.setAttribute('d', `M${p[0] + u[0] * a} ${p[1] + u[1] * a}L${q[0] - u[0] * 30} ${q[1] - u[1] * 30}`); }
  }
}

/** chase: a stored proof. aim: what it proves. */
export function teach(chase, aim) {
  if (run) stop();
  closeDialogs();
  const key = `quiverdc.chase:${chase.rule}/new${chase.in ? `@${chase.in}` : ''}`, go = `#/prove/${chase.rule}${chase.in ? `@${chase.in}` : ''}`;
  setAside(key);
  const ring = h('div', { className: 'teach-ring', hidden: true }), ring2 = h('div', { className: 'teach-ring is-second', hidden: true }), box = h('div', { className: 'tour-card teach-card', role: 'dialog', ariaLabel: 'Teach me this proof' });
  const svg = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" class="teach-arrow"><path marker-end="url(#teach-tip)"/><defs><marker id="teach-tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs><path class="is-drag" marker-end="url(#teach-tip)"/></svg>', 'image/svg+xml').documentElement;
  run = { proof: chase.steps, chase, aim, key: '', route: go, storage: key, layer: h('div', { className: 'tour-layer teach-layer' }, ring, ring2, svg, box), ring, ring2, pointer: svg, card: box, open: innerWidth > 700 };
  document.body.append(run.layer);
  if (route() === go) reroute(); else location.hash = go;
  setTimeout(() => { if (run) { run.timer = setInterval(tick, 150); tick(); } }, 300);
}
function finished() {
  const { chase } = run; clearInterval(run.timer);
  run.ring.hidden = run.ring2.hidden = true; run.pointer.toggleAttribute('hidden', true);
  run.card.replaceChildren(h('div', { className: 'tour-top' }, h('span', { textContent: 'Finished' })), h('h3', { textContent: 'You have proved it' }), h('p', { textContent: `“${aimTitle()}” in ${chase.steps.length} steps. Every step is on the page, and you can go on working on it.` }),
    h('div', { className: 'tour-acts' }, button('Keep it as my draft', 'btn-link', () => stop(true)), button('Done', 'btn-info', () => stop())));
  Object.assign(run.card.style, { left: `${(innerWidth - run.card.offsetWidth) / 2}px`, top: '90px' });
}
/** What the lesson points at now, for tests: {k, title, rect, second, type?, double?, drag?} or {done}. */
export const pointing = () => { if (!run) return null; if (!run.hint || $('.teach-card h3')?.textContent === 'You have proved it') return { done: !!run.hint }; const s = run.hint, b = (t) => { const r = rectOf(t); return r && [r.left, r.top, r.width, r.height]; }; return { k: s.k, title: s.title, said: $('.teach-card p')?.textContent, rect: b(s.at), second: b(s.also), type: s.type, double: s.double, drag: s.drag, typing: !!s.at?.frame }; };
const aimTitle = () => run.aim.title;
export function stop(keep = false) {
  if (!run) return;
  const { route: r } = run;
  clearInterval(run.timer); run.layer.remove(); run = null;
  if (keep) { bringBack(true); return; }
  bringBack();
  if (route().startsWith(r)) reroute();
}
