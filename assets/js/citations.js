// Showing citations, and adding one from anywhere.
import { h, propose, noteField, noteValue } from './propose.js';
import { getJson } from './quiver.js';
import { validateCitation } from './cite.js';

let bib = null;
export const loadBib = async () => (bib ??= (await getJson('bib_db.json').catch(() => null)) ?? {});
const link = (url, text) => (url ? h('a', { href: url, target: '_blank', rel: 'noopener', textContent: text }) : text);

/** One citation as text: Author, Title, detail, place. */
export function citation(c) {
  const b = c.source ? bib?.[c.source] ?? { title: c.source } : null, el = h('span', { className: 'cite' });
  if (b) el.append(b.author && !b.title.toLowerCase().includes(b.author.toLowerCase().replace(/^the | authors?$/g, '')) ? `${b.author.replace(/ Authors?$/i, '')}, ` : '', h('cite', {}, link(b.url, b.title)), b.detail ? `, ${b.detail}` : ''); else el.append(c.text);
  if (c.where) el.append(', ', link(c.url, c.where)); else if (c.url) el.append(' ', link(c.url, '(link)'));
  return el;
}
/** The section under a rule or proof. path is where the citation is stored. */
export function citationSection(list, path, name, level = 'h2') {
  return h('section', { className: 'citations' }, h('div', { className: 'proof-head' }, h(level, { textContent: 'References' }), h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: 'Add a citation', onclick: () => addCitation(path, name) })),
    list?.length ? h('ol', {}, ...list.map((c) => h('li', {}, citation(c)))) : h('p', { className: 'quiet', textContent: 'Do you know where this can be found? Add a citation.' }));
}

/** The fields for one citation. read() gives it, or throws saying what is missing. */
export function citationFields() {
  const field = (id, label, input, hint) => { input.id = id; return h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: id, textContent: label }), input, hint ? h('div', { className: 'form-text', textContent: hint }) : null); };
  const box = (props = {}) => h('input', { className: 'form-control', autocomplete: 'off', ...props });
  const works = Object.entries(bib ?? {}), pick = h('select', { className: 'form-select' }, ...works.map(([k, b]) => h('option', { value: k, textContent: `${b.author}, ${b.title}` })), h('option', { value: '', textContent: 'Another book, paper or page…' }));
  const text = box({ maxLength: 300, placeholder: 'Author, Title, year' }), where = box({ maxLength: 160, placeholder: 'Lemma 1.3.2, or page 12' }), url = box({ type: 'url', maxLength: 500, placeholder: 'https://…' });
  const other = field('cite-text', 'Which work?', text), shown = h('p', { className: 'cite-preview' });
  const raw = () => ({ ...(pick.value ? { source: pick.value } : { text: text.value }), where: where.value, url: url.value });
  const show = () => { other.hidden = !!pick.value; try { shown.replaceChildren(citation(validateCitation(raw()))); } catch { shown.replaceChildren('…'); } };
  const el = h('div', { className: 'cite-fields' }, field('cite-source', 'Work', pick), other, field('cite-where', 'Where in it?', where, 'A theorem number, section or page.'), field('cite-url', 'Link (optional)', url), h('p', { className: 'form-label', textContent: 'It will read' }), shown);
  el.oninput = show; el.onchange = show; show();
  return { el, read: () => validateCitation(raw()) };
}
export async function addCitation(path, name) {
  await loadBib();
  const f = citationFields();
  propose({ title: `Add a citation to “${name}”`, body: [f.el, noteField()],
    build: () => { let c; try { c = f.read(); } catch (e) { return e.message; } return { meta: { action: 'add-citation', path, name }, blocks: { citation: JSON.stringify(c) }, note: noteValue() }; } });
}

/** A list to edit inside a form: get() returns the citations. */
export function citationList(start = [], onChange = () => {}) {
  let list = [...start];
  const items = h('ol', {}), el = h('div', { className: 'citations' });
  const draw = () => items.replaceChildren(...list.map((c, i) => h('li', {}, citation(c), ' ', h('button', { type: 'button', className: 'btn btn-link link-danger btn-sm', textContent: 'Remove', ariaLabel: `Remove citation ${i + 1}`, onclick: () => { list.splice(i, 1); draw(); onChange(); } }))));
  el.append(items, h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: 'Add a citation', onclick: () => pickCitation((c) => { list.push(c); draw(); onChange(); }) }));
  loadBib().then(draw);
  return { el, get: () => list };
}
/** Asks for a citation in a small dialog. */
export async function pickCitation(done) {
  await loadBib();
  const f = citationFields(), wrong = h('p', { className: 'text-danger-emphasis', role: 'alert' });
  document.getElementById('info-title').textContent = 'Add a citation';
  const m = bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal'));
  document.getElementById('info-body').replaceChildren(f.el, wrong, h('button', { type: 'button', className: 'btn btn-success', textContent: 'Add it', onclick: () => { try { const c = f.read(); m.hide(); done(c); } catch (e) { wrong.textContent = e.message; } } }));
  m.show();
}
/** A citation as Markdown, for the text of a page. */
export function citationMarkdown(c) {
  const b = c.source ? bib?.[c.source] : null, name = b ? `${b.author}, *${b.title}*` : c.text, url = c.url || b?.url;
  return `(${url ? `[${name}${c.where ? `, ${c.where}` : ''}](${url})` : `${name}${c.where ? `, ${c.where}` : ''}`})`;
}
