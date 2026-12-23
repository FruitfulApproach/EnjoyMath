// Markdown editor with live preview, $ and $$ handling, and Quiver diagrams.
import { renderInto } from './render.js';
import { bleed } from './split.js';
import { openQuiver, resumeQuiver } from './quiver.js';
import { embedCode, fromUrl, pairCode } from './qjson.js';
import { functorsFor, imageOf, nameIn } from './actions.js';
import { metaOf } from './categories.js';
import { badges, functor, tex } from './badges.js';
import { canonicalKey, describeKey } from './canon.js';
import { frontMatter, slugify } from './format.js';
import { h, propose, noteField, noteValue } from './propose.js';

const TEMPLATE = {
  reference: `::: definition Name of the thing\nA *thing* is a set $X$ with …\n:::\n\n::: theorem\nEvery thing $X$ satisfies\n$$\nX \\cong X.\n$$\n:::\n\n::: exercise\nProve it. Start by writing down what $\\cong$ means here.\n:::\n`,
  journal: '',
};

export async function blobSha(text) { // the name git gives this exact file
  const body = new TextEncoder().encode(text), head = new TextEncoder().encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function editorView(main, { path = null, section = 'reference', source = null }) {
  const isNew = !path;
  const draftKey = `enjoymath.draft:${path ?? `new-${section}`}`;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch { /* none */ }
  const { data, body } = source ? frontMatter(source) : { data: section === 'journal' ? { date: today } : {}, body: TEMPLATE[section] };
  const base = draft?.base ?? (source && await blobSha(source));
  const start = draft ?? { title: data.title ?? '', body: body.replace(/^\n+/, '') };

  const title = h('input', { id: 'page-title', className: 'form-control form-control-lg', value: start.title, autocomplete: 'off', required: true });
  const area = h('textarea', { ariaLabel: 'Markdown source' });
  const preview = h('div', { className: 'prose preview', ariaLabel: 'Preview' });
  const status = h('span', { className: 'quiet', role: 'status', textContent: draft ? 'Your unsent draft, restored.' : '' });
  const discard = h('button', { type: 'button', className: 'btn btn-link', textContent: 'Discard draft', hidden: !draft });
  const tool = (label, name, fn) => h('button', { type: 'button', className: 'btn btn-sm btn-outline-secondary', innerHTML: label, ariaLabel: name, title: name, onclick: () => { fn(); cm.focus(); } });
  const wrap = (a, b = a) => () => { const s = cm.getSelection(); cm.replaceSelection(a + s + b, 'around'); if (!s) { const c = cm.getCursor('to'); cm.setCursor(cm.posFromIndex(cm.indexFromPos(c) - b.length)); } };
  const block = (text) => () => { const c = cm.getCursor(); const lead = cm.getLine(c.line).trim() ? '\n\n' : ''; cm.setCursor({ line: c.line }); cm.replaceSelection(`${lead}${text}\n`); };
  const stmt = (k) => block(`::: ${k}\n\n:::`);

  const tabs = ['write', 'preview'].map((t) => h('button', { type: 'button', className: `btn btn-sm btn-outline-primary${t === 'write' ? ' active' : ''}`, textContent: t === 'write' ? 'Write' : 'Preview', ariaPressed: String(t === 'write'), onclick: () => {
    layout.dataset.show = t; tabs.forEach((b) => { const on = b.textContent.toLowerCase() === t; b.classList.toggle('active', on); b.ariaPressed = String(on); });
    if (t === 'write') cm.refresh();
  } }));
  const layout = h('div', { className: 'editor' },
    h('div', { className: 'editor-src' }, area),
    h('div', { className: 'editor-view' }, preview));
  layout.dataset.show = 'write';

  main.replaceChildren(h('div', { className: 'editor-page' },
    h('div', { className: 'editor-head' },
      h('div', { className: 'flex-grow-1' }, h('label', { className: 'form-label', htmlFor: 'page-title', textContent: isNew ? `Title of the new ${section === 'journal' ? 'journal entry' : 'reference page'}` : 'Title' }), title),
      h('button', { type: 'button', className: 'btn btn-primary btn-lg', textContent: 'Propose…', onclick: send })),
    isNew ? h('p', { className: 'quiet' }, section === 'journal' ? 'Writing a reference page instead? ' : 'Writing a journal entry instead? ', h('a', { href: section === 'journal' ? '#/new' : '#/new/journal', textContent: 'Switch' })) : null,
    h('div', { className: 'editor-tools', role: 'toolbar', ariaLabel: 'Formatting' },
      h('div', { className: 'btn-group' }, tool('<b>B</b>', 'Bold', wrap('**')), tool('<i>I</i>', 'Italic', wrap('*')), tool('H', 'Heading', block('## '))),
      h('div', { className: 'btn-group' }, tool('$', 'Inline math', wrap('$')), tool('$$', 'Display math', wrap('$$\n', '\n$$'))),
      h('div', { className: 'btn-group' }, tool('Definition', 'Insert a definition', stmt('definition')), tool('Theorem', 'Insert a theorem and its exercise', block('::: theorem\n\n:::\n\n::: exercise\nProve it.\n:::')), tool('Exercise', 'Insert an exercise', stmt('exercise'))),
      h('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: 'Quiver diagram', onclick: insertDiagram }),
      h('div', { className: 'btn-group editor-tabs' }, ...tabs)),
    layout,
    h('div', { className: 'editor-foot' }, status, discard,
      isNew ? null : h('button', { type: 'button', className: 'btn btn-link link-danger ms-auto', textContent: 'Propose deleting this page…', onclick: () => propose({ title: `Delete “${data.title}”?`, body: [noteField('Why should it go? (optional)')], build: () => ({ meta: { action: 'delete-page', path }, note: noteValue() }) }) }))));

  bleed(layout);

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
  const cm = CodeMirror.fromTextArea(area, { mode: 'enjoymath', lineWrapping: true, viewportMargin: 50, extraKeys: { Tab: false, 'Shift-Tab': false, 'Ctrl-B': wrap('**'), 'Ctrl-I': wrap('*'), 'Ctrl-M': wrap('$') } });
  cm.getInputField().setAttribute('aria-label', 'Markdown source');
  cm.setValue(start.body);
  cm.clearHistory();
  // "$" closes itself, wraps a selection, and steps over an existing "$".
  cm.on('keypress', (_, e) => {
    if (e.key !== '$') return;
    const sel = cm.getSelection(), c = cm.getCursor(), line = cm.getLine(c.line), next = line[c.ch], prev = line[c.ch - 1];
    if (sel) { e.preventDefault(); wrap('$')(); }
    else if (prev === '$' && next === '$') { e.preventDefault(); cm.replaceSelection('$$'); cm.setCursor({ line: c.line, ch: c.ch + 1 }); }
    else if (next === '$') { e.preventDefault(); cm.setCursor({ line: c.line, ch: c.ch + 1 }); }
    else if (prev !== '\\' && (!next || /[\s.,;:)\]]/.test(next)) && !(line.slice(0, c.ch).split('$').length % 2 === 0)) { e.preventDefault(); wrap('$')(); }
  });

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
      open.onclick = () => { const place = at(); if (place) openQuiver({ diagram: q, meta: metaOf(m[0]), place: { ...place, by }, pair: true, insert: (next, meta, f) => putDiagram({ ...place, by }, next, meta, f) }); };
      if (by) {
        const f = functor(by);
        chip.append(h('span', { className: 'embed-image' }, 'and its image under ', f ? tex(nameIn(f, metaOf(m[0]).category, q)) : by,
          h('button', { type: 'button', className: 'btn btn-sm btn-link', textContent: 'Remove image', onclick: () => { const place = at(); if (place) putDiagram(place, q, metaOf(m[0])); } })));
      }
    }
  };

  let timer;
  const refresh = () => renderInto(preview, cm.getValue());
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      refresh();
      try { localStorage.setItem(draftKey, JSON.stringify({ title: title.value, body: cm.getValue(), base })); status.textContent = 'Draft saved in this browser.'; discard.hidden = false; }
      catch { status.textContent = 'This browser won’t save drafts.'; }
    }, 250);
  };
  cm.on('change', () => { fold(); save(); }); title.oninput = save;
  const forget = () => { clearTimeout(timer); try { localStorage.removeItem(draftKey); } catch { /* fine */ } };
  let armed = false;
  discard.onclick = () => { if (!armed) { armed = true; discard.textContent = 'Discard it for good?'; return; } forget(); window.dispatchEvent(new HashChangeEvent('hashchange')); };
  fold();
  refresh();

  function insertDiagram() {
    const i = cm.indexFromPos(cm.getCursor()), at = { from: i, to: i };
    openQuiver({ place: at, pair: true, insert: (q, meta, f) => putDiagram(at, q, meta, f) });
  }
  // Redrawing a diagram that already has an image beside it redraws the image too.
  function putDiagram({ from, to, by }, q, meta, f = by) {
    const fct = functorsFor(meta.category).find((x) => x.slug === f), img = fct && imageOf(q, meta, fct);
    const code = img ? pairCode(q, meta, img.q, img.meta, f) : embedCode(q, meta);
    cm.setCursor(cm.posFromIndex(from));
    if (from === to) block(`${code}\n`)();
    else cm.replaceRange(code, cm.posFromIndex(from), cm.posFromIndex(to));
    cm.focus();
  }
  resumeQuiver(putDiagram);

  function compose() {
    const meta = { ...data, title: title.value.trim() };
    return `---\n${Object.entries(meta).filter(([, v]) => v).map(([k, v]) => `${k}: ${v.replace(/\n/g, ' ')}`).join('\n')}\n---\n\n${cm.getValue().trim()}\n`;
  }
  function send() {
    if (!title.value.trim()) { title.classList.add('is-invalid'); title.focus(); return; }
    title.classList.remove('is-invalid');
    const slug = slugify(title.value);
    const file = path ?? `content/${section}/${section === 'journal' ? `${today}-` : ''}${slug}.md`;
    propose({
      title: isNew ? `Propose “${title.value.trim()}”` : `Propose changes to “${data.title}”`,
      body: [h('p', {}, isNew ? 'It will be saved as ' : 'It changes ', h('code', { textContent: file }), '.'), noteField()],
      build: () => {
        const page = compose().replace(/\n$/, '');
        if (!slug) return 'The title needs at least one letter or digit.';
        if (!isNew && `${page}\n` === source) return 'Nothing has changed yet.';
        return { meta: isNew ? { action: 'new-page', path: file } : { action: 'edit-page', path, base }, blocks: { page }, note: noteValue() };
      },
      onSent: () => { status.textContent = 'Sent to GitHub. The draft stays here until you discard it.'; },
    });
  }
}
