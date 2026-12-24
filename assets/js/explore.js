// Categories and functors: the two lists, the graph, a page for each, and the forms that add them.
import { siteFetch } from './source.js';
import { credit } from './credits.js';
import { split } from './split.js';
import { h, propose, noteField, noteValue } from './propose.js';
import { typesOf, parseWhere, validateWhere, whereText } from './types.js';
import { badges, categories, category, categoryBadge, functor, functors, tex, typesLine } from './badges.js';
import { GRAPH_CATEGORY, SIZES, STRUCTURES, canBeAbelian, inGraph, kindOf, PRODUCTS, PRODUCT_KINDS, productCategory, phrase, plainName, validateCategory } from './categories.js';
import { applies, applyTo, display, target, validateFunctor } from './functors.js';
import { functorGraph } from './graph.js';
import { adjunctionForm, adjunctionsOf, highlighter, listAdjunctions } from './adjoint.js';
import { choose, choosing, getJson, openQuiver } from './quiver.js';
import { draw, fitted } from './draw.js';
import { pairView } from './actions.js';
import { commentButton } from './comments.js';
import { remarkSlot } from './remarks.js';
import { ownRemark } from './own.js';
import { blobSha } from './blob.js';
import { renderInto } from './render.js';

const button = (text, cls, onclick) => h('button', { type: 'button', className: `btn ${cls}`, textContent: text, onclick });
const prose = (md) => { const d = h('div', { className: 'prose' }); renderInto(d, md); return d; };
const link = (href, ...kids) => h('a', { href }, ...kids);
export const catLink = (slug) => link(`#/categories/${slug}`, tex(category(slug).name));
export const arrow = (f) => h('span', { className: 'fct-type' }, link(`#/categories/${f.domain}`, tex(`${category(f.domain).name}${f.variance === 'contravariant' ? '^{\\mathrm{op}}' : ''}`)), tex('\\to'), catLink(f.codomain));

/** #/categories, #/functors and #/graph are tabs of one page, with #/adjunctions. */
export function browseView(main, tab, around = '') {
  const tabs = h('nav', { className: 'nav nav-tabs', ariaLabel: 'Categories and functors' }, ...[['categories', 'Categories'], ['functors', 'Functors'], ['adjunctions', 'Adjunctions'], ['graph', 'Graph']].map(([t, name]) => h('a', { className: `nav-link${t === tab ? ' active' : ''}`, href: `#/${t}`, textContent: name, ...(t === tab && { ariaCurrent: 'page' }) })));
  const p = choosing(), body = h('div', { className: 'tab-body' });
  main.replaceChildren(h('header', { className: 'page-head is-tabbed' }, h('div', {}, h('h1', { textContent: 'Categories' }), h('p', { textContent: 'Where diagrams live, and the functors that carry them from one place to another.' })),
    h('div', { className: 'page-acts' }, button('Add a category', ['functors', 'adjunctions'].includes(tab) ? 'btn-outline-primary' : 'btn-secondary', addCategory), button('Add a functor', tab === 'functors' ? 'btn-secondary' : 'btn-outline-primary', addFunctor), tab === 'adjunctions' ? button('Add an adjunction', 'btn-secondary', () => adjunctionForm()) : null)), tabs,
  p ? h('div', { className: 'choosing', role: 'status' }, p.q ? h('div', { className: 'match-pic' }, fitted(p.q, p.meta.commutes)) : null, h('div', {}, h('p', { textContent: 'Choosing a category for your diagram. It is currently' }), categoryBadge(p.meta.category, { link: false })),
    button('Back to the diagram', 'btn-outline-primary', () => choose(null))) : '', body);
  ({ categories: listCategories, functors: listFunctors, adjunctions: listAdjunctions, graph: showGraph })[tab](body, around);
}
export function filtered(body, label, all, text, make) {
  const list = h('div', { className: 'cats' });
  const fill = (q = '') => {
    const hits = all.filter((x) => text(x).toLowerCase().includes(q.trim().toLowerCase()));
    const part = (title, xs, none) => h('section', {}, h('h2', { textContent: title }), xs.length ? h('div', { className: 'cat-grid' }, ...xs.map(make)) : h('p', { textContent: none }));
    list.replaceChildren(part('Added here', hits.filter((x) => !x.builtin), q ? 'None match.' : 'None yet. Add the first one.'), part('Built in', hits.filter((x) => x.builtin), 'None match.'));
  };
  fill();
  body.append(h('input', { type: 'search', className: 'form-control cat-filter', placeholder: label, ariaLabel: label, oninput: (e) => fill(e.target.value) }), list);
}
const listCategories = (body) => filtered(body, 'Filter categories', categories(), (c) => `${c.name} ${c.slug} ${kindOf(c)} ${c.description}`, (c) => h('article', { className: 'cat' },
  h('h3', {}, catLink(c.slug)), h('p', { className: 'quiet', textContent: kindOf(c) }), prose(c.description),
  choosing() ? button('Use this category', 'btn-primary', () => choose(c.slug)) : null));
const listFunctors = (body) => filtered(body, 'Filter functors', functors(), (f) => `${f.name} ${f.slug} ${f.notation} ${category(f.domain).name} ${category(f.codomain).name} ${f.variance} ${f.description}`, (f) => h('article', { className: 'cat is-functor' },
  h('h3', {}, link(`#/functors/${f.slug}`, tex(display(f)))), h('p', { className: 'quiet', textContent: f.name }), arrow(f)));

/* ---- graph ---- */
function showGraph(body, around) {
  const select = h('select', { id: 'graph-show', className: 'form-select', ariaLabel: 'What to show' }, h('option', { value: '', textContent: 'All' }), h('option', { value: '*abelian', textContent: 'Abelian categories' }), h('option', { value: '*added', textContent: 'Added here' }),
    h('optgroup', { label: 'Around one category' }, ...categories().filter(inGraph).map((c) => h('option', { value: c.slug, textContent: `${plainName(c.name)} (${c.structure})` }))));
  const wanted = around.startsWith('@') ? around.slice(1) : '';
  select.value = wanted ? '' : around;
  if (select.selectedIndex < 0) select.value = '';
  const tick = (id, text) => { const box = h('input', { type: 'checkbox', className: 'form-check-input', id, checked: true }); box.onchange = show; return { box, el: h('div', { className: 'form-check' }, box, h('label', { className: 'form-check-label', htmlFor: id, textContent: text })) }; };
  const co = tick('graph-co', 'Covariant'), contra = tick('graph-contra', 'Contravariant (dashed)');
  const stage = h('div', { className: 'graph-stage', tabIndex: 0, role: 'group', ariaLabel: 'Graph of categories and functors' }), info = h('p', { className: 'graph-info', role: 'status' });
  let zoom = 1, shown;
  const fit = () => Math.min((stage.clientWidth - 24) / parseFloat(stage.firstChild.style.width), (stage.clientHeight - 24) / parseFloat(stage.firstChild.style.height));
  const scale = (z) => { zoom = Math.min(2, Math.max(0.2, z)); if (stage.firstChild) stage.firstChild.style.zoom = zoom; };
  function show() {
    const v = select.value, ok = (f) => (f.variance === 'covariant' ? co : contra).box.checked;
    let fs = functors().filter(ok), cs = categories().filter(inGraph);
    if (v === '*abelian') { cs = cs.filter((c) => c.structure === 'abelian category'); } else if (v) {
      fs = v === '*added' ? fs.filter((f) => !f.builtin || !category(f.domain).builtin || !category(f.codomain).builtin) : fs.filter((f) => f.domain === v || f.codomain === v);
      const near = new Set([...fs.flatMap((f) => [f.domain, f.codomain]), ...(v === '*added' ? cs.filter((c) => !c.builtin).map((c) => c.slug) : [v])]);
      cs = cs.filter((c) => near.has(c.slug));
    }
    if (!cs.length) { stage.replaceChildren(h('p', { className: 'graph-none', textContent: 'Nothing has been added here yet.' })); shown = null; return; }
    shown = { cs, ...functorGraph(cs, fs) };
    const pic = draw(shown.q, { cell: 215, interactive: true });
    stage.replaceChildren(pic);
    // Large graphs open at a size that can be read, in the middle. Drag to see the rest.
    scale(Math.min(1, Math.max(0.75, fit())));
    stage.scrollTo((stage.scrollWidth - stage.clientWidth) / 2, (stage.scrollHeight - stage.clientHeight) / 2);
    light.refresh();
    info.textContent = `${cs.length} ${cs.length === 1 ? 'category' : 'categories'}, ${shown.functors.length} ${shown.functors.length === 1 ? 'functor' : 'functors'}. Drag to move around. Double-click one to open its page.`;
    pic.querySelectorAll('.cd-v').forEach((s) => { s.tabIndex = 0; s.setAttribute('role', 'link'); s.setAttribute('aria-label', `Category ${plainName(cs[s.dataset.v].name)}`); });
  }
  /** Shows everything, if some of it was filtered out. */
  const all = () => { if (select.value || !co.box.checked) { select.value = ''; co.box.checked = true; show(); } };
  const light = highlighter({ stage, graph: () => shown, all, zoom: () => zoom });
  let held = null, dragged = false;
  stage.onpointerdown = (e) => { if (e.pointerType === 'mouse' && e.button === 0) { held = [e.clientX, e.clientY, stage.scrollLeft, stage.scrollTop]; dragged = false; } };
  stage.onpointermove = (e) => { if (!held) return; const [x, y, l, t] = held; if (Math.hypot(e.clientX - x, e.clientY - y) > 4) dragged = true; if (dragged) { stage.classList.add('is-held'); stage.scrollTo(l - e.clientX + x, t - e.clientY + y); } };
  stage.onpointerup = stage.onpointerleave = () => { held = null; stage.classList.remove('is-held'); };
  // One click names the thing and links to it; two clicks go there.
  const hit = (e) => { const t = e.target.closest('[data-v],[data-e]'); if (!t || !shown) return null; return t.dataset.v !== undefined ? { v: +t.dataset.v, href: `#/categories/${shown.cs[t.dataset.v].slug}` } : { e: +t.dataset.e, href: `#/functors/${shown.functors[t.dataset.e].slug}` }; };
  stage.onclick = (e) => {
    if (dragged) { dragged = false; return; }
    const t = hit(e);
    stage.querySelectorAll('.is-on').forEach((x) => x.classList.remove('is-on'));
    if (!t) return;
    stage.querySelectorAll(t.v !== undefined ? `[data-v="${t.v}"]` : `[data-e="${t.e}"]`).forEach((x) => x.classList.add('is-on'));
    if (t.v !== undefined) { const c = shown.cs[t.v]; info.replaceChildren(tex(c.name), ` ${kindOf(c)}. `, link(t.href, 'Open its page')); } else { const f = shown.functors[t.e]; info.replaceChildren(tex(display(f)), ` ${f.name}: `, arrow(f), ' ', link(t.href, 'Open its page'), ...adjunctionsOf(f.slug).flatMap((a) => [' ', h('button', { type: 'button', className: 'btn btn-link btn-sm p-0', textContent: `Show the adjunction “${a.name}”`, onclick: () => light.show(a.slug) })])); }
  };
  stage.ondblclick = (e) => { const t = hit(e); if (t) location.hash = t.href; };
  stage.onkeydown = (e) => { const t = e.key === 'Enter' && hit(e); if (t) location.hash = t.href; };
  select.onchange = show;
  body.append(h('div', { className: 'graph-bar' }, h('label', { htmlFor: 'graph-show', textContent: 'Show' }), select, co.el, contra.el, light.button,
    h('div', { className: 'btn-group ms-lg-auto' }, h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: '−', ariaLabel: 'Zoom out', onclick: () => scale(zoom / 1.2) }), h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: 'Fit', title: 'Show the whole graph', onclick: () => shown && scale(fit()) }), h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: '+', ariaLabel: 'Zoom in', onclick: () => scale(zoom * 1.2) })),
    button('Edit as a diagram', 'btn-primary', () => shown && openQuiver({ diagram: shown.q, meta: { commutes: false, category: GRAPH_CATEGORY } }))), h('div', { className: 'graph-where' }, badges({ commutes: false, category: GRAPH_CATEGORY }), h('p', { className: 'quiet' }, 'The graph is itself a diagram, in ', catLink(GRAPH_CATEGORY), '. That category is an object of the next one up, not of itself, so it is not a point here.')), h('div', { className: 'graph-wrap' }, stage, light.card), info);
  show();
  if (wanted) light.show(wanted);
}

/* ---- pages ---- */
const functorList = (fs, side, c = null) => h('ul', { className: 'fct-list' }, ...fs.map((f) => h('li', {}, link(`#/functors/${f.slug}`, tex(display(f))), h('span', { textContent: f.name }), h('span', { className: 'fct-type' }, side === 'codomain' ? 'to ' : 'from ', catLink(c ? target(f, c) : f[side])))));
export function categoryPage(main, slug) {
  const c = categories().find((x) => x.slug === slug);
  if (!c) throw new Error('404');
  const out = functors().filter((f) => f.domain === slug), into = functors().filter((f) => f.codomain === slug), generic = functors().filter((f) => f.domain !== slug && applies(f, c));
  const part = (title, list) => (list ? h('section', { className: 'fct-part' }, h('h2', {}, ...title), list) : null);
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, link('#/categories', 'Categories')), h('h1', { className: 'math-title' }, tex(c.name)), h('p', { textContent: kindOf(c) }), credit(`cat_db/${slug}.json`)),
    h('div', { className: 'page-acts' }, commentButton({ path: `cat_db/${slug}.json`, name: plainName(c.name) }), button('Edit', 'btn-outline-primary', () => edit(`cat_db/${slug}.json`, categoryForm)), inGraph(c) ? h('a', { className: 'btn btn-outline-primary', href: `#/graph/${slug}`, textContent: 'Show in the graph' }) : h('a', { className: 'btn btn-outline-primary', href: '#/graph', textContent: 'See the graph' }))),
  h('div', { className: 'lead-text' }, typesLine(typesOf([c.name], c.where)), c.product ? h('p', { className: 'types' }, c.product.of.length > 1 ? 'Factors: ' : 'Every factor: ', ...c.product.of.flatMap((s, i) => [i ? ' and ' : '', catLink(s)])) : null, c.concrete ? h('p', { className: 'types' }, link('#/read/remarks/concrete-categories', 'Concrete category'), c.concrete.length ? ': its elements come from ' : ': its objects are sets.', ...c.concrete.flatMap((s, i) => [i ? ', then ' : '', link(`#/functors/${s}`, functor(s)?.name ?? s)])) : null, ownRemark(`cat_db/${slug}.json`, c.description), remarkSlot(`cat_db/${slug}.json`, { name: plainName(c.name) })),
  ...[part(['Functors from ', tex(c.name)], out.length ? functorList(out, 'codomain') : null), part(['Functors to ', tex(c.name)], into.length ? functorList(into, 'domain') : null),
    part([`Also available, since this is ${/^[aeiou]/.test(c.structure) ? 'an' : 'a'} ${c.structure}`], generic.length ? functorList(generic, 'codomain', c) : null)].filter(Boolean));
  document.title = `${plainName(c.name)} · HomeyMath`;
}
export async function functorPage(main, slug) {
  const f = functor(slug);
  if (!f) throw new Error('404');
  const op = f.variance === 'contravariant', on = (x) => applyTo(f.notation, x);
  const says = [];
  const p = f.preserves ?? [];
  if (op) { if (p.includes('epis')) says.push('epimorphisms to monomorphisms'); if (p.includes('monos')) says.push('monomorphisms to epimorphisms'); if (p.includes('pushouts')) says.push('pushouts to pullbacks'); if (p.includes('pullbacks')) says.push('pullbacks to pushouts'); } else for (const [k, w] of [['monos', 'monomorphisms'], ['epis', 'epimorphisms'], ['pullbacks', 'pullbacks'], ['pushouts', 'pushouts']]) if (p.includes(k)) says.push(w);
  const joined = says.length > 1 ? `${says.slice(0, -1).join(', ')} and ${says.at(-1)}` : says[0];
  const demo = h('section', { className: 'fct-part' }, h('h2', { textContent: 'What it does to a square' }));
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, link('#/functors', 'Functors')), h('h1', { textContent: f.name }), credit(`fct_db/${slug}.json`)),
    h('div', { className: 'page-acts' }, commentButton({ path: `fct_db/${slug}.json`, name: f.name }), button('Edit', 'btn-outline-primary', () => edit(`fct_db/${slug}.json`, functorForm)), h('a', { className: 'btn btn-outline-primary', href: `#/graph/${f.domain}`, textContent: 'Show in the graph' }))),
  h('div', { className: 'fct-headline' }, tex(`${display(f)} \\colon`), arrow(f)),
  h('div', { className: 'lead-text' }, typesLine(typesOf([f.notation], f.where)), ...adjunctionsOf(slug).map((a) => { const left = a.left === slug, other = functor(left ? a.right : a.left); return h('p', { className: 'types' }, `${left ? 'Left' : 'Right'} adjoint to `, link(`#/functors/${other.slug}`, tex(display(other))), ` (${other.name}). `, link(`#/adjunctions/${a.slug}`, `See the adjunction: ${a.name}`)); }), ownRemark(`fct_db/${slug}.json`, f.description), remarkSlot(`fct_db/${slug}.json`, { name: f.name })),
  f.forgetful ? h('p', { className: 'types' }, 'A forgetful functor: it keeps the elements and the maps, and drops some structure.') : '', h('dl', { className: 'fct-rule' }, h('dt', { textContent: 'Goes from' }), h('dd', {}, catLink(f.domain), ` ${kindOf(category(f.domain)).toLowerCase()}`), h('dt', { textContent: 'Goes to' }), h('dd', {}, catLink(f.codomain), ` ${kindOf(category(f.codomain)).toLowerCase()}`),
    h('dt', { textContent: 'On objects' }), h('dd', {}, tex(`X \\mapsto ${on('X')}`)), h('dt', { textContent: 'On arrows' }), h('dd', {}, tex(`(f \\colon X \\to Y) \\mapsto \\bigl(${on('f')} \\colon ${op ? `${on('Y')} \\to ${on('X')}` : `${on('X')} \\to ${on('Y')}`}\\bigr)`)),
    h('dt', { textContent: 'Variance' }), h('dd', { textContent: op ? 'Contravariant: it turns arrows round.' : 'Covariant: arrows keep their direction.' }),
    ...(joined ? [h('dt', { textContent: op ? 'Sends' : 'Preserves' }), h('dd', { textContent: `${joined[0].toUpperCase()}${joined.slice(1)}` })] : [])), demo);
  document.title = `${f.name} · HomeyMath`;
  const q = [0, 4, [0, 0, 'W'], [1, 0, 'X'], [0, 1, 'Y'], [1, 1, 'Z'], [0, 1, 'f'], [0, 2, 'u', 2], [1, 3, 'v'], [2, 3, 'g', 2]];
  demo.append(pairView(q, { commutes: true, category: f.domain }, f));
}

/* ---- forms ---- */
export const field = (id, label, input, hint) => h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: id, textContent: label }), input, hint ? h('div', { className: 'form-text', textContent: hint }) : null);
export const select = (id, options) => h('select', { id, className: 'form-select' }, ...options.map(([v, t]) => h('option', { value: v, textContent: t })));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const bare = (s) => s.trim().replace(/^\$+|\$+$/g, '');

/** One line that declares variables, with what it comes to below it. labels() are the names it is about. */
export function whereField(changed, labels, id = 'where', known = () => new Set()) {
  const input = h('input', { id, className: 'form-control font-monospace', maxLength: 600, autocomplete: 'off', placeholder: 'n : \\mathbb{N}; k : a field', oninput: () => changed() }), out = h('div', { className: 'types-now' });
  const show = () => { let list; try { list = typesOf(labels(), validateWhere(parseWhere(input.value)), known()); } catch (e) { out.textContent = e.message; return; } out.replaceChildren(typesLine(list) ?? ''); };
  return { input, show, get value() { return input.value; }, el: h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: id, textContent: 'Variables and their types (optional)' }), input, h('div', { className: 'form-text', textContent: 'Separate them with semicolons. A variable without a type is an integer.' }), out) };
}

/** The badge as it will be once saved, even before the form is complete. */
const shape = (c) => validateCategory({ ...c, name: 'C', description: 'x' });

export const addCategory = () => categoryForm();
export const addFunctor = () => functorForm();
/** The same form, filled in from the file as it is now. */
export async function edit(path, form) {
  const r = await siteFetch(path, { cache: 'no-cache' });
  if (!r.ok) return;
  const text = (await r.text()).replace(/\r\n?/g, '\n');
  form({ path, base: await blobSha(text), now: JSON.parse(text) });
}

function categoryForm(old = null) {
  const name = h('input', { id: 'cat-name', className: 'form-control font-monospace', maxLength: 80, autocomplete: 'off', placeholder: '\\mathcal{A}' });
  const structure = select('cat-structure', STRUCTURES.map((s) => [s, cap(s)])), size = select('cat-size', Object.entries(SIZES));
  const about = h('textarea', { id: 'cat-about', className: 'form-control', rows: 5, maxLength: 2000 }), shown = h('div', { className: 'cat-preview' });
  const abelian = h('input', { type: 'checkbox', className: 'form-check-input', id: 'cat-abelian', role: 'switch' });
  const value = () => ({ name: name.value, size: size.value, structure: structure.value, ...(abelian.checked && { abelian: true }), ...(has.value && { products: has.value }), ...(product && { product }), ...(where.value.trim() && { where: parseWhere(where.value) }), description: about.value });
  const has = select('cat-products', Object.entries(PRODUCTS)), where = whereField(() => show(), () => [bare(name.value)]);
  let product = old?.now.product ?? null;
  const show = () => { let b; try { b = shape({ ...value(), where: undefined }); } catch { b = { structure: structure.value }; } shown.replaceChildren(h('span', { className: 'cd-badge is-category' }, `${phrase(b)} `, tex(bare(name.value) || '\\ldots'))); where.show(); };
  // A product of categories fills in the rest of the form, which can still be changed.
  const plain = [...categories()].sort((x, y) => plainName(x.name).localeCompare(plainName(y.name))), listed = (id, first) => { const s = select(id, plain.map((c) => [c.slug, `${plainName(c.name)} (${kindOf(c).toLowerCase()})`])); s.value = first; return s; };
  const kind = select('cat-start', [['', 'A category of its own'], ...Object.entries(PRODUCT_KINDS)]), one = listed('cat-one', 'any'), two = listed('cat-two', 'd'), each = listed('cat-each', 'c-i');
  const pair = h('div', { className: 'row' }, h('div', { className: 'col-sm-6' }, field('cat-one', 'First factor', one)), h('div', { className: 'col-sm-6' }, field('cat-two', 'Second factor', two))), every = field('cat-each', 'Every factor', each, 'The factors C_i may all differ. Choose another category for a power, such as Set^n.');
  const fill = () => {
    pair.hidden = kind.value !== 'binary'; every.hidden = !['finite', 'family'].includes(kind.value);
    if (!kind.value) { product = null; return show(); }
    const p = productCategory(kind.value, (kind.value === 'binary' ? [one, two] : [each]).map((s) => category(s.value)));
    product = p.product; name.value = p.name; size.value = p.size; structure.value = p.structure; has.value = p.products ?? ''; where.input.value = whereText(p.where); about.value = p.description; about.dispatchEvent(new Event('input')); byHand = false;
    structure.onchange(); return null;
  };
  kind.onchange = one.onchange = two.onchange = each.onchange = fill; pair.hidden = every.hidden = true;
  name.oninput = size.onchange = abelian.onchange = show;
  let byHand = false;
  if (old) { const c = old.now; name.value = c.name; structure.value = c.structure; size.value = c.size ?? ''; about.value = c.description; has.value = c.products ?? ''; where.input.value = whereText(c.where); byHand = c.abelian === true; abelian.checked = byHand; }
  abelian.oninput = () => { byHand = abelian.checked; };
  structure.onchange = () => { // some types settle the question
    const is = structure.value === 'abelian category', can = canBeAbelian(structure.value);
    abelian.disabled = is || !can; abelian.checked = is || (can && byHand); show();
  };
  if (old) structure.onchange(); else show();
  propose({
    title: old ? `Edit the category “${plainName(old.now.name)}”` : 'Add a category',
    body: [...(old ? [] : [field('cat-start', 'What is it?', kind), pair, every]), field('cat-name', 'Name, in LaTeX', name, 'For example \\textbf{Set} or \\mathcal{A}. No dollar signs needed.'),
      h('div', { className: 'row' }, h('div', { className: 'col-sm-7' }, field('cat-structure', 'Type', structure)), h('div', { className: 'col-sm-5' }, field('cat-size', 'Size', size))),
      h('div', { className: 'mb-3' }, h('div', { className: 'form-check form-switch' }, abelian, h('label', { className: 'form-check-label', htmlFor: 'cat-abelian', textContent: 'Is abelian' })), h('div', { className: 'form-text', textContent: 'Rules about kernels and cokernels can only be used in abelian categories.' })),
      field('cat-products', 'Products it has', has, 'Rules about products can only be used where there are products. Additive and abelian categories, cartesian closed ones and toposes have the finite ones anyway.'), where.el,
      field('cat-about', 'Remark: what it is', split(about, renderInto), 'What are its objects and arrows? Markdown and $…$ work.'), h('div', { className: 'mb-3' }, h('p', { className: 'form-label', textContent: 'Its badge' }), shown), noteField()],
    build: () => {
      let c;
      try { c = validateCategory(value()); } catch (e) { return e.message; }
      if (old && JSON.stringify(c) === JSON.stringify(validateCategory(old.now))) return 'Nothing has changed yet.';
      return { meta: old ? { action: 'edit-category', path: old.path, name: c.name, base: old.base } : { action: 'add-category', name: c.name }, blocks: { category: JSON.stringify(c, null, 1) }, note: noteValue() };
    },
  });
}
function functorForm(old = null) {
  const name = h('input', { id: 'fct-name', className: 'form-control', maxLength: 80, autocomplete: 'off' });
  const notation = h('input', { id: 'fct-notation', className: 'form-control font-monospace', maxLength: 160, autocomplete: 'off', placeholder: '\\text{Hom}_{C}(A, .)' });
  const cats = categories().map((c) => [c.slug, `${plainName(c.name)} (${kindOf(c).toLowerCase()})`]);
  const domain = select('fct-domain', cats), codomain = select('fct-codomain', cats), variance = select('fct-variance', [['covariant', 'Covariant'], ['contravariant', 'Contravariant']]);
  codomain.value = 'set';
  const about = h('textarea', { id: 'fct-about', className: 'form-control', rows: 4, maxLength: 2000 }), shown = h('div', { className: 'cat-preview' });
  const keeps = ['monos', 'epis', 'pullbacks', 'pushouts'].map((k) => ({ k, box: h('input', { type: 'checkbox', className: 'form-check-input', id: `keeps-${k}` }), label: h('label', { className: 'form-check-label', htmlFor: `keeps-${k}` }) }));
  const value = () => ({ name: name.value, notation: notation.value, domain: domain.value, codomain: codomain.value, variance: variance.value, preserves: keeps.filter((x) => x.box.checked).map((x) => x.k), ...(old?.now.onto !== undefined && { onto: old.now.onto }), ...(old?.now.additive && { additive: true }), ...(forgets.checked && { forgetful: true }), ...(where.value.trim() && { where: parseWhere(where.value) }), description: about.value });
  const where = whereField(() => {}, () => [bare(notation.value)]), forgets = h('input', { type: 'checkbox', className: 'form-check-input', id: 'fct-forgets', role: 'switch', checked: old?.now.forgetful === true });
  const show = () => {
    const n = bare(notation.value) || 'F', op = variance.value === 'contravariant';
    const words = op ? { monos: 'monos to epis', epis: 'epis to monos', pullbacks: 'pullbacks to pushouts', pushouts: 'pushouts to pullbacks' } : { monos: 'monos', epis: 'epis', pullbacks: 'pullbacks', pushouts: 'pushouts' };
    keeps.forEach((x) => { x.label.textContent = cap(words[x.k]); });
    document.querySelector('#fct-keeps legend')?.replaceChildren(op ? 'It sends' : 'It preserves');
    const side = (c) => category(c).name;
    shown.replaceChildren(tex(`${side(domain.value)}${op ? '^{\\mathrm{op}}' : ''} \\to ${side(codomain.value)}, \\qquad X \\mapsto ${applyTo(n, 'X')}, \\qquad f \\mapsto ${applyTo(n, 'f')}`)); where.show();
  };
  notation.oninput = domain.onchange = codomain.onchange = variance.onchange = show;
  if (old) { const f = old.now; name.value = f.name; notation.value = f.notation; domain.value = f.domain; codomain.value = f.codomain; variance.value = f.variance; about.value = f.description ?? ''; where.input.value = whereText(f.where); keeps.forEach((x) => { x.box.checked = !!f.preserves?.includes(x.k); }); }
  propose({
    title: old ? `Edit the functor “${old.now.name}”` : 'Add a functor',
    body: [field('fct-name', 'Name', name, 'In words, such as “Hom out of an object”.'), field('fct-notation', 'Notation, in LaTeX', notation, 'Put a full stop where the object or arrow goes.'),
      h('div', { className: 'row' }, h('div', { className: 'col-sm-4' }, field('fct-domain', 'Domain', domain)), h('div', { className: 'col-sm-4' }, field('fct-codomain', 'Codomain', codomain)), h('div', { className: 'col-sm-4' }, field('fct-variance', 'Variance', variance))),
      h('div', { className: 'mb-3' }, h('p', { className: 'form-label', textContent: 'What it does' }), shown), where.el,
      h('div', { className: 'mb-3' }, h('div', { className: 'form-check form-switch' }, forgets, h('label', { className: 'form-check-label', htmlFor: 'fct-forgets', textContent: 'Is forgetful' })), h('div', { className: 'form-text', textContent: 'It keeps elements and maps as they are, and only drops structure. A category from which forgetful functors lead to Set is concrete: its objects have elements.' })), field('fct-about', 'Remark: what it does', split(about, renderInto), 'Markdown and $…$ work.'),
      h('fieldset', { id: 'fct-keeps', className: 'mb-3' }, h('legend', { className: 'form-label', textContent: 'It preserves' }), h('div', { className: 'keeps' }, ...keeps.map((x) => h('div', { className: 'form-check' }, x.box, x.label))), h('div', { className: 'form-text', textContent: 'Tick only what is always true. Images drop the marks for everything else.' })), noteField()],
    build: () => {
      let f;
      try { f = validateFunctor(value()); } catch (e) { return e.message; }
      if (old && JSON.stringify(f) === JSON.stringify(validateFunctor(old.now))) return 'Nothing has changed yet.';
      return { meta: old ? { action: 'edit-functor', path: old.path, name: f.name, base: old.base } : { action: 'add-functor', name: f.name }, blocks: { functor: JSON.stringify(f, null, 1) }, note: noteValue() };
    },
  });
  show();
}
