import { siteFetch } from './source.js';
import { reroute } from './nav.js';
// Diagram rules: view, list and editor. J1 => J2 => ... => Jn, bracketed to the right.
import { h, propose, noteField, noteValue } from './propose.js';
import { icon } from './icons.js';
import { badges, category, tex, typesLine, withMath } from './badges.js';
import { expand, horn, inWords, joinsOf, links, mismatch, plainTitle, renameTitle } from './blocks.js';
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
/** A page's buttons folded into one menu. Each keeps what it does; label says what it is called there. */
function actsMenu(...items) {
  const entry = ([el, label, cls = '']) => { el.className = `dropdown-item ${cls}${el.classList.contains('is-comment') ? ' is-comment' : ''}${el.classList.contains('help') ? ' help' : ''}`; if (label) el.textContent = label; el.removeAttribute('title'); return h('li', {}, el); };
  const b = h('button', { type: 'button', className: 'btn btn-outline-primary acts-more', innerHTML: icon('more'), ariaLabel: 'More for this page', title: 'More', ariaExpanded: 'false' });
  b.dataset.bsToggle = 'dropdown';
  return h('div', { className: 'dropdown' }, b, h('ul', { className: 'dropdown-menu dropdown-menu-end acts-menu' }, ...items.filter((x) => x?.[0]).map(entry)));
}
/** Between the links of a statement: its hypotheses are joined by “and”, and the one arrow stands before the conclusion. */
const SIGN = { and: '\\wedge', or: '\\vee', implies: '\\Longrightarrow' };
const sign = (j) => (j === 'implies' ? implies() : h('div', { className: 'implies is-and', role: 'img', ariaLabel: j }, tex(SIGN[j])));
/** The connective before link k. js: the statement's connectives; a number stands for the usual ones of that many links. */
const joined = (k, js) => (k === 0 ? null : sign(typeof js === 'number' ? (k === js - 1 ? 'implies' : 'and') : js[k - 1]));
/** A negated card always carries its sign. */
const negated = (fig, yes) => { if (yes) { fig.classList.add('is-not'); fig.querySelector('.pic-wrap').append(h('span', { className: 'not-badge', role: 'img', ariaLabel: 'not', title: 'Negated: not this' }, tex('\\neg'))); } return fig; };

function avatar(s, i, tools = null, home = null, name = `J_{${i + 1}}`) {
  const big = sizeOf(s.diagram);
  const fig = h('figure', { className: `step${big}` },
    h('div', { className: 'pic-wrap' }, fill(h('div', { className: 'match-pic' }, roomy(s.diagram, big ? big === ' is-huge' ? 560 : 400 : 270, s.commutes))), actions(s.diagram, s, { home }), tools),
    h('figcaption', {}, h('span', { className: 'step-name' }, tex(name)), badges(s, { q: s.diagram })));
  fig.dataset.step = i;
  return fig;
}
export const chain = (steps, tools, slug = null) => h('div', { className: 'chain', style: `--n:${steps.length}` }, ...steps.map((s, i) => h('div', { className: 'link' }, joined(i, steps.length), avatar(s, i, tools?.(s, i), slug && { rule: slug, step: i }))));

const label = (cls, text) => h('span', { className: `cd-badge ${cls}`, textContent: text });
/* ---- the statement two ways: as diagrams, with included rules folded into cards, and in words ---- */
let listed = []; // the rules a block can name
const ruleNamed = (slug) => listed.find((r) => r.slug === slug);
/** Loads the rules that cards name. */
export const knowRules = async () => (listed = (await getJson('rule_db/index.json')) ?? listed);

/** Where the reader came from when a card's button opened an included rule: {to, with, from}. Done goes back. */
let via = null;
/**
 * An included rule as one card of a chain: its title on top, in this rule's letters, and its last diagram,
 * which stands for the whole of it. The button opens that rule's page, and Done there comes back.
 */
function blockCard(steps, l, k, from, tools = null) {
  const inc = ruleNamed(l.block.rule), title = inc ? renameTitle(inc.title, l.block.with) : l.block.rule;
  const fig = avatar(steps[l.to], l.to, tools, null, `J_{${k + 1}}`);
  const open = h('a', { className: 'btn btn-outline-primary fold-open', href: `#/rules/${l.block.rule}`, ariaLabel: `Open: ${plainTitle(title)}`, title: 'Open it. Done brings you back.', innerHTML: icon('open'), onclick: () => { via = { to: l.block.rule, with: l.block.with, from }; } });
  fig.classList.add('fold');
  fig.prepend(h('div', { className: 'fold-head' }, h('span', { className: 'fold-name' }, h('b', { textContent: 'Prop. ' }), withMath(title)), open));
  return fig;
}
/** The chain of a rule, each included rule as one card. A long flat chain is never shown. */
export function folded(rule, slug, small = false) {
  const all = links(rule), js = joinsOf(rule, all.length), no = new Set(rule.not ?? []);
  return h('div', { className: `chain is-folded${small ? ' is-small' : ''}`, style: `--n:${all.length}` }, ...all.map((l, k) => h('div', { className: 'link' }, joined(k, js),
    negated(l.block ? blockCard(rule.steps, l, k, rule.title) : avatar(rule.steps[l.from], l.from, null, slug && { rule: slug, step: l.from }, `J_{${k + 1}}`), no.has(k)))));
}

const FORM = 'quiverdc.ruleform';
/** One form on screen at a time, chosen with buttons. The choice is remembered. */
function forms(rule, slug) {
  // Diagrammatic: the chain, with each included rule as one card.
  const pages = { diagrams: ['Diagrammatic', () => (rule.blocks || rule.joins || rule.not ? folded(rule, slug) : chain(rule.steps, null, slug))], words: ['In words', () => words()] };
  const made = {}, stack = h('div', { className: 'form-stack' }), bar = h('div', { className: 'form-bar', role: 'group', ariaLabel: 'How the statement is shown' });
  const go = (name, at = null) => {
    try { localStorage.setItem(FORM, name); } catch { /* not remembered */ }
    made[name] ??= pages[name][1]();
    stack.replaceChildren(made[name]);
    for (const b of bar.children) { const on = b.dataset.form === name; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); }
    const fig = at === null ? null : made[name].querySelector(`.step[data-step="${at}"]`);
    if (fig) { fig.scrollIntoView({ block: 'center', behavior: 'smooth' }); fig.classList.add('is-shown'); setTimeout(() => fig.classList.remove('is-shown'), 2500); }
  };
  function words() {
    const box = h('div', { className: 'prose in-words' });
    renderInto(box, inWords(rule, ruleNamed));
    // The arrow of each line becomes a link icon, named by what it opens.
    for (const a of box.querySelectorAll('a')) if (a.textContent === '→') { a.className = 'words-link'; a.ariaLabel = a.title; a.innerHTML = icon('link'); }
    for (const a of box.querySelectorAll('a[href^="#diagram-"]')) { const k = Number(a.getAttribute('href').slice(9)) - 1; a.onclick = (e) => { e.preventDefault(); go('diagrams', k); }; }
    return box;
  }
  bar.append(...Object.entries(pages).map(([name, [text]]) => { const b = h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: text, onclick: () => go(name) }); b.dataset.form = name; return b; }));
  let first = null;
  try { first = localStorage.getItem(FORM); } catch { /* the default */ }
  go(pages[first] ? first : 'diagrams');
  return h('section', { className: 'forms' }, bar, stack);
}

/** What proofs a rule has. "Proof omitted" only when there is none of any kind. */
export const proofLabel = (rule) => h('div', { className: 'cd-badges' }, rule.definition ? label('is-category', 'Definition') : rule.proof ? label('is-commutes', 'Proof by exercise') : null,
  rule.chases ? h('a', { className: 'cd-badge is-checked', href: `#/chases/${rule.slug}`, textContent: `${rule.chases} diagram ${rule.chases === 1 ? 'chase' : 'chases'}` }) : null,
  rule.elements ? h('a', { className: 'cd-badge is-checked', href: `#/chases/${rule.slug}` }, 'With elements, in ', tex(category('r-mod').name)) : null, rule.proof || rule.chases || rule.definition ? null : label('is-omitted', 'Proof omitted'));
let writingProof = false; // set when the editor is opened to write one

/** The "?" button. */
function readingButton(count) {
  return h('button', { type: 'button', className: 'btn btn-info help', textContent: '?', ariaLabel: 'How to read this statement', title: 'How to read this statement', onclick: () => {
    const n = Math.max(count(), 1), body = h('div', { className: 'prose' }), hyps = n <= 4 ? Array.from({ length: n - 1 }, (_, i) => `J_${i + 1}`).join(' \\wedge ') : `J_1 \\wedge \\cdots \\wedge J_{${n - 1}}`;
    renderInto(body, n === 1 ? 'A single diagram simply asserts that diagram.\n'
      : `The diagrams before the arrow are the **hypotheses**, and the last one is the **conclusion**:\n\n$$\n${n === 2 ? 'J_1' : `(${hyps})`} \\implies J_{${n}}\n$$\n\n${n > 2 ? `So this says: given ${n === 3 ? '$J_1$ and $J_2$' : `all of $J_1$ to $J_{${n - 1}}$`}, conclude $J_{${n}}$. The hypotheses are read in order: a later one may use the names an earlier one introduced.\n\nWritten with arrows only, this is the same statement as\n\n$$\n${bracketed(n)}\n$$\n\n` : ''}A solid arrow stands for **every** such arrow, and a dashed one says **there is** one, such that the diagram commutes. **Help** has a tutorial about this.\n\nA hypothesis shown as a card titled **Prop.** is a whole statement of its own, which holds for every arrow of its kind.\n`);
    document.getElementById('info-title').textContent = 'How to read this statement';
    document.getElementById('info-body').replaceChildren(body);
    bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal')).show();
  } });
}

export async function rulesView(main) {
  const rules = await knowRules();
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('h1', { textContent: 'Diagram rules' }), h('p', { textContent: 'Propositions written with diagrams: the hypotheses, joined by “and”, then the conclusion.' })),
    h('div', { className: 'page-acts' }, h('a', { className: 'btn btn-secondary', href: '#/new-rule', textContent: 'Write a rule' }))),
  ruleList(rules));
}
/** Rules with a filter; the diagrams are drawn as they come into view. */
export function ruleList(rules, filter = rules.length > 8) {
  if (rules.length > listed.length) listed = rules;
  const list = h('div', { className: 'rule-list' }), none = h('p', { textContent: 'No rule matches that.', hidden: true });
  const find = h('input', { type: 'search', className: 'form-control cat-filter', placeholder: `Filter ${rules.length} rules by name or tag`, ariaLabel: 'Filter rules', oninput: () => { const w = find.value.trim().toLowerCase().split(/\s+/); let n = 0; [...list.children].forEach((el, i) => { const r = rules[i], hay = `${r.title} ${(r.tags ?? []).join(' ')}`.toLowerCase(); el.hidden = !w.every((x) => hay.includes(x)); if (!el.hidden) n++; }); none.hidden = n > 0; } });
  list.append(...rules.map((r) => lazy(h('section', { className: 'rule-item' }), () => [...h('div', {},
    h('h2', {}, h('a', { href: `#/rules/${r.slug}` }, withMath(r.title))), credit(`rule_db/${r.slug}.json`), h('div', { className: 'badge-line' }, proofLabel(r), tagRow(r.tags)), r.blocks || r.joins || r.not ? folded(r, r.slug) : chain(r.steps, null, r.slug)).childNodes])));
  return h('div', {}, filter ? find : null, none, list);
}

const load = async (slug) => { const r = await siteFetch(`rule_db/${slug}.json`, { cache: 'no-cache' }); if (!r.ok) throw new Error('404'); const text = (await r.text()).replace(/\r\n?/g, '\n'); return { text, rule: validateRule(JSON.parse(text)) }; };

/** The letters of a rule that are neither objects nor arrows, with their types. */
export const ruleTypes = (rule) => typesLine(typesOf(rule.steps.flatMap((s) => s.diagram.slice(2).map((c) => (typeof c[2] === 'string' ? c[2] : ''))), rule.where, variables(rule.steps)));

export async function ruleView(main, slug) {
  await loadBib();
  await knowRules();
  const came = via?.to === slug ? via : null;
  via = null;
  const { rule: stored } = await load(slug), shown = came && Object.keys(came.with ?? {}).length, rule = shown ? { ...stored, title: renameTitle(stored.title, came.with), steps: expand(stored, came.with) } : stored, exercise = h('div', { className: 'prose' }), path = `rule_db/${slug}.json`;
  // Nothing is proved about a definition.
  const chases = rule.definition ? '' : horn(rule) ? await chaseSection(slug) : h('p', { className: 'quiet', textContent: 'The prover reads statements made of hypotheses and one conclusion. This one uses “or” or “not”, so it has no diagram chases.' });
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, h('a', { href: '#/rules', textContent: 'Diagram rules' })), h('h1', {}, withMath(rule.title)), credit(path)),
    h('div', { className: 'page-acts' }, came ? button('Done', 'btn-success', () => history.back()) : null, actsMenu(
      [readingButton(() => links(rule).length), 'How to read this statement'],
      [commentButton({ path, name: rule.title }, () => rule.steps.map((s, i) => ({ label: `Diagram ${i + 1}`, q: s.diagram, meta: s })))],
      [h('a', { href: `#/edit-rule/${slug}`, textContent: 'Edit' })],
      [rule.adjunction ? h('a', { href: '#/adjunctions', textContent: 'Adjunctions' }) : null],
      [button('Delete…', '', () => propose({ title: `Delete “${rule.title}”?`, body: [noteField('Why should it go? (optional)')], build: () => ({ meta: { action: 'delete-rule', path, name: rule.title }, note: noteValue() }) })), null, 'text-danger']))),
  tagRow(rule.tags, { path, name: rule.title }), ruleTypes(rule) ?? '', came ? h('p', { className: 'quiet came-from' }, 'Opened from ', withMath(`“${came.from}”`), shown ? ', and written here in its letters. ' : '. ', 'Done takes you back.') : '', shown ? '' : ownRemark(path, rule.description) ?? '', forms(rule, shown ? null : slug), remarkSlot(path, { name: rule.title, loose: true, part: 'diagram' }), exercise, chases, citationSection(rule.citations, path, rule.title));
  document.title = `${plainTitle(rule.title)} · QuiverDC`;
  if (rule.definition) { exercise.append(h('div', { className: 'badge-line' }, proofLabel(rule))); return; }
  const proof = h('div', { className: 'prose' });
  exercise.className = 'rule-proof';
  exercise.append(h('div', { className: 'proof-head' }, h('h2', { textContent: 'Proof' }), proofLabel({ ...rule, slug, chases: finishedFor(slug), elements: withElements(slug) }),
    rule.proof ? '' : h('button', { type: 'button', className: 'btn btn-outline-primary btn-sm', textContent: 'Write the proof', onclick: () => { writingProof = true; location.hash = `#/edit-rule/${slug}`; } })), proof);
  renderInto(proof, rule.proof ?? '::: exercise\nProve this rule.\n:::\n', { working: path });
}

export async function ruleEditor(main, slug = null) {
  await knowRules();
  const saved = slug ? await load(slug) : null, key = `quiverdc.rule:${slug ?? 'new'}`;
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
  const def = h('input', { type: 'checkbox', className: 'form-check-input', id: 'rule-def', role: 'switch', checked: state.definition === true, onchange: () => keep() });
  const adj = h('input', { type: 'checkbox', className: 'form-check-input', id: 'rule-adj', role: 'switch', checked: state.adjunction === true, onchange: () => keep() });
  const area = h('div', {}), status = h('span', { className: 'quiet', role: 'status', textContent: draft ? 'Your unsent draft, restored.' : '' });
  const keep = () => { state.title = title.value; state.description = text.get('about'); state.proof = text.get('proof'); state.tags = splitTags(tags.value); state.where = parseWhere(where.value); state.adjunction = adj.checked; state.definition = def.checked; state.citations = cites.get(); try { localStorage.setItem(key, JSON.stringify(state)); status.textContent = 'Draft saved in this browser.'; } catch { status.textContent = 'This browser won’t save drafts.'; } };
  title.oninput = () => keep();
  const say = (message, undo) => status.replaceChildren(message, undo ? button('Undo', 'btn-link btn-sm', () => { Object.assign(state, undo); keep(); show(); }) : '');
  const step = (q, m, old) => { const exact = carryExact(old, q); return { ...named(m), diagram: q, commutes: m.commutes, category: m.category, ...(exact && { exact }) }; };
  // place = { at, replace }: survives a trip to the Categories page.
  // An included rule is one link of the chain, whatever it holds: its diagrams move and go together, and none is edited here.
  const parts = () => links({ steps: state.steps, blocks: state.blocks }).map((l, k) => ({ ...l, steps: state.steps.slice(l.from, l.to + 1), not: !!state.not?.includes(k) }));
  const rebuild = (ls) => { const steps = [], blocks = [], not = []; ls.forEach((l, k) => { if (l.block) blocks.push({ ...l.block, from: steps.length, to: steps.length + l.steps.length - 1 }); if (l.not) not.push(k); steps.push(...l.steps); }); state.steps = steps; state.blocks = blocks.length ? blocks : undefined; state.not = not.length ? not : undefined; };
  const before = () => ({ steps: [...state.steps], blocks: state.blocks && state.blocks.map((b) => ({ ...b })), joins: state.joins && [...state.joins], not: state.not && [...state.not] });
  // Connectives the author chose stay where they are when a card comes or goes: a new card is joined by “and”.
  const grew = (k, n) => { if (!state.joins) return; if (k < n) state.joins.splice(k, 0, 'and'); else if (n === 1) state.joins = ['implies']; else if (n > 1) state.joins.splice(n - 2, 0, 'and'); };
  const shrank = (k) => { if (state.joins) { state.joins.splice(k ? k - 1 : 0, 1); if (!state.joins.length) state.joins = undefined; } };
  const put = ({ at, replace }, q, m) => {
    if (replace) state.steps.splice(at, 1, step(q, m, state.steps[at]));
    else { const ls = parts(), found = ls.findIndex((l) => l.from >= at), k = found < 0 ? ls.length : found; grew(k, ls.length); ls.splice(k, 0, { steps: [step(q, m, state.steps[at - 1])] }); rebuild(ls); }
    keep(); show();
  };
  const setJoin = (k, j) => { state.joins = [...joinsOf(state, parts().length)]; state.joins[k - 1] = j; keep(); show(); area.querySelectorAll('.join-pick')[k - 1]?.focus(); };
  const negate = (k) => { const ls = parts(); ls[k].not = !ls[k].not; rebuild(ls); keep(); show(); area.querySelectorAll('.step')[k].querySelector('[data-t=not]').focus(); };
  /** In the editor the connective is a menu. */
  const pickJoin = (k, js) => {
    const b = h('button', { type: 'button', className: 'btn btn-outline-primary join-pick', ariaLabel: `Connective before J${k + 1}: ${js[k - 1]}. Change it`, title: 'Change the connective', ariaExpanded: 'false' }, tex(SIGN[js[k - 1]]));
    b.dataset.bsToggle = 'dropdown';
    return h('div', { className: 'implies is-pick dropdown' }, b, h('ul', { className: 'dropdown-menu' }, ...['and', 'or', 'implies'].map((j) => h('li', {}, h('button', { type: 'button', className: `dropdown-item${j === js[k - 1] ? ' active' : ''}`, onclick: () => setJoin(k, j) }, tex(SIGN[j]), ` ${j}`)))));
  };
  const drawAt = (at) => { const place = { at, replace: false }; openQuiver({ place, insert: (q, m) => put(place, q, m) }); };
  const move = (k, by) => { const ls = parts(), [l] = ls.splice(k, 1); ls.splice(k + by, 0, l); rebuild(ls); keep(); show(); area.querySelectorAll('.step')[k + by].querySelector(by < 0 ? '[data-t=before]' : '[data-t=after]').focus(); };
  const drop = (k) => { const was = before(), ls = parts(); ls.splice(k, 1); shrank(k); rebuild(ls); keep(); show(); say(`Deleted J${k + 1}.`, was); };

  /** i: the diagram's number among all diagrams; k: its link in the chain; n: how many links. only: just move and delete, for an included rule. */
  function tools(s, i, k, n, only = false) {
    const t = (name, label, onclick, disabled = false) => { const b = h('button', { type: 'button', innerHTML: icon(name), ariaLabel: `${label} J${k + 1}`, title: label, onclick, disabled }); b.dataset.t = name; return b; };
    if (only) { const bar = h('div', { className: 'step-tools', role: 'toolbar', ariaLabel: `Edit J${k + 1}` }, t('before', 'Move earlier', () => move(k, -1), k === 0), t('after', 'Move later', () => move(k, 1), k === n - 1), t('not', state.not?.includes(k) ? 'Remove the negation' : 'Negate', () => negate(k)), t('trash', 'Take out', () => drop(k))); bar.clip = { refresh() {} }; return bar; }
    const clip = t('copy', 'Copy', () => {
      const w = pasting();
      if (w) { usedUp(); put({ at: i + 1, replace: false }, w.q, w.meta); say(`Pasted after J${k + 1}.`); } else { copyDiagram(s.diagram, s); say(`Copied J${k + 1}. Hover another diagram to paste after it.`); relabel(); }
    });
    // Copy turns into Paste while a different diagram is waiting on the clipboard.
    const pasting = () => { const w = waiting(); return w && w.text !== embedCode(s.diagram, s) ? w : null; };
    clip.refresh = () => { const p = !!pasting(); clip.innerHTML = icon(p ? 'paste' : 'copy'); clip.title = p ? 'Paste after this' : 'Copy'; clip.ariaLabel = p ? `Paste after J${k + 1}` : `Copy J${k + 1}`; };
    const bar = h('div', { className: 'step-tools', role: 'toolbar', ariaLabel: `Edit J${k + 1}` },
      t('before', 'Move earlier', () => move(k, -1), k === 0), t('after', 'Move later', () => move(k, 1), k === n - 1), clip,
      t('edit', 'Edit', () => { const place = { at: i, replace: true }; openQuiver({ diagram: s.diagram, meta: s, place, insert: (q, m) => put(place, q, m) }); }),
      places(s.diagram).length ? t('exact', 'Exact at…', () => editExact(s, (exact) => { const { exact: _, ...rest } = s; state.steps[i] = { ...rest, ...(exact && { exact }) }; keep(); show(); })) : null,
      t('not', state.not?.includes(k) ? 'Remove the negation' : 'Negate', () => negate(k)),
      t('trash', 'Delete', () => drop(k)));
    bar.clip = clip;
    clip.refresh();
    return bar;
  }
  const relabel = () => area.querySelectorAll('.step-tools').forEach((b) => b.clip.refresh());
  /** Pick a rule or definition, say which of our letters stand for its letters, and it joins the chain as one card. */
  function include() {
    const body = h('div', {}), modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal'));
    const able = listed.filter((r) => r.slug !== slug && !r.blocks && !r.adjunction);
    const pick = () => {
      const find = h('input', { type: 'search', className: 'form-control', placeholder: `Filter ${able.length} rules and definitions by name`, ariaLabel: 'Filter by name' }), box = h('div', { className: 'pick-rule' });
      const draw = () => { const w = find.value.trim().toLowerCase().split(/\s+/); box.replaceChildren(...able.filter((r) => w.every((x) => plainTitle(r.title).toLowerCase().includes(x))).sort((x, y) => !!y.definition - !!x.definition || plainTitle(x.title).localeCompare(plainTitle(y.title))).map((r) => h('button', { type: 'button', className: 'btn btn-outline-primary', onclick: () => letters(r) }, withMath(r.title), r.definition ? h('span', { className: 'cd-badge is-category ms-2', textContent: 'Definition' }) : ''))); };
      find.oninput = draw; draw();
      body.replaceChildren(h('p', { textContent: 'It becomes one hypothesis of this rule: it holds for every arrow of its kind.' }), find, box);
    };
    const letters = (r) => {
      const vars = [...variables(r.steps)], error = h('p', { className: 'text-danger-emphasis', role: 'alert' });
      const fields = vars.map((v) => h('label', {}, tex(`${v} :=`), h('input', { className: 'form-control form-control-sm', value: v, maxLength: 60, ariaLabel: `Our name for ${v}`, spellcheck: false })));
      body.replaceChildren(h('p', {}, h('b', {}, withMath(r.title))), h('p', { textContent: vars.length ? 'Which of this rule’s letters stand for its letters? Leave a letter as it is to keep it.' : 'It has no letters to rename.' }), h('div', { className: 'letters' }, ...fields), error,
        h('div', { className: 'd-flex gap-2' }, button('Include', 'btn-success', () => {
          const names = fields.map((f) => f.querySelector('input').value.trim());
          if (names.some((x) => !x)) { error.textContent = 'Every letter needs a name.'; return; }
          const w = Object.fromEntries(vars.map((v, k) => [v, names[k]]).filter(([v, x]) => v !== x)), add = expand(r, w).map(({ diagram, commutes, category, exact }) => ({ diagram, commutes, category, ...(exact && { exact }) })), at = state.steps.length;
          { const n = parts().length; grew(n, n); }
          state.steps.push(...add);
          state.blocks = [...(state.blocks ?? []), { from: at, to: at + add.length - 1, rule: r.slug, with: w }];
          keep(); show(); modal.hide(); say(`Included “${plainTitle(renameTitle(r.title, w))}”.`);
        }), button('Back', 'btn-outline-primary', pick)));
    };
    document.getElementById('info-title').textContent = 'Include a rule or definition';
    document.getElementById('info-body').replaceChildren(body);
    pick();
    modal.show();
  }
  function show() {
    where.show();
    const ls = parts(), js = joinsOf(state, ls.length), c = h('div', { className: 'chain', style: `--n:${ls.length}` }, ...ls.map((l, k) => h('div', { className: 'link' }, k ? pickJoin(k, js) : null,
      negated(l.block ? blockCard(state.steps, l, k, title.value || 'this rule', tools(null, l.to, k, ls.length, true)) : avatar(state.steps[l.from], l.from, tools(state.steps[l.from], l.from, k, ls.length), null, `J_{${k + 1}}`), l.not))));
    c.querySelectorAll('.step').forEach((f) => { f.onmouseenter = () => lookAtClipboard().then(relabel); });
    c.append(h('div', { className: 'link' }, h('div', { className: 'step-add' },
      button('Draw a diagram', 'btn-primary', () => drawAt(state.steps.length)),
      button('Paste', 'btn-outline-primary', async () => { const w = await lookAtClipboard(true); if (w) { usedUp(); put({ at: state.steps.length, replace: false }, w.q, w.meta); } else say('There is no diagram on the clipboard. Copy one here or from q.uiver.app.'); }),
      button('Include a rule or definition…', 'btn-outline-primary', include))));
    area.replaceChildren(c);
  }
  main.replaceChildren(h('div', { className: 'editor-page rule-editor' },
    h('div', { className: 'editor-head' }, h('div', { className: 'flex-grow-1' }, h('label', { className: 'form-label', htmlFor: 'rule-title', textContent: slug ? 'Title' : 'Title of the new rule' }), title), readingButton(() => links({ steps: state.steps, blocks: state.blocks }).length), button('Propose…', 'btn-success btn-lg', send)),
    area,
    h('div', { className: 'mt-4' }, text.el),
    h('div', { className: 'mt-4' }, h('label', { className: 'form-label', htmlFor: 'rule-tags', textContent: 'Tags, separated by commas' }), tags), h('div', { className: 'mt-3' }, where.el),
    h('div', { className: 'mt-3' }, h('div', { className: 'form-check form-switch' }, def, h('label', { className: 'form-check-label', htmlFor: 'rule-def', textContent: 'This is a definition' })), h('div', { className: 'form-text', textContent: 'A definition says what its title means, such as “$i$ is a left identity on $X$”. It has no proof, and other rules can include it as a hypothesis.' })),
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
    try { rule = validateRule({ title: title.value, description: text.get('about'), proof: text.get('proof'), tags: splitTags(tags.value), citations: cites.get(), ...(where.value.trim() && { where: parseWhere(where.value) }), ...(adj.checked && { adjunction: true }), ...(def.checked && { definition: true }), ...(state.blocks && { blocks: state.blocks }), ...(state.joins && { joins: state.joins }), ...(state.not && { not: state.not }), steps: state.steps });
      const wrong = mismatch(rule, ruleNamed, slug);
      if (wrong) throw new Error(wrong); } catch (e) { say(e.message); if (!title.value.trim()) title.focus(); return; }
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
