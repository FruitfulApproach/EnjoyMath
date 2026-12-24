// Writing or editing a page.
import { reroute } from './nav.js';
import { resumeQuiver } from './quiver.js';
import { markdownEditor } from './mdeditor.js';
import { frontMatter, slugify } from './format.js';
import { h, propose, noteField, noteValue } from './propose.js';
import { aboutText, parseAbout } from './about.js';
import { aboutLine } from './remarks.js';

const TEMPLATE = {
  reference: `::: definition Name of the thing\nA *thing* is a set $X$ with …\n:::\n\n::: theorem\nEvery thing $X$ satisfies\n$$\nX \\cong X.\n$$\n:::\n\n::: exercise\nProve it. Start by writing down what $\\cong$ means here.\n:::\n`,
  remarks: '',
};

export async function blobSha(text) { // the name git gives this exact file
  const body = new TextEncoder().encode(text), head = new TextEncoder().encode(`blob ${body.length}\0`);
  const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function editorView(main, { path = null, section = path?.startsWith('content/remarks/') ? 'remarks' : 'reference', source = null, about = '', own = null }) {
  const isNew = !path && !own, isRemark = section === 'remarks';
  let on = [];
  try { on = parseAbout(about); } catch { /* an address made by hand */ }
  const draftKey = `enjoymath.draft:${own?.path ?? path ?? `new-${section}${on.length ? `:${about}` : ''}`}`;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch { /* none */ }
  const { data, body } = own ? { data: { title: own.title }, body: own.text } : source ? frontMatter(source) : { data: isRemark ? { date: today, ...(on.length && { about: on.map(aboutText).join(', ') }) } : {}, body: TEMPLATE[section] };
  if (path) try { on = parseAbout(data.about); } catch { /* left as it is */ }
  const base = draft?.base ?? own?.base ?? (source && await blobSha(source));
  const start = draft ?? { title: data.title ?? '', body: body.replace(/^\n+/, '') };

  const title = h('input', { id: 'page-title', className: 'form-control form-control-lg', value: start.title, autocomplete: 'off', required: true });
  const status = h('span', { className: 'quiet', role: 'status', textContent: draft ? 'Your unsent draft, restored.' : '' });
  const discard = h('button', { type: 'button', className: 'btn btn-link', textContent: 'Discard draft', hidden: !draft });
  if (own) { title.value = own.title; title.readOnly = true; }
  let timer;
  const save = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { localStorage.setItem(draftKey, JSON.stringify({ title: title.value, body: text.get('body'), base })); status.textContent = 'Draft saved in this browser.'; discard.hidden = false; }
      catch { status.textContent = 'This browser won’t save drafts.'; }
    }, 250);
  };
  const text = markdownEditor({ docs: [{ key: 'body', text: start.body }], onChange: save });

  main.replaceChildren(h('div', { className: 'editor-page' },
    h('div', { className: 'editor-head' },
      h('div', { className: 'flex-grow-1' }, h('label', { className: 'form-label', htmlFor: 'page-title', textContent: isNew ? `Title of the new ${isRemark ? 'remark' : 'reference page'}` : 'Title' }), title),
      h('button', { type: 'button', className: 'btn btn-success btn-lg', textContent: 'Propose…', onclick: send })),
    own ? h('div', { className: 'editor-about' }, aboutLine([{ path: own.path, at: null }])) : null,
    on.length ? h('div', { className: 'editor-about' }, aboutLine(on, { picture: true, off: (a) => { on = on.filter((x) => x !== a); if (on.length) data.about = on.map(aboutText).join(', '); else delete data.about; save(); } }), h('p', { className: 'quiet', textContent: 'The remark is shown there, and in the list of remarks.' })) : null,
    isNew && !on.length ? h('p', { className: 'quiet' }, isRemark ? 'To attach a remark to a rule, a proof step or a statement, press “+ Remark” there. Writing a reference page instead? ' : 'Writing a short remark instead? ', h('a', { href: isRemark ? '#/new' : '#/new/remark', textContent: 'Switch' })) : null,
    text.el,
    h('div', { className: 'editor-foot' }, status, discard,
      isNew || own ? null : h('button', { type: 'button', className: 'btn btn-link link-danger ms-auto', textContent: `Propose deleting this ${isRemark ? 'remark' : 'page'}…`, onclick: () => propose({ title: `Delete “${data.title}”?`, body: [noteField('Why should it go? (optional)')], build: () => ({ meta: { action: 'delete-page', path }, note: noteValue() }) }) }))));

  text.mount();
  title.oninput = save;
  const forget = () => { clearTimeout(timer); try { localStorage.removeItem(draftKey); } catch { /* fine */ } };
  let armed = false;
  discard.onclick = () => { if (!armed) { armed = true; discard.textContent = 'Discard it for good?'; return; } forget(); reroute(); };
  resumeQuiver(text.putDiagram);

  function compose() {
    const meta = { ...data, title: title.value.trim() };
    return `---\n${Object.entries(meta).filter(([, v]) => v).map(([k, v]) => `${k}: ${v.replace(/\n/g, ' ')}`).join('\n')}\n---\n\n${text.get('body').trim()}\n`;
  }
  function send() {
    if (own) {
      return propose({
        title: `Propose changes to the remark on “${own.name}”`, body: [noteField()],
        build: () => { const made = own.build(text.get('body'), base); return typeof made === 'string' ? made : { ...made, note: noteValue() }; },
        onSent: () => { status.textContent = 'Sent to GitHub. The draft stays here until you discard it.'; },
      });
    }
    if (!title.value.trim()) { title.classList.add('is-invalid'); title.focus(); return; }
    title.classList.remove('is-invalid');
    const slug = slugify(title.value);
    const file = path ?? `content/${section}/${slug}.md`;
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
