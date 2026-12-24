import { siteFetch } from './source.js';
import { reroute } from './nav.js';
// Diagram rules: view, list and editor. J1 => J2 => ... => Jn, bracketed to the right.
import { h, propose, noteField, noteValue } from './propose.js';
import { icon } from './icons.js';
import { badges, category, tex, typesLine } from './badges.js';
import { parseWhere, typesOf, whereText } from './types.js';
import { variables } from './chase.js';
import { whereField } from './explore.js';
import { fill, roomy, sizeOf } from './draw.js';
import { actions, copyDiagram, lookAtClipboard, usedUp, waiting } from './actions.js';
import { openQuiver, resumeQuiver, getJson } from './quiver.js';
import { bracketed, validateRule, PROOF_STUB } from './rule.js';
import { embedCode } from './qjson.js';
import { renderInto } from './render.js';
import { markdownEditor } from './mdeditor.js';
import { chaseSection, finishedFor, withElements } from './chases.js';
import { credit } from './credits.js';
import { citationList, citationSection, loadBib } from './citations.js';
import { carryExact, places } from './exact.js';
import { editExact } from './exactness.js';
import { lazy } from './lazy.js';
import { remarkSlot } from './remarks.js';
import { ownRemark } from './own.js';
import { commentButton } from './comments.js';
import { splitTags } from './tags.js';
import { tagRow } from './tagging.js';
import { slugify } from './format.js';
import { named } from './categories.js';
import { blobSha } from './blob.js';

const implies = () => h('div', { className: 'implies', role: 'img', ariaLabel: 'implies' }, h('span', { className: 'go-right' }, tex('\\Longrightarrow')), h('span', { className: 'go-down' }, tex('\\Big\\Downarrow')));
const button = (text, cls, onclick) => h('button', { type: 'button', className: `btn ${cls}`, textContent: text, onclick });

function avatar(s, i, tools = null, home = null) {
  const big = sizeOf(s.diagram);
  return h('figure', { className: `step${big}` },
    h('div', { className: 'pic-wrap' }, fill(h('div', { className: 'match-pic' }, roomy(s.diagram, big ? big === ' is-huge' ? 560 : 400 : 270, s.commutes))), actions(s.diagram, s, { home }), tools),
    h('figcaption', {}, h('span', { className: 'step-name' }, tex(`J_{${i + 1}}`)), badges(s, { q: s.diagram })));
}
export const chain = (steps, tools, slug = null) => h('div', { className: 'chain', style: `--n:${steps.length}` }, ...steps.map((s, i) => h('div', { className: 'link' }, i ? implies() : null, avatar(s, i, tools?.(s, i), slug && { rule: slug, step: i }))));

const label = (cls, text) => h('span', { className: `cd-badge ${cls}`, textContent: text });
/** What proofs a rule has. "Proof omitted" only when there is none of any kind. */
export const proofLabel = (rule) => h('div', { className: 'cd-badges' }, rule.proof ? label('is-commutes', 'Proof by exercise') : null,
  rule.chases ? h('a', { className: 'cd-badge is-checked', href: `#/chases/${rule.slug}`, textContent: `${rule.chases} diagram ${rule.chases === 1 ? 'chase' : 'chases'}` }) : null,
  rule.elements ? h('a', { className: 'cd-badge is-checked', href: `#/chases/${rule.slug}` }, 'With elements, in ', tex(category('r-mod').name)) : null, rule.proof || rule.chases ? null : label('is-omitted', 'Proof omitted'));
let writingProof = false; // set when the editor is opened to write one

/** The "?" button. */
function readingButton(count) {
  return h('button', { type: 'button', className: 'btn btn-info help', textContent: '?', ariaLabel: 'How to read this chain', title: 'How to read this chain', onclick: () => {
    const n = Math.max(count(), 1), body = h('div', { className: 'prose' });
    renderInto(body, n === 1 ? 'A single diagram simply asserts that diagram.\n'
      : `The arrows are **right-associative**: brackets collect on the right.\n\n$$\n${bracketed(n)}\n$$\n\n${n > 2 ? `So this says: given ${n === 3 ? '$J_1$ and then $J_2$' : `$J_1$, then $J_2$, and so on up to $J_{${n - 1}}$`}, conclude $J_{${n}}$. It does **not** say that $J_1 \\implies J_2$ is itself the hypothesis, as $(J_1 \\implies J_2) \\implies J_3$ would.` : 'With three or more diagrams, $J_1 \\implies J_2 \\implies J_3$ means $J_1 \\implies (J_2 \\implies J_3)$: given $J_1$ and then $J_2$, conclude $J_3$.'}\n`);
    document.getElementById('info-title').textContent = 'How to read this chain';
    document.getElementById('info-body').replaceChildren(body);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal')).show();
  } });
}

export async function rulesView(main) {
  const rules = (await getJson('rule_db/index.json')) ?? [];
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('h1', { textContent: 'Diagram rules' }), h('p', { textContent: 'Propositions written as chains of diagrams, each implying the next.' })),
    h('div', { className: 'page-acts' }, h('a', { className: 'btn btn-secondary', href: '#/new-rule', textContent: 'Write a rule' }))),
  ruleList(rules));
}
/** Rules with a filter; the diagrams are drawn as they come into view. */
export function ruleList(rules, filter = rules.length > 8) {
  const list = h('div', { className: 'rule-list' }), none = h('p', { textContent: 'No rule matches that.', hidden: true });
  const find = h('input', { type: 'search', className: 'form-control cat-filter', placeholder: `Filter ${rules.length} rules by name or tag`, ariaLabel: 'Filter rules', oninput: () => { const w = find.value.trim().toLowerCase().split(/\s+/); let n = 0; [...list.children].forEach((el, i) => { const r = rules[i], hay = `${r.title} ${(r.tags ?? []).join(' ')}`.toLowerCase(); el.hidden = !w.every((x) => hay.includes(x)); if (!el.hidden) n++; }); none.hidden = n > 0; } });
  list.append(...rules.map((r) => lazy(h('section', { className: 'rule-item' }), () => [...h('div', {},
    h('h2', {}, h('a', { href: `#/rules/${r.slug}`, textContent: r.title })), credit(`rule_db/${r.slug}.json`), h('div', { className: 'badge-line' }, proofLabel(r), tagRow(r.tags)), chain(r.steps, null, r.slug)).childNodes])));
  return h('div', {}, filter ? find : null, none, list);
}

const load = async (slug) => { const r = await siteFetch(`rule_db/${slug}.json`, { cache: 'no-cache' }); if (!r.ok) throw new Error('404'); const text = (await r.text()).replace(/\r\n?/g, '\n'); return { text, rule: validateRule(JSON.parse(text)) }; };

/** The letters of a rule that are neither objects nor arrows, with their types. */
export const ruleTypes = (rule) => typesLine(typesOf(rule.steps.flatMap((s) => s.diagram.slice(2).map((c) => (typeof c[2] === 'string' ? c[2] : ''))), rule.where, variables(rule.steps)));

export async function ruleView(main, slug) {
  await loadBib();
  const { rule } = await load(slug), exercise = h('div', { className: 'prose' }), path = `rule_db/${slug}.json`, chases = await chaseSection(slug);
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, h('a', { href: '#/rules', textContent: 'Diagram rules' })), h('h1', { textContent: rule.title }), credit(path)),
    h('div', { className: 'page-acts' }, rule.adjunction ? h('a', { className: 'btn btn-outline-primary', href: '#/adjunctions', textContent: 'Adjunctions' }) : null, readingButton(() => rule.steps.length), commentButton({ path, name: rule.title }, () => rule.steps.map((s, i) => ({ label: `Diagram ${i + 1}`, q: s.diagram, meta: s }))), h('a', { className: 'btn btn-outline-primary', href: `#/edit-rule/${slug}`, textContent: 'Edit' }),
      button('Delete…', 'btn-outline-danger', () => propose({ title: `Delete “${rule.title}”?`, body: [noteField('Why should it go? (optional)')], build: () => ({ meta: { action: 'delete-rule', path, name: rule.title }, note: noteValue() }) })))),
  tagRow(rule.tags, { path, name: rule.title }), ruleTypes(rule) ?? '', ownRemark(path, rule.description) ?? '', chain(rule.steps, null, slug), remarkSlot(path, { name: rule.title, loose: true, part: 'diagram' }), exercise, chases, citationSection(rule.citations, path, rule.title));
  const proof = h('div', { className: 'prose' });
  exercise.className = 'rule-proof';
  exercise.append(h('div', { className: 'proof-head' }, h('h2', { textContent: 'Proof' }), proofLabel({ ...rule, slug, chases: finishedFor(slug), elements: withElements(slug) }),
    rule.proof ? '' : h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: 'Write the proof', onclick: () => { writingProof = true; location.hash = `#/edit-rule/${slug}`; } })), proof);
  renderInto(proof, rule.proof ?? '::: exercise\nProve this rule.\n:::\n', { working: path });
  document.title = `${rule.title} · HomeyMath`;
}

export async function ruleEditor(main, slug = null) {
  const saved = slug ? await load(slug) : null, key = `homey.rule:${slug ?? 'new'}`;
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(key)); } catch { /* none */ }
  const state = draft ?? { ...(saved?.rule ?? { title: '', description: '', steps: [] }), base: saved && await blobSha(saved.text) };
  const title = h('input', { id: 'rule-title', className: 'form-control form-control-lg', value: state.title, maxLength: 120, autocomplete: 'off' });
  const stub = button('Start from a stub', 'btn-sm btn-outline-primary', () => { if (!text.get('proof').trim()) text.set('proof', PROOF_STUB); });
  const text = markdownEditor({ docs: [
    { key: 'about', label: 'Remark', text: state.description ?? '', note: 'Optional. Say what the rule means. It is shown above the diagrams.' },
    { key: 'proof', label: 'Proof', text: state.proof ?? '', extra: stub, note: 'Optional. Guide the reader with “::: exercise” blocks, closed by “:::”. Leave it empty to show “Proof omitted”.' },
  ], onChange: () => keep() });
  const tags = h('input', { id: 'rule-tags', className: 'form-control', value: (state.tags ?? []).join(', '), autocomplete: 'off', placeholder: 'exact sequences, kernels', oninput: () => keep() }), cites = citationList(state.citations, () => keep());
  const where = whereField(() => { keep(); where.show(); }, () => state.steps.flatMap((s) => s.diagram.slice(2).map((c) => (typeof c[2] === 'string' ? c[2] : ''))), 'rule-where', () => variables(state.steps));
  where.input.value = whereText(state.where);
  const adj = h('input', { type: 'checkbox', className: 'form-check-input', id: 'rule-adj', role: 'switch', checked: state.adjunction === true, onchange: () => keep() });
  const area = h('div', {}), status = h('span', { className: 'quiet', role: 'status', textContent: draft ? 'Your unsent draft, restored.' : '' });
  const keep = () => { state.title = title.value; state.description = text.get('about'); state.proof = text.get('proof'); state.tags = splitTags(tags.value); state.where = parseWhere(where.value); state.adjunction = adj.checked; state.citations = cites.get(); try { localStorage.setItem(key, JSON.stringify(state)); status.textContent = 'Draft saved in this browser.'; } catch { status.textContent = 'This browser won’t save drafts.'; } };
  title.oninput = () => keep();
  const say = (message, undo) => status.replaceChildren(message, undo ? button('Undo', 'btn-link btn-sm', () => { state.steps = undo; keep(); show(); }) : '');
  const step = (q, m, old) => { const exact = carryExact(old, q); return { ...named(m), diagram: q, commutes: m.commutes, category: m.category, ...(exact && { exact }) }; };
  // place = { at, replace }: survives a trip to the Categories page.
  const put = ({ at, replace }, q, m) => { state.steps.splice(at, replace ? 1 : 0, step(q, m, replace ? state.steps[at] : state.steps[at - 1])); keep(); show(); };
  const drawAt = (at) => { const place = { at, replace: false }; openQuiver({ place, insert: (q, m) => put(place, q, m) }); };
  const move = (i, by) => { const [s] = state.steps.splice(i, 1); state.steps.splice(i + by, 0, s); keep(); show(); area.querySelectorAll('.step')[i + by].querySelector(by < 0 ? '[data-t=before]' : '[data-t=after]').focus(); };

  function tools(s, i) {
    const t = (name, label, onclick, disabled = false) => { const b = h('button', { type: 'button', innerHTML: icon(name), ariaLabel: `${label} J${i + 1}`, title: label, onclick, disabled }); b.dataset.t = name; return b; };
    const clip = t('copy', 'Copy', () => {
      const w = pasting();
      if (w) { usedUp(); put({ at: i + 1, replace: false }, w.q, w.meta); say(`Pasted after J${i + 1}.`); } else { copyDiagram(s.diagram, s); say(`Copied J${i + 1}. Hover another diagram to paste after it.`); relabel(); }
    });
    // Copy turns into Paste while a different diagram is waiting on the clipboard.
    const pasting = () => { const w = waiting(); return w && w.text !== embedCode(s.diagram, s) ? w : null; };
    clip.refresh = () => { const p = !!pasting(); clip.innerHTML = icon(p ? 'paste' : 'copy'); clip.title = p ? 'Paste after this' : 'Copy'; clip.ariaLabel = p ? `Paste after J${i + 1}` : `Copy J${i + 1}`; };
    const bar = h('div', { className: 'step-tools', role: 'toolbar', ariaLabel: `Edit J${i + 1}` },
      t('before', 'Move earlier', () => move(i, -1), i === 0), t('after', 'Move later', () => move(i, 1), i === state.steps.length - 1), clip,
      t('edit', 'Edit', () => { const place = { at: i, replace: true }; openQuiver({ diagram: s.diagram, meta: s, place, insert: (q, m) => put(place, q, m) }); }),
      places(s.diagram).length ? t('exact', 'Exact at…', () => editExact(s, (exact) => { const { exact: _, ...rest } = s; state.steps[i] = { ...rest, ...(exact && { exact }) }; keep(); show(); })) : null,
      t('trash', 'Delete', () => { const before = [...state.steps]; state.steps.splice(i, 1); keep(); show(); say(`Deleted J${i + 1}.`, before); }));
    bar.clip = clip;
    clip.refresh();
    return bar;
  }
  const relabel = () => area.querySelectorAll('.step-tools').forEach((b) => b.clip.refresh());
  function show() {
    where.show();
    const c = chain(state.steps, tools);
    c.querySelectorAll('.step').forEach((f) => { f.onmouseenter = () => lookAtClipboard().then(relabel); });
    c.append(h('div', { className: 'link' }, state.steps.length ? implies() : null, h('div', { className: 'step-add' },
      button('Draw a diagram', 'btn-primary', () => drawAt(state.steps.length)),
      button('Paste', 'btn-outline-primary', async () => { const w = await lookAtClipboard(true); if (w) { usedUp(); put({ at: state.steps.length, replace: false }, w.q, w.meta); } else say('There is no diagram on the clipboard. Copy one here or from q.uiver.app.'); }))));
    area.replaceChildren(c);
  }
  main.replaceChildren(h('div', { className: 'editor-page rule-editor' },
    h('div', { className: 'editor-head' }, h('div', { className: 'flex-grow-1' }, h('label', { className: 'form-label', htmlFor: 'rule-title', textContent: slug ? 'Title' : 'Title of the new rule' }), title), readingButton(() => state.steps.length), button('Propose…', 'btn-success btn-lg', send)),
    area,
    h('div', { className: 'mt-4' }, text.el),
    h('div', { className: 'mt-4' }, h('label', { className: 'form-label', htmlFor: 'rule-tags', textContent: 'Tags, separated by commas' }), tags), h('div', { className: 'mt-3' }, where.el),
    h('div', { className: 'mb-3' }, h('div', { className: 'form-check form-switch' }, adj, h('label', { className: 'form-check-label', htmlFor: 'rule-adj', textContent: 'About an adjunction F ⊣ G' })), h('div', { className: 'form-text', textContent: 'F goes from 𝒞 to 𝒟 and G goes back. Write F(X), G(Y), \\mathrm{\\eta}_X for the unit and \\mathrm{\\varepsilon}_Y for the counit. The rule is then available for every adjunction on the site.' })),
    h('div', { className: 'proof-head mt-4' }, h('h2', { className: 'h5', textContent: 'References' })), cites.el,
    h('div', { className: 'editor-foot' }, status, button('Discard draft', 'btn-link', (e) => { if (e.currentTarget.textContent === 'Discard draft') { e.currentTarget.textContent = 'Discard it for good?'; return; } try { localStorage.removeItem(key); } catch { /* fine */ } reroute(); }))));
  show();
  text.mount();
  // Diagram places in the text name their document; places in the chain don't.
  resumeQuiver((place, q, m, f) => (place.doc ? text.putDiagram(place, q, m, f) : put(place, q, m)));
  if (writingProof) {
    writingProof = false;
    if (!text.get('proof').trim()) text.set('proof', PROOF_STUB); else text.show('proof');
    setTimeout(() => text.el.scrollIntoView({ block: 'start' }));
  }

  function send() {
    let rule;
    try { rule = validateRule({ title: title.value, description: text.get('about'), proof: text.get('proof'), tags: splitTags(tags.value), citations: cites.get(), ...(where.value.trim() && { where: parseWhere(where.value) }), ...(adj.checked && { adjunction: true }), steps: state.steps }); } catch (e) { say(e.message); if (!title.value.trim()) title.focus(); return; }
    propose({
      title: slug ? `Propose changes to “${saved.rule.title}”` : `Propose “${rule.title}”`,
      body: [h('p', { textContent: `A chain of ${rule.steps.length} ${rule.steps.length === 1 ? 'diagram' : 'diagrams'}.` }), noteField()],
      build: () => {
        if (!slugify(rule.title)) return 'The title needs at least one letter or digit.';
        if (slug && JSON.stringify(rule) === JSON.stringify(saved.rule)) return 'Nothing has changed yet.';
        return { meta: slug ? { action: 'edit-rule', path: `rule_db/${slug}.json`, name: rule.title, base: state.base } : { action: 'add-rule', name: rule.title }, blocks: { rule: JSON.stringify(rule) }, note: noteValue() };
      },
      draft: key,
    });
  }
}
