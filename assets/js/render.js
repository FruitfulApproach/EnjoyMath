// Markdown -> page. Adds $…$ and $$…$$ (KaTeX), ::: blocks, q.uiver.app embeds,
// and the house rule: a statement is followed by an exercise, never a proof.
import config from '../../config.js';
import { STATEMENTS } from './format.js';
import { sha256 } from './sha256.js';
import { themed } from './theme.js';
import { metaOf } from './categories.js';
import { badges, functor, tex } from './badges.js';
import { actions, nameIn } from './actions.js';
import { labelWidth } from './draw.js';
import { encode, fromUrl } from './qjson.js';
import { withRed } from './cycles.js';

const KINDS = [...STATEMENTS, 'definition', 'example', 'remark', 'exercise', 'proof', 'hint'];
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const mathSpan = (tex, display) => `<span class="math${display ? ' math-display' : ''}">${esc(tex)}</span>`;

const md = new marked.Marked({
  gfm: true,
  extensions: [
    {
      name: 'mathBlock', level: 'block',
      start: (s) => s.match(/^ {0,3}\$\$/m)?.index,
      tokenizer(s) {
        const m = s.match(/^ {0,3}\$\$([\s\S]+?)\$\$[ \t]*(?:\n|$)/);
        return m && { type: 'mathBlock', raw: m[0], tex: m[1].trim() };
      },
      renderer: (t) => `<p>${mathSpan(t.tex, true)}</p>`,
    },
    {
      name: 'mathInline', level: 'inline',
      start: (s) => s.indexOf('$') < 0 ? undefined : s.indexOf('$'),
      tokenizer(s) {
        let m = s.match(/^\$\$((?:\\[\s\S]|[^\\$])+?)\$\$/);
        if (m) return { type: 'mathInline', raw: m[0], tex: m[1].trim(), display: true };
        m = s.match(/^\$(?!\s)((?:\\[\s\S]|[^\\$])*?(?:\\[\s\S]|[^\\$\s]))\$(?!\d)/);
        return m && { type: 'mathInline', raw: m[0], tex: m[1] };
      },
      renderer: (t) => mathSpan(t.tex, t.display),
    },
    {
      name: 'directive', level: 'block',
      start: (s) => s.match(/^:::/m)?.index,
      tokenizer(s) {
        const m = s.match(/^(:{3,}) *(\w+) *(.*)\n([\s\S]*?)\n\1 *(?:\n|$)/);
        if (!m || !KINDS.includes(m[2])) return;
        return { type: 'directive', raw: m[0], kind: m[2], label: m[3].trim(), tokens: this.lexer.blockTokens(m[4], []), labelTokens: this.lexer.inlineTokens(m[3].trim()) };
      },
      renderer(t) {
        const inner = this.parser.parse(t.tokens), name = this.parser.parseInline(t.labelTokens);
        if (t.kind === 'hint') return `<details class="hint"><summary>${name || 'Hint'}</summary>${inner}</details>`;
        return statement(t.kind, name, inner, t.number);
      },
    },
  ],
});

function statement(kind, name, inner, number) {
  const isEx = kind === 'exercise' || kind === 'proof';
  const label = kind === 'proof' ? 'Proof, as an exercise' : `${cap(kind)}${number ? ` ${number}` : ''}`;
  return `<section class="stmt stmt-${isEx ? 'exercise' : kind}"><h3 class="stmt-label"><span class="stmt-tag">${label}</span>${name ? `<span class="stmt-name">${name}</span>` : ''}</h3><div class="stmt-body">${inner}${isEx ? '<span class="working-slot"></span>' : ''}</div></section>`;
}

/** Returns [{html, raw}] for each top-level block; raw is the exact source. */
function blocks(src) {
  const tokens = md.lexer(src);
  const counts = {};
  const out = [];
  const real = tokens.filter((t) => t.type !== 'space');
  real.forEach((t, i) => {
    if (t.type === 'directive' && !['remark', 'proof', 'hint'].includes(t.kind)) {
      const series = t.kind === 'exercise' ? 'exercise' : 'statement';
      t.number = counts[series] = (counts[series] ?? 0) + 1;
    }
    out.push({ html: md.parser([t]), raw: t.raw.replace(/\n+$/, '') });
    const next = real[i + 1];
    if (t.type === 'directive' && STATEMENTS.includes(t.kind) && !(next?.type === 'directive' && ['exercise', 'proof'].includes(next.kind))) {
      out.push({ html: statement('proof', '', `<p>Prove ${cap(t.kind)} ${t.number}.</p>`), raw: null });
    }
  });
  return out;
}

const purifier = DOMPurify();
purifier.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe' && !node.getAttribute('src')?.startsWith('https://q.uiver.app/#')) node.remove();
});
const PURIFY = {
  ADD_TAGS: ['iframe'], ADD_ATTR: ['data-commutes', 'data-category', 'data-functor'], FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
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
  el.replaceChildren(...blocks(src).map(({ html, raw }) => {
    const div = document.createElement('div');
    div.className = 'blk';
    div.innerHTML = purifier.sanitize(html, PURIFY);
    if (!div.childNodes.length || (!div.textContent.trim() && !div.querySelector('img,iframe,hr'))) div.hidden = true;
    if (raw !== null && opts.onComment && !div.hidden) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'blk-comment'; b.textContent = 'Comment';
      b.setAttribute('aria-label', 'Comment on this passage');
      b.onclick = () => opts.onComment(raw);
      div.append(b);
    }
    return div;
  }));
  typeset(el);
  for (const f of el.querySelectorAll('iframe')) {
    f.loading = 'lazy'; f.title = 'Commutative diagram'; f.className = 'quiver-embed'; f.src = themed(f.getAttribute('src'));
    const box = document.createElement('div');
    box.className = 'cd-box';
    const meta = metaOf(f.outerHTML), q = fromUrl(f.src), by = f.dataset.functor;
    // A commuting diagram with a cycle is shown with the cycle in red. The source is left alone.
    const shown = q && withRed(q, meta.commutes);
    if (shown !== q) f.src = f.src.replace(/([#&]q=)[^&]+/, (_, k) => k + encode(shown));
    f.replaceWith(box); box.append(f, badges(meta, { q }));
    if (q) { box.append(actions(q, meta)); fitLabels(f, q); }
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
  const seen = {};
  for (const slot of el.querySelectorAll('.working-slot')) {
    if (!opts.working) { slot.className = 'working working-blank'; continue; }
    const text = slot.closest('.stmt').textContent;
    const id = sha256(text).slice(0, 16);
    seen[id] = (seen[id] ?? 0) + 1;
    slot.replaceWith(working(`enjoymath.working:${opts.working}:${id}:${seen[id]}`));
  }
}

// Quiver fits an embed to its grid, not to its labels, so Hom(A, X) at the edge would be cut off.
// Long labels get an explicit scale, worked out once the frame has a width.
function fitLabels(f, q) {
  const vs = q.slice(2, 2 + q[1]), cols = new Map();
  for (const [x, , label = ''] of vs) cols.set(x, Math.max(cols.get(x) ?? 128, labelWidth(label) * 15 + 64));
  if (![...cols.values()].some((w) => w > 150)) return;
  const span = (i) => Math.max(...vs.map((v) => v[i])) - Math.min(...vs.map((v) => v[i])) + 1;
  const W = [...cols.values()].reduce((a, b) => a + b, 0) + (span(0) - cols.size) * 128 + 40 + 30 * Math.max(0, ...q.slice(2 + q[1]).map((e) => (typeof e[2] === 'string' ? labelWidth(e[2]) : 0))), H = span(1) * 128 + 60;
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

// The working space under each exercise: type a proof, click away to typeset it.
function working(key) {
  const box = document.createElement('div');
  box.className = 'working';
  const area = document.createElement('textarea');
  area.placeholder = 'Your proof goes here.';
  area.setAttribute('aria-label', 'Your proof');
  const view = document.createElement('div');
  view.className = 'working-view'; view.hidden = true; view.tabIndex = 0;
  view.setAttribute('role', 'button'); view.setAttribute('aria-label', 'Your proof. Press Enter to edit.');
  const note = document.createElement('p');
  note.className = 'quiet'; note.textContent = 'Saved in this browser only. Markdown and $…$ work.';
  try { area.value = localStorage.getItem(key) ?? ''; } catch { note.textContent = 'This browser won’t save your working.'; }
  const fit = () => { area.style.height = 'auto'; area.style.height = `${Math.ceil((area.scrollHeight + 2) / 24) * 24}px`; };
  const show = () => {
    if (!area.value.trim()) return;
    view.innerHTML = purifier.sanitize(md.parse(area.value), PURIFY); typeset(view);
    area.hidden = true; view.hidden = false;
  };
  const edit = () => { view.hidden = true; area.hidden = false; fit(); area.focus(); };
  area.oninput = () => { fit(); try { localStorage.setItem(key, area.value); } catch { /* not saved */ } };
  area.onblur = show;
  view.onclick = (e) => { if (!e.target.closest('a')) edit(); };
  view.onkeydown = (e) => { if (e.key === 'Enter' && e.target === view) { e.preventDefault(); edit(); } };
  box.append(area, view, note);
  show();
  return box;
}
