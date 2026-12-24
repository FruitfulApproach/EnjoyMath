// The full Markdown editor: formatting bar, $ handling, Quiver diagrams and a live preview.
// It holds one document or several, each on its own tab.
import { renderInto } from './render.js';
import { openQuiver } from './quiver.js';
import { embedCode, fromUrl, pairCode } from './qjson.js';
import { functorsFor, imageOf, nameIn } from './actions.js';
import { metaOf } from './categories.js';
import { badges, functor, tex } from './badges.js';
import { canonicalKey, describeKey } from './canon.js';
import { citationMarkdown, pickCitation } from './citations.js';
import { h } from './propose.js';
import { pickRule } from './remarks.js';

/** The closing line of the block around this line, or null when it is outside every block. */
export function blockEnd(lines, at) {
  let open = false;
  for (let i = 0; i < lines.length; i++) {
    if (/^:{3,} *\w+/.test(lines[i])) open = true;
    else if (/^:{3,} *$/.test(lines[i])) { if (open && i >= at) return i; open = false; }
    if (i >= at && !open) return null;
  }
  return null;
}

let defined = false;
function defineMode() {
  if (defined) return;
  defined = true;
  CodeMirror.defineMode('enjoymath', (cfg) => {
    return CodeMirror.overlayMode(CodeMirror.getMode(cfg, 'markdown'), {
      startState: () => ({ in: '' }), copyState: (s) => ({ ...s }),
      token(s, st) {
        if (s.sol() && !st.in && s.match(/^:::+ *\w*/)) return 'directive';
        if (st.in) {
          while (!s.eol()) { if (s.match('\\$')) continue; if (s.match(st.in)) { st.in = ''; return 'math'; } s.next(); }
          if (st.in === '$') st.in = '';
          return 'math';
        }
        if (s.match('\\$')) return null;
        if (s.match('$$')) { st.in = '$$'; return 'math'; }
        if (s.match(/^\$(?=[^\s$][^$]*\$)/)) { st.in = '$'; return 'math'; }
        s.next(); while (!s.eol() && !/[$\\]/.test(s.peek())) s.next();
        return null;
      },
    });
  });
}

/**
 * docs: [{key, label, text, extra?: element shown with this tab, note?: hint under the editor}]
 * Call mount() once el is on the page.
 */
export function markdownEditor({ docs, onChange }) {
  let cm, current = docs[0];
  const preview = h('div', { className: 'prose preview', ariaLabel: 'Preview' });
  const area = h('textarea', { ariaLabel: 'Markdown source' });
  const tool = (label, name, fn) => h('button', { type: 'button', className: 'btn btn-sm btn-outline-secondary', innerHTML: label, ariaLabel: name, title: name, onclick: () => { fn(); cm.focus(); } });
  const wrap = (a, b = a) => () => { const s = cm.getSelection(); cm.replaceSelection(a + s + b, 'around'); if (!s) { const c = cm.getCursor('to'); cm.setCursor(cm.posFromIndex(cm.indexFromPos(c) - b.length)); } };
  const block = (text) => () => { const c = cm.getCursor(); const lead = cm.getLine(c.line).trim() ? '\n\n' : ''; cm.setCursor({ line: c.line }); cm.replaceSelection(`${lead}${text}\n`); };
  // A statement is never put inside another one: from within a block, it goes after it.
  const after = (text) => () => {
    const c = cm.getCursor(), end = blockEnd(cm.getValue().split('\n'), c.line);
    if (end !== null) { cm.setCursor({ line: end }); cm.replaceSelection('\n'); }
    block(text)();
  };
  const stmt = (k) => after(`::: ${k}\n\n:::`);

  const tabs = ['write', 'preview'].map((t) => h('button', { type: 'button', className: `btn btn-sm btn-outline-primary${t === 'write' ? ' active' : ''}`, textContent: t === 'write' ? 'Write' : 'Preview', ariaPressed: String(t === 'write'), onclick: () => {
    layout.dataset.show = t; tabs.forEach((b) => { const on = b.textContent.toLowerCase() === t; b.classList.toggle('active', on); b.ariaPressed = String(on); });
    if (t === 'write') cm.refresh();
  } }));
  const layout = h('div', { className: 'editor' }, h('div', { className: 'editor-src' }, area), h('div', { className: 'editor-view' }, preview));
  layout.dataset.show = 'write';

  const docTabs = docs.length > 1 ? docs.map((d) => h('button', { type: 'button', role: 'tab', className: 'nav-link', textContent: d.label, onclick: () => { show(d.key); cm.focus(); } })) : [];
  const note = h('p', { className: 'form-text' });
  const mark = () => {
    docTabs.forEach((b, i) => { const on = docs[i] === current; b.classList.toggle('active', on); b.ariaSelected = String(on); });
    docs.forEach((d) => { if (d.extra) d.extra.hidden = d !== current; });
    note.textContent = current.note ?? '';
  };
  const el = h('div', { className: 'md-editor' },
    docs.length > 1 ? h('div', { className: 'nav nav-tabs doc-tabs', role: 'tablist' }, ...docTabs) : null,
    h('div', { className: 'editor-tools', role: 'toolbar', ariaLabel: 'Formatting' },
      h('div', { className: 'btn-group' }, tool('<b>B</b>', 'Bold', wrap('**')), tool('<i>I</i>', 'Italic', wrap('*')), tool('H', 'Heading', block('## '))),
      h('div', { className: 'btn-group' }, tool('$', 'Inline math', wrap('$')), tool('$$', 'Display math', wrap('$$\n', '\n$$'))),
      h('div', { className: 'btn-group' }, tool('Definition', 'Insert a definition', stmt('definition')), tool('Theorem', 'Insert a theorem and its exercise', after('::: theorem\n\n:::\n\n::: exercise\nProve it.\n:::')), tool('Exercise', 'Insert an exercise', stmt('exercise')), tool('Remark', 'Insert a remark', stmt('remark'))),
      h('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: 'Quiver diagram', onclick: insertDiagram }),
      h('button', { type: 'button', className: 'btn btn-sm btn-outline-secondary', textContent: 'Citation', title: 'Insert a citation', onclick: () => pickCitation((c) => { cm.replaceSelection(citationMarkdown(c)); cm.focus(); }) }),
      h('button', { type: 'button', className: 'btn btn-sm btn-outline-secondary', textContent: 'Rule', title: 'Insert a link to a diagram rule', onclick: () => pickRule((t) => { cm.replaceSelection(t); cm.focus(); }) }),
      ...docs.map((d) => d.extra).filter(Boolean),
      h('div', { className: 'btn-group editor-tabs' }, ...tabs)),
    layout, note);

  let timer;
  const refresh = () => renderInto(preview, cm.getValue());
  function show(key) {
    const next = docs.find((d) => d.key === key);
    if (!next || next === current) return;
    current = next;
    cm.swapDoc(current.doc);
    cm.refresh();
    mark(); fold(); refresh();
  }
  function mount() {
    defineMode();
    cm = CodeMirror.fromTextArea(area, { mode: 'enjoymath', lineWrapping: true, viewportMargin: 50, extraKeys: { Tab: false, 'Shift-Tab': false, 'Ctrl-B': wrap('**'), 'Ctrl-I': wrap('*'), 'Ctrl-M': wrap('$') } });
    cm.getInputField().setAttribute('aria-label', 'Markdown source');
    for (const d of docs) d.doc = CodeMirror.Doc(d.text ?? '', 'enjoymath');
    cm.swapDoc(current.doc);
    // "$" closes itself, wraps a selection, and steps over an existing "$".
    cm.on('keypress', (_, e) => {
      if (e.key !== '$') return;
      const sel = cm.getSelection(), c = cm.getCursor(), line = cm.getLine(c.line), next = line[c.ch], prev = line[c.ch - 1];
      if (sel) { e.preventDefault(); wrap('$')(); }
      else if (prev === '$' && next === '$') { e.preventDefault(); cm.replaceSelection('$$'); cm.setCursor({ line: c.line, ch: c.ch + 1 }); }
      else if (next === '$') { e.preventDefault(); cm.setCursor({ line: c.line, ch: c.ch + 1 }); }
      else if (prev !== '\\' && (!next || /[\s.,;:)\]]/.test(next)) && !(line.slice(0, c.ch).split('$').length % 2 === 0)) { e.preventDefault(); wrap('$')(); }
    });
    cm.on('change', () => {
      fold();
      clearTimeout(timer);
      timer = setTimeout(refresh, 250);
      onChange?.();
    });
    mark(); fold(); refresh();
  }

  // Embed codes are long, so each shows as a button that reopens its diagram.
  const fold = () => {
    for (const m of cm.getValue().matchAll(/(?:<!-- https:\/\/q\.uiver\.app\/#\S* -->\s*)?<iframe class="quiver-embed"(?! data-functor)[^>]*><\/iframe>(?:<iframe class="quiver-embed" data-functor="([\w-]*)"[^>]*><\/iframe>)?/g)) {
      const from = cm.posFromIndex(m.index), to = cm.posFromIndex(m.index + m[0].length);
      if (cm.findMarks(from, to).length) continue;
      const q = fromUrl(m[0]), by = m[1] || null;
      if (!q) continue;
      const open = h('button', { type: 'button', className: 'embed-chip' }, `Edit diagram (${describeKey(canonicalKey(q))})`, badges(metaOf(m[0]), { link: false, q }));
      const chip = h('span', { className: 'embed-chips' }, open);
      const mark = cm.markText(from, to, { replacedWith: chip, atomic: true });
      const at = () => { const r = mark.find(); return r && { from: cm.indexFromPos(r.from), to: cm.indexFromPos(r.to) }; };
      open.onclick = () => { const place = at(); if (place) openQuiver({ diagram: q, meta: metaOf(m[0]), place: { ...place, by, doc: current.key }, pair: true, insert: (next, meta, f) => putDiagram({ ...place, by, doc: current.key }, next, meta, f) }); };
      if (by) {
        const f = functor(by);
        chip.append(h('span', { className: 'embed-image' }, 'and its image under ', f ? tex(nameIn(f, metaOf(m[0]).category, q)) : by,
          h('button', { type: 'button', className: 'btn btn-sm btn-link link-danger', textContent: 'Remove image', onclick: () => { const place = at(); if (place) putDiagram({ ...place, doc: current.key }, q, metaOf(m[0])); } })));
      }
    }
  };

  function insertDiagram() {
    const i = cm.indexFromPos(cm.getCursor()), at = { from: i, to: i, doc: current.key };
    openQuiver({ place: at, pair: true, insert: (q, meta, f) => putDiagram(at, q, meta, f) });
  }
  // Redrawing a diagram that already has an image beside it redraws the image too.
  function putDiagram({ from, to, by, doc }, q, meta, f = by) {
    if (doc) show(doc);
    const fct = functorsFor(meta.category).find((x) => x.slug === f), img = fct && imageOf(q, meta, fct);
    const code = img ? pairCode(q, meta, img.q, img.meta, f) : embedCode(q, meta);
    cm.setCursor(cm.posFromIndex(from));
    if (from === to) block(`${code}\n`)();
    else cm.replaceRange(code, cm.posFromIndex(from), cm.posFromIndex(to));
    cm.focus();
  }
  const get = (key) => docs.find((d) => d.key === key)?.doc?.getValue() ?? '';
  function set(key, text) { show(key); cm.setValue(text); cm.focus(); }
  return { el, mount, get, set, show, putDiagram };
}
