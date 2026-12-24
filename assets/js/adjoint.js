// Adjunctions on the page: the list, a page for each, the form, and the light on the graph.
import { h, propose, noteField, noteValue } from './propose.js';
import { category, functor, functors, tex } from './badges.js';
import { plainName } from './categories.js';
import { display } from './functors.js';
import { mismatch, specialise, symbol, validateAdjunction } from './adjunctions.js';
import { arrow, edit, field, filtered, select } from './explore.js';
import { getJson } from './quiver.js';
import { roomy } from './draw.js';
import { chain } from './rules.js';
import { commentButton } from './comments.js';
import { credit } from './credits.js';
import { ownRemark } from './own.js';
import { remarkSlot } from './remarks.js';
import { citationSection, loadBib } from './citations.js';
import { split } from './split.js';
import { renderInto } from './render.js';

let list = [];
export const setAdjunctions = (all) => { list = all; };
export const adjunctionsOf = (slug) => list.filter((a) => a.left === slug || a.right === slug);
const sides = (a) => [functor(a.left), functor(a.right)];
const link = (href, ...kids) => h('a', { href }, ...kids);
const button = (text, cls, onclick) => h('button', { type: 'button', className: `btn ${cls}`, textContent: text, onclick });

/** C and D with the left adjoint above and the right adjoint below. */
const picture = (F, G) => [0, 2, [0, 0, category(F.domain).name], [2, 0, category(F.codomain).name], [0, 1, display(F), 0, { curve: -3 }], [1, 0, display(G), 0, { curve: -3 }], [0, 1, '\\bot', 1, { style: { body: { name: 'none' }, head: { name: 'none' } } }]];
const pictured = (F, G, max = 520) => h('div', { className: 'match-pic adj-pic' }, roomy(picture(F, G), max));

export const listAdjunctions = (body) => filtered(body, 'Filter adjunctions', list, (a) => `${a.name} ${a.description} ${sides(a).map((f) => `${f.name} ${f.notation} ${plainName(category(f.domain).name)}`).join(' ')}`, (a) => h('article', { className: 'cat is-functor' },
  h('h3', {}, link(`#/adjunctions/${a.slug}`, a.name)), h('p', {}, tex(symbol(...sides(a)))), arrow(functor(a.left))));

// Unit and counit first, then what is made of them. Rules that visitors add come last.
const ORDER = ['unit-of-an-adjunction', 'counit-of-an-adjunction', 'transposing-across-an-adjunction', 'transposing-back-across-an-adjunction', 'transposing-across-and-back-gives-the-same-arrow', 'transposing-back-and-across-gives-the-same-arrow', 'first-triangle-identity', 'second-triangle-identity', 'the-unit-is-natural', 'the-counit-is-natural'];
const place = (r) => (ORDER.includes(r.slug) ? ORDER.indexOf(r.slug) : ORDER.length);

export async function adjunctionPage(main, slug) {
  const a = list.find((x) => x.slug === slug);
  if (!a) throw new Error('404');
  await loadBib();
  const [F, G] = sides(a), path = `adj_db/${slug}.json`, rules = ((await getJson('rule_db/index.json')) ?? []).filter((r) => r.adjunction).sort((x, y) => place(x) - place(y)), C = category(F.domain).name, D = category(F.codomain).name;
  const [FX, GY] = [specialise({ steps: [{ category: 'd', diagram: [0, 1, [0, 0, 'F(X)']] }] }, a, F, G), specialise({ steps: [{ category: 'any', diagram: [0, 1, [0, 0, 'G(Y)']] }] }, a, F, G)].map((r) => r.steps[0].diagram[2][2]);
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, link('#/adjunctions', 'Adjunctions')), h('h1', { textContent: a.name }), credit(path)),
    h('div', { className: 'page-acts' }, commentButton({ path, name: a.name }), button('Edit', 'btn-outline-primary', () => edit(path, adjunctionForm)), h('a', { className: 'btn btn-outline-primary', href: `#/graph/@${slug}`, textContent: 'Show in the graph' }))),
  h('div', { className: 'fct-headline' }, tex(symbol(F, G))), pictured(F, G),
  h('dl', { className: 'fct-rule' }, h('dt', { textContent: 'Left adjoint' }), h('dd', {}, link(`#/functors/${F.slug}`, F.name), ' ', arrow(F)), h('dt', { textContent: 'Right adjoint' }), h('dd', {}, link(`#/functors/${G.slug}`, G.name), ' ', arrow(G)),
    h('dt', { textContent: 'Arrows' }), h('dd', {}, tex(`\\operatorname{Hom}_{${D}}(${FX},\\, Y) \\;\\cong\\; \\operatorname{Hom}_{${C}}(X,\\, ${GY})`))),
  ownRemark(path, a.description), remarkSlot(path, { name: a.name }),
  h('section', { className: 'fct-part' }, h('h2', { textContent: 'Its rules, as diagrams' }), h('p', { className: 'quiet' }, 'Here ', tex('\\mathrm{\\eta}'), ' is the unit and ', tex('\\mathrm{\\varepsilon}'), ' is the counit. Each rule can be used in a diagram chase.'),
    ...rules.map((r) => h('div', { className: 'adj-rule' }, h('h3', {}, link(`#/rules/${r.slug}`, r.title)), chain(specialise(r, a, F, G).steps, null)))),
  citationSection(a.citations, path, a.name));
  document.title = `${a.name} · HomeyMath`;
}

export function adjunctionForm(old = null) {
  const name = h('input', { id: 'adj-name', className: 'form-control', maxLength: 80, autocomplete: 'off', placeholder: 'Free groups' }), about = h('textarea', { id: 'adj-about', className: 'form-control', rows: 5, maxLength: 4000 }), shown = h('div', { className: 'cat-preview' });
  const co = functors().filter((f) => f.variance === 'covariant').sort((x, y) => x.name.localeCompare(y.name)), side = (f) => plainName(category(f).name), say = (f) => [f.slug, `${f.name} (${side(f.domain)} to ${side(f.codomain)})`];
  const left = select('adj-left', co.map(say)), rightBox = h('div', {}); let right;
  const fill = (keep = right?.value) => {
    const F = functor(left.value), back = co.filter((g) => !mismatch(F, g) && g.slug !== F.slug);
    right = select('adj-right', back.length ? back.map(say) : [['', `No functor goes from ${side(F.codomain)} to ${side(F.domain)} yet`]]);
    if (back.some((g) => g.slug === keep)) right.value = keep;
    right.onchange = show; rightBox.replaceChildren(field('adj-right', 'Right adjoint', right, 'Only functors that go back the other way are listed. If it is missing, add the functor first.')); show();
  };
  const show = () => { const G = functor(right.value); shown.replaceChildren(G ? tex(symbol(functor(left.value), G)) : ''); };
  left.onchange = () => fill();
  if (old) { name.value = old.now.name; left.value = old.now.left; about.value = old.now.description; }
  fill(old?.now.right);
  propose({
    title: old ? `Edit the adjunction “${old.now.name}”` : 'Add an adjunction',
    body: [field('adj-name', 'Name', name), field('adj-left', 'Left adjoint', left), rightBox, h('div', { className: 'mb-3' }, shown), field('adj-about', 'Remark: what it says', split(about, renderInto), 'What do the unit and the counit do? Markdown and $…$ work.'), noteField()],
    build: () => {
      let a; try { a = validateAdjunction({ name: name.value, left: left.value, right: right.value, citations: old?.now.citations, description: about.value }); } catch (e) { return e.message; }
      if (!old && list.some((x) => x.left === a.left && x.right === a.right)) return 'This adjunction is already here.';
      if (old && JSON.stringify(a) === JSON.stringify(validateAdjunction(old.now))) return 'Nothing has changed yet.';
      return { meta: old ? { action: 'edit-adjunction', path: old.path, name: a.name, base: old.base } : { action: 'add-adjunction', name: a.name }, blocks: { adjunction: JSON.stringify(a, null, 1) }, note: noteValue() };
    },
  });
}

/** Lights up one adjunction at a time on the graph. graph() is what is drawn, all() makes it draw everything. */
export function highlighter({ stage, graph, all, zoom }) {
  let at = -1;
  const pick = h('select', { className: 'form-select', ariaLabel: 'Adjunction', onchange: () => go(+pick.value) }, ...list.map((a, i) => h('option', { value: i, textContent: a.name })));
  const says = h('p', {}), open = h('a', { className: 'btn btn-success', textContent: 'Open its page' });
  const card = h('div', { className: 'graph-card', role: 'group', ariaLabel: 'Adjunction', hidden: true },
    h('div', { className: 'row-1' }, h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: '←', ariaLabel: 'Previous adjunction', onclick: () => go(at - 1) }), pick, h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: '→', ariaLabel: 'Next adjunction', onclick: () => go(at + 1) }), open,
      h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Stop highlighting', onclick: () => off() })), says);
  const act = h('button', { type: 'button', className: 'btn btn-secondary', textContent: 'Highlight adjunctions', ariaPressed: 'false', onclick: () => (at < 0 ? go(0) : off()) });
  const clear = () => { stage.classList.remove('is-lit'); stage.querySelectorAll('.is-left, .is-right, .is-end, .is-on').forEach((x) => x.classList.remove('is-left', 'is-right', 'is-end', 'is-on')); };
  function off() { at = -1; clear(); card.hidden = true; act.ariaPressed = 'false'; act.classList.remove('active'); }
  function paint(move) {
    clear();
    const a = list[at], g = graph(), find = (slug) => g?.functors.findIndex((f) => f.slug === slug) ?? -1, l = find(a.left), r = find(a.right);
    if (l < 0 || r < 0) return false;
    const mark = (key, i, cls) => stage.querySelectorAll(`[data-${key}="${i}"]`).forEach((x) => x.classList.add(cls)), F = g.functors[l], ends = [F.domain, F.codomain].map((s) => g.cs.findIndex((c) => c.slug === s));
    stage.classList.add('is-lit'); mark('e', l, 'is-left'); mark('e', r, 'is-right'); ends.forEach((i) => mark('v', i, 'is-end'));
    if (move) { // bring both ends into view, clear of the card
      const pos = stage.querySelector('.cd').geometry.pos, z = zoom(), mid = [0, 1].map((k) => (pos[ends[0]][k] + pos[ends[1]][k]) / 2 * z);
      stage.scrollTo({ left: mid[0] - stage.clientWidth / 2, top: mid[1] - stage.clientHeight / 2 + 50, behavior: 'smooth' });
    }
    return true;
  }
  function go(i) {
    at = (i + list.length) % list.length;
    const a = list[at], [F, G] = sides(a);
    pick.value = at; open.href = `#/adjunctions/${a.slug}`; card.hidden = false; act.ariaPressed = 'true'; act.classList.add('active');
    says.replaceChildren(tex(symbol(F, G)), '. ', h('span', { className: 'adj-left', textContent: `Blue: ${F.name}, the left adjoint. ` }), h('span', { className: 'adj-right', textContent: `Orange: ${G.name}, the right adjoint.` }));
    if (!paint(true)) { all(); paint(true); }
  }
  return { button: list.length ? act : null, card, show: (slug) => go(Math.max(0, list.findIndex((a) => a.slug === slug))), refresh: () => { if (at >= 0 && !paint(false)) off(); } };
}
