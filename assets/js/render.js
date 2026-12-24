// Markdown -> page. Adds $…$ and $$…$$ (KaTeX), ::: blocks, q.uiver.app embeds,
// and the house rule: a statement is followed by an exercise, never a proof.
import { exercises } from './exercises.js';
import config from '../../config.js';
import { sha256 } from './sha256.js';
import { themed } from './theme.js';
import { metaOf } from './categories.js';
import { badges, functor, tex } from './badges.js';
import { actions, nameIn } from './actions.js';
import { labelWidth } from './draw.js';
import { encode, fromUrl } from './qjson.js';
import { cap, markdown } from './markdown.js';
import { cleanLinks } from './nav.js';
import { tagRow } from './tagging.js';
import { addRemark, remarkSlot } from './remarks.js';
import { withRed } from './cycles.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const mathSpan = (tex, display) => `<span class="math${display ? ' math-display' : ''}">${esc(tex)}</span>`;

const { md, blocks } = markdown(marked.Marked, mathSpan);

const purifier = DOMPurify();
purifier.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe' && !node.getAttribute('src')?.startsWith('https://q.uiver.app/#')) node.remove();
});
const PURIFY = {
  ADD_TAGS: ['iframe'], ADD_ATTR: ['data-commutes', 'data-category', 'data-functor', 'data-name'], FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
  FORBID_ATTR: ['style', 'id', 'name', 'data-act', 'data-bs-toggle', 'data-bs-target', 'data-bs-dismiss'], ALLOW_DATA_ATTR: false,
};

export function typeset(root) {
  for (const el of root.querySelectorAll('span.math')) {
    const display = el.classList.contains('math-display');
    katex.render(el.textContent, el, { displayMode: display, throwOnError: false, macros: { ...config.macros } });
  }
}

/** Render source into el. opts.working keeps private notes; opts.onComment adds comment buttons. */
export function renderInto(el, src, opts = {}) {
  el.replaceChildren(...blocks(src).map(({ html, raw, tags, key, kind, name, number }) => {
    const div = document.createElement('div');
    div.className = 'blk';
    div.innerHTML = purifier.sanitize(html, PURIFY);
    if (!div.childNodes.length || (!div.textContent.trim() && !div.querySelector('img,iframe,hr'))) div.hidden = true;
    if (key) {
      div.dataset.key = key;
      const row = tagRow(tags, opts.tagging ? { path: opts.tagging, name: name || `${cap(kind)}${number ? ` ${number}` : ''}`, statement: kind, key } : null);
      if (row) div.querySelector('.stmt-label').append(row);
      if (opts.tagging) {
        const what = name || `this ${kind}`, slot = remarkSlot(opts.tagging, { at: key, name: what, add: false });
        if (kind !== 'remark') row?.append(addRemark(opts.tagging, key, what, 'cd-badge add-topic'));
        if (slot) div.append(slot);
      }
    }
    if (raw !== null && opts.onComment && !div.hidden) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'blk-comment'; b.textContent = 'Comment';
      b.setAttribute('aria-label', 'Comment on this passage');
      b.onclick = () => opts.onComment(raw);
      div.append(b);
    }
    return div;
  }));
  typeset(el); cleanLinks(el);
  const twins = new Map(); // the same diagram may stand on a page more than once
  for (const f of el.querySelectorAll('iframe')) {
    f.loading = 'lazy'; f.title = 'Commutative diagram'; f.className = 'quiver-embed'; f.src = themed(f.getAttribute('src'));
    const box = document.createElement('div');
    box.className = 'cd-box';
    const meta = metaOf(f.outerHTML), q = fromUrl(f.src), by = f.dataset.functor;
    // A commuting diagram with a cycle is shown with the cycle in red. The source is left alone.
    const shown = q && withRed(q, meta.commutes);
    if (shown !== q) f.src = f.src.replace(/([#&]q=)[^&]+/, (_, k) => k + encode(shown));
    f.replaceWith(box); box.append(f, badges(meta, { q }));
    if (q) {
      const id = JSON.stringify(q), nth = twins.get(id) ?? 0;
      if (!by) twins.set(id, nth + 1);
      box.append(actions(q, meta, { home: opts.tagging && !by ? { page: opts.tagging, q, nth } : null })); fitLabels(f, q);
    }
    // An image sits to the right of the diagram it came from.
    if (by && box.previousElementSibling?.matches('.cd-box')) {
      const from = box.previousElementSibling, pair = document.createElement('div'), arrow = document.createElement('a');
      const fct = functor(by), first = from.querySelector('iframe'), start = metaOf(first.outerHTML).category;
      pair.className = 'pair'; arrow.className = 'pair-arrow'; arrow.href = `#/functors/${by}`;
      arrow.append(tex(`\\xrightarrow{\\;${fct ? nameIn(fct, start, fromUrl(first.dataset.src ?? first.src)) : 'F'}\\;}`));
      from.replaceWith(pair); pair.append(from, arrow, box);
    }
  }
  for (const t of el.querySelectorAll('table')) { t.className = 'table'; const w = document.createElement('div'); w.className = 'table-responsive'; t.replaceWith(w); w.append(t); }
  const slots = [...el.querySelectorAll('.working-slot')];
  if (!opts.working) { for (const slot of slots) slot.className = 'working working-blank'; return; }
  const seen = {}, sections = slots.map((slot) => slot.closest('.stmt'));
  const keys = sections.map((s) => { const id = sha256(s.textContent).slice(0, 16); seen[id] = (seen[id] ?? 0) + 1; return `enjoymath.working:${opts.working}:${id}:${seen[id]}`; });
  exercises(sections, keys, (view, source) => { view.innerHTML = purifier.sanitize(md.parse(source), PURIFY); typeset(view); });
}

// Quiver fits an embed to its grid, not to its labels, so Hom(A, X) at the edge would be cut off.
// Long labels get an explicit scale, worked out once the frame has a width.
function fitLabels(f, q) {
  const vs = q.slice(2, 2 + q[1]), cols = new Map();
  for (const [x, , label = ''] of vs) cols.set(x, Math.max(cols.get(x) ?? 128, labelWidth(label) * 15 + 64));
  if (![...cols.values()].some((w) => w > 150)) return;
  const span = (i) => Math.max(...vs.map((v) => v[i])) - Math.min(...vs.map((v) => v[i])) + 1;
  const W = [...cols.values()].reduce((a, b) => a + b, 0) + (span(0) - cols.size) * 128 + 40 + 30 * Math.max(0, ...q.slice(2 + q[1]).map((e) => (typeof e[2] === 'string' ? labelWidth(e[2]) : 0))), H = span(1) * 128 + 60;
  f.width = Math.max(Number(f.width) || 0, Math.ceil(W)); // as wide as its labels need, where there is room
  const src = f.src;
  f.dataset.src = src;
  f.removeAttribute('src');
  const seen = new ResizeObserver(() => {
    if (!f.clientWidth) return;
    seen.disconnect();
    const scale = Math.min(0, Math.log2(Math.min(f.clientWidth / W, f.clientHeight / H)));
    f.src = themed(src).replace('&embed', `&embed&scale=${scale.toFixed(2)}`);
  });
  seen.observe(f);
}


