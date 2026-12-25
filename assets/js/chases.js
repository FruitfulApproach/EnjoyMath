import { siteFetch } from './source.js';
import { reroute } from './nav.js';
// Diagram chases: the listing, the carousel of proof steps, and the prover.
import { h, propose, noteField, noteValue, repoUrl } from './propose.js';
import { icon } from './icons.js';
import { badges, category, functor, tex, withMath } from './badges.js';
import { roomy } from './draw.js';
import { actions, copyDiagram, functorsFor, lookAtClipboard, nameIn, usedUp } from './actions.js';
import { offerCategories, openQuiver, resumeQuiver, getJson, thumb } from './quiver.js';
import { renderInto } from './render.js';
import { markdownEditor } from './mdeditor.js';
import { slugify } from './format.js';
import { SLUG, named, phrase } from './categories.js';
import { tagRow } from './tagging.js';
import { citationList, citationSection, loadBib } from './citations.js';
import { carryExact, places } from './exact.js';
import { editExact } from './exactness.js';
import { lazy } from './lazy.js';
import { remarkSlot } from './remarks.js';
import { folded, knowRules, ruleTypes } from './rules.js';
import { horn, plainTitle } from './blocks.js';
import { instances } from './adjunctions.js';
import { ownRemark } from './own.js';
import { commentButton } from './comments.js';
import { MOST, setStepsShown, stepsShown } from './settings.js';
import { blobSha } from './blob.js';
import { credit, creditsOf, nameOf } from './credits.js';
import { glue, pathTex, seam } from './glue.js';
import { blockRule, givable, canSwap, check, consequences, follows as partOf, placed, freshName, functorImage, lettersIn, matches, redirect, same, settle, summary, swapped, usable, validateChase } from './chase.js';

const button = (text, cls, onclick) => h('button', { type: 'button', className: `btn ${cls}`, textContent: text, onclick });
const link = (href, text) => h('a', { href }, String(text).includes('$') ? withMath(text) : String(text));
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const inline = (md) => { const d = h('div', { className: 'prose hint-text' }); renderInto(d, md); return d; };
const implies = () => h('div', { className: 'implies', role: 'img', ariaLabel: 'implies' }, h('span', { className: 'go-right' }, tex('\\Longrightarrow')), h('span', { className: 'go-down' }, tex('\\Big\\Downarrow')));
const pic = (s, width) => h('div', { className: 'match-pic' }, roomy(s.diagram, width, s.commutes));

let rules = [];
const loadRules = async () => { const [own, adjs] = await Promise.all([knowRules(), getJson('adj_db/index.json')]); rules = [...(own ?? []), ...instances(own ?? [], adjs ?? [], functor)]; };
const ruleHref = (slug) => (slug.includes('@') ? `#/adjunctions/${slug.split('@')[1]}` : `#/rules/${slug}`);
const ruleOf = (slug) => rules.find((r) => r.slug === slug);
/** What a proof is a proof of: the rule, or the rule in one category. */
const aimOf = (chase) => { const t = theoremOf(chase.rule); return placed(t, chase.in, category); };
const verdicts = (steps, theorem) => check(steps, theorem, ruleOf, category, functor);
const theoremOf = (slug) => { const r = SLUG.test(slug ?? '') && ruleOf(slug); if (!r) throw new Error('404'); return r; };

/* ---- popularity: thumbs-up on the GitHub issue a proof came from ---- */
let votes = null;
async function loadVotes() {
  if (votes || !repoUrl) return votes;
  const KEY = 'quiverdc.votes';
  try { const kept = JSON.parse(sessionStorage.getItem(KEY)); if (Date.now() - kept.at < 6e5) return (votes = new Map(kept.votes)); } catch { /* ask again */ }
  try {
    const found = new Map(), api = repoUrl.replace('https://github.com/', 'https://api.github.com/repos/');
    for (let page = 1; page <= 5; page++) {
      const r = await fetch(`${api}/issues?labels=chase&state=all&per_page=100&page=${page}`, { headers: { accept: 'application/vnd.github+json' } });
      if (!r.ok) return null;
      const list = await r.json();
      for (const i of list) found.set(i.number, i.reactions?.['+1'] ?? 0);
      if (list.length < 100) break;
    }
    votes = found;
    try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), votes: [...found] })); } catch { /* fine */ }
  } catch { /* GitHub can't be reached: no counts */ }
  return votes;
}
const pathOf = (c) => `chase_db/${c.rule}/${c.slug}.json`;
const origin = (c) => creditsOf(pathOf(c)).find((x) => !x.edit);
const votesFor = (c) => votes?.get(origin(c)?.issue) ?? null;
function voteLink(c) {
  const issue = origin(c)?.issue;
  if (!issue || !repoUrl) return null;
  const n = votesFor(c);
  return h('a', { className: 'btn btn-sm btn-outline-primary', href: `${repoUrl}/issues/${issue}`, target: '_blank', rel: 'noopener', title: 'Add a 👍 to the proposal on GitHub', textContent: n ? `👍 ${n}` : '👍 Vote' });
}

/* ---- avatars ---- */
/** First and last diagram where two fit, otherwise the last one alone. */
export const chaseAvatar = (first, last, alone = false) => h('div', { className: 'chase-avatar' },
  alone ? null : h('div', { className: 'avatar-first' }, pic(first, 230)), alone ? null : h('div', { className: 'avatar-arrow', role: 'img', ariaLabel: 'leads to' }, tex('\\Longrightarrow')), h('div', { className: 'avatar-last' }, pic(last, 230)));

const state = (s) => h('span', { className: `cd-badge ${!s.finished ? 'is-omitted' : s.premises ? 'is-not' : s.hand ? 'is-commutes' : 'is-checked'}`, textContent: `${!s.finished ? 'Unfinished' : s.premises ? `Finished, assuming ${many(s.premises, 'extra premise')}` : s.hand ? `Finished, ${many(s.hand, 'exercise')}` : 'Finished, every step checked'}` });
const where = (c) => (c.in ? h('span', { className: 'cd-badge is-category' }, 'With elements, in ', tex(category(c.in).name)) : null);

/* ---- listing ---- */
const newest = (a, b) => (origin(b)?.date ?? '').localeCompare(origin(a)?.date ?? '') || (origin(b)?.issue ?? 0) - (origin(a)?.issue ?? 0);
const SORTS = {
  popular: ['Most popular', (a, b) => (votesFor(b) ?? -1) - (votesFor(a) ?? -1)],
  short: ['Fewest steps', (a, b) => a.length - b.length],
  long: ['Most steps', (a, b) => b.length - a.length],
  new: ['Newest', newest],
  checked: ['Fewest exercises left', (a, b) => b.finished - a.finished || !!a.premises - !!b.premises || a.hand + a.needs - b.hand - b.needs],
  rules: ['Fewest rules used', (a, b) => a.rules.length - b.rules.length],
  small: ['Smallest diagrams', (a, b) => a.largest - b.largest],
  author: ['Author', (a, b) => (nameOf(origin(a)) ?? '~').localeCompare(nameOf(origin(b)) ?? '~')],
  name: ['Name', (a, b) => a.title.localeCompare(b.title)],
};
let sorting = 'popular', finishedOnly = false;

function chaseList(all, { theorem = true } = {}) {
  const box = h('div', { className: 'chase-list' });
  const row = (c) => lazy(h('article', { className: 'chase-card' }), () => rowParts(c));
  const rowParts = (c) => [...h('div', {},
    h('a', { className: 'avatar-link', href: `#/chases/${c.rule}/${c.slug}`, ariaLabel: c.title, tabIndex: -1 }, chaseAvatar(c.first, c.last, c.length === 1)),
    h('div', { className: 'chase-about' }, h('h3', {}, link(`#/chases/${c.rule}/${c.slug}`, c.title)),
      credit(pathOf(c)), theorem ? h('p', {}, 'Proves ', link(`#/rules/${c.rule}`, ruleOf(c.rule)?.title ?? c.rule)) : null,
      h('p', { className: 'quiet', textContent: [many(c.length, 'step'), many(c.rules.length, 'rule') + ' used', origin(c)?.date && new Date(`${origin(c).date}T12:00`).toLocaleDateString('en', { dateStyle: 'medium' })].filter(Boolean).join(' · ') }),
      h('div', { className: 'chase-foot' }, state(c), where(c), tagRow(c.tags), voteLink(c), teachButton(async () => (await load(c.rule, c.slug)).chase, 'btn-sm btn-outline-primary')))).childNodes];
  const draw = () => {
    const list = all.filter((c) => !finishedOnly || (c.finished && !c.premises)).sort((a, b) => SORTS[sorting][1](a, b) || newest(a, b) || a.title.localeCompare(b.title));
    box.replaceChildren(...(list.length ? list.map(row) : [h('p', { textContent: 'No finished proofs yet.' })]));
  };
  const sort = h('select', { className: 'form-select', id: 'chase-sort', onchange: () => { sorting = sort.value; draw(); } }, ...Object.entries(SORTS).map(([value, [text]]) => h('option', { value, textContent: text, selected: value === sorting })));
  const only = h('input', { type: 'checkbox', className: 'form-check-input', id: 'chase-only', checked: finishedOnly, onchange: () => { finishedOnly = only.checked; draw(); } });
  draw();
  loadVotes().then((v) => { if (v) draw(); });
  return h('div', {}, all.length > 1 ? h('div', { className: 'chase-bar' }, h('label', { htmlFor: 'chase-sort', textContent: 'Sort by' }), sort, h('div', { className: 'form-check' }, only, h('label', { className: 'form-check-label', htmlFor: 'chase-only', textContent: 'Finished only' }))) : null, box);
}

export async function chasesView(main, slug = '') {
  await loadRules();
  const theorem = slug ? theoremOf(slug) : null;
  const all = ((await getJson('chase_db/index.json')) ?? []).filter((c) => !slug || c.rule === slug);
  main.replaceChildren(h('header', { className: 'page-head' },
    h('div', {}, theorem ? h('p', { className: 'quiet' }, link('#/chases', 'Diagram chases')) : null, h('h1', { textContent: theorem ? `Proofs of “${theorem.title}”` : 'Diagram chases' }),
      theorem ? null : h('p', { textContent: 'Proofs of diagram rules, one diagram at a time. A rule can have as many as people care to write.' })),
    h('div', { className: 'page-acts' }, theorem ? h('a', { className: 'btn btn-primary', href: `#/prove/${slug}`, textContent: 'Prove it' }) : null)),
  all.length ? chaseList(all, { theorem: !theorem }) : h('p', { textContent: theorem ? 'Nobody has proved this by diagram chase yet.' : 'No diagram chases yet. Pick a rule below and start one.' }),
  ...(theorem ? [] : [h('section', { className: 'fct-part' }, h('h2', { textContent: 'Prove a rule' }), h('ul', { className: 'prove-list' }, ...rules.filter((r) => !r.definition && !r.blocks && horn(r)).map((r) => h('li', {}, link(`#/prove/${r.slug}`, r.title), h('span', { className: 'quiet', textContent: r.chases ? many(r.chases, 'finished proof') : 'no finished proof yet' })))))]));
}

/** How many finished chases a rule has, once the rules are loaded. */
export const finishedFor = (slug) => ruleOf(slug)?.chases;
export const withElements = (slug) => ruleOf(slug)?.elements;

/** For a rule's own page. */
export async function chaseSection(slug) {
  await loadRules();
  const all = ((await getJson('chase_db/index.json')) ?? []).filter((c) => c.rule === slug);
  return h('section', { className: 'rule-proof' }, h('div', { className: 'proof-head' }, h('h2', { textContent: 'Diagram chases' }),
    h('a', { className: 'btn btn-primary btn-sm', href: `#/prove/${slug}`, textContent: 'Prove it by diagram chase' }), all.length > 1 ? link(`#/chases/${slug}`, 'Listing page') : null),
  all.length ? chaseList(all, { theorem: false }) : h('p', { textContent: 'Nobody has proved this by diagram chase yet.' }));
}

/** Proofs with a tag of their own, for the page of that tag. */
export async function chasesTagged(tag) {
  await loadRules();
  const all = ((await getJson('chase_db/index.json')) ?? []).filter((c) => c.tags?.includes(tag));
  return all.length ? chaseList(all) : null;
}

/* ---- why a step holds ---- */
const ruleLink = (slug, named = null) => h('a', { href: ruleHref(slug), target: '_blank', rel: 'noopener' }, withMath(named ?? ruleOf(slug)?.title ?? slug));
const stepName = (k) => `step ${k + 1}`;
function reason(s, v, steps, long = false) {
  const rest = v.trimmed ? ' Parts are left out.' : '';
  const p = (...x) => h('p', { className: 'why' }, ...x), used = long && s.by?.with ? Object.entries(s.by.with).filter(([a, b]) => a !== b) : [];
  switch (v.is) {
    case 'given': return p(h('b', { textContent: v.trimmed ? 'Part of a given diagram.' : 'Given.' }));
    case 'part': return v.hyp ? p(h('b', { textContent: 'Shown ' }), `by step ${v.step + 1}. Needed by `, ruleLink(v.rule, v.named), '.') : p(h('b', { textContent: `Part of step ${v.step + 1}.` }));
    case 'rule': return h('div', {}, p(h('b', { textContent: 'By ' }), ruleLink(v.rule, v.named), `, from step ${v.step + 1}.${rest}`), used.length ? h('p', { className: 'bindings' }, 'With ', ...used.map(([a, b]) => h('span', {}, tex(`${a} := ${b}`)))) : null);
    case 'premise': if (!v.rule) return p(h('b', { textContent: 'Extra premise. ' }), 'Assumed by the author.'); return p(h('b', { textContent: 'Extra premise. ' }), 'Assumed, because ', ruleLink(v.rule, v.named), ' needs it.');
    case 'need': return p(h('b', { textContent: s.by?.as === 'goal' ? 'Goal. ' : 'Still to show. ' }), v.why ? inline(v.why) : '', v.why ? '' : ['Needed by ', ruleLink(v.rule, v.named), '.'].reduce((a, x) => (a.append(x), a), h('span')));
    case 'chase': { const at = v.uses.map((k) => k + 1); return p(h('b', { textContent: 'By chasing ' }), at.length === 1 ? `step ${at[0]}.` : `steps ${at.slice(0, -1).join(', ')} and ${at.at(-1)}.`); }
    case 'functor': return p(h('b', { textContent: 'Image ' }), 'of ', stepName(v.step), ' under ', h('a', { href: `#/functors/${v.functor}`, target: '_blank', rel: 'noopener', textContent: functor(v.functor)?.name ?? v.functor }), `.${rest}`);
    case 'glue': { const [a, b] = v.steps.map((k) => steps[k]), at = seam(a, b, s.by.side); return p(h('b', { textContent: 'Glued ' }), `from steps ${v.steps[0] + 1} and ${v.steps[1] + 1} along `, tex(pathTex(a.diagram, at.a)), `.${rest}`); }
    default: return p(h('b', { textContent: 'Exercise: ' }), v.step === undefined ? 'why does this follow?' : `why does this follow from step ${v.step + 1}?`, v.why ? inline(v.why) : '');
  }
}

const OF = { mono: ['injective', (l) => ['Every such ', l, ' is ', '0', ', so the arrow is injective.']], epi: ['', (l) => ['Every ', l, ' is hit, so the arrow is surjective.']], exact: ['', (l) => ['Every such ', l, ' comes from the object before, so the row is exact.']], equal: ['', (l) => ['The two sides agree on every ', l, ', so they are equal.']] };
/** What a step says about elements, in words. */
function saying(v, s) {
  const m = (x) => tex(x), line = (...k) => h('p', { className: 'takes' }, ...k);
  if (v.told) return h('div', {}, ...v.told.map(({ kind, letter }) => line(...OF[kind][1](m(letter)))));
  if (!v.says) return null;
  return h('div', {}, ...v.says.map((x) => (x.take ? line('Let ', m(`${x.take} \\in ${x.name}`), ...(x.with.length ? [' with ', ...x.with.flatMap((w, k) => [k ? ' and ' : '', m(w)])] : []), '.')
    : x.define ? line('Put ', m(x.text), '.')
      : x.epi ? line(m(x.epi), ' is surjective, so there is ', m(`${x.lift} \\in ${x.name}`), ' with ', m(x.text), '.')
        : x.exact ? line('The row is exact at ', m(x.at), ' and ', m(x.exact), ' sends ', m(x.of), ' to ', m('0'), ', so there is ', m(`${x.lift} \\in ${x.name}`), ' with ', m(x.text), '.')
          : x.inject ? line(m(x.inject), ' is injective, so ', m(x.text), '.') : line('Follow the arrows: ', m(x.text), '.'))));
}

/* ---- the proof as a carousel ---- */
/** Works for stored proofs and for proposals nobody has approved yet. */
export function carousel(chase, theorem, slug = null) {
  const vs = verdicts(chase.steps, theorem), id = `chase-${Math.random().toString(36).slice(2, 8)}`, n = chase.steps.length;
  let shown = stepsShown();
  let start = 0, cols = 1;
  const pics = chase.steps.map((s) => roomy(s.diagram, Infinity, s.commutes));
  const slides = chase.steps.map((s, i) => h('div', { className: 'stage-step', role: 'group', ariaLabel: `Step ${i + 1} of ${n}` },
    h('div', { className: 'stage-pic' }, pics[i], actions(s.diagram, s, { home: slug && vs[i].is !== 'need' ? { chase: [chase.rule, slug], step: i } : null })),
    h('div', { className: `stage-text is-${vs[i].is}` }, h('div', { className: 'stage-line' }, h('h2', { textContent: `Step ${i + 1} of ${n}` }), badges(s, { q: s.diagram })), vs[i].is === 'part' && vs[i].says ? null : reason(s, vs[i], chase.steps, true), s.by?.note ? h('details', { className: 'hint' }, h('summary', { textContent: 'Hint' }), inline(s.by.note)) : null, vs[i].takes ? h('p', { className: 'takes' }, 'Let ', ...vs[i].takes.flatMap((x, k) => [k ? ', ' : '', tex(x)]), '.') : null, saying(vs[i], chase.steps[i]), slug ? remarkSlot(`chase_db/${chase.rule}/${slug}.json`, { at: i + 1, name: `step ${i + 1}` }) : null)));
  const strip = chase.steps.map((s, i) => h('button', { type: 'button', className: `film is-${vs[i].is}`, ariaLabel: `Go to step ${i + 1}`, onclick: () => { if (slides[i].hidden) show(i < start ? i : i - shown + 1); } }, thumb(s.diagram, s.commutes), h('span', { textContent: i + 1 })));
  const nav = (by, label, glyph) => h('button', { type: 'button', className: 'stage-nav', ariaLabel: label, title: label, innerHTML: icon(glyph), onclick: () => show(start + by) });
  const back = nav(-1, 'Previous step', 'before'), next = nav(1, 'Next step', 'after');
  const box = h('div', { className: 'stage-track', id, tabIndex: 0, role: 'group', ariaLabel: 'Proof steps' }, ...slides);
  const range = h('span', { className: 'quiet', role: 'status' });
  const pick = h('select', { className: 'form-select form-select-sm', id: `${id}-shown` }, ...Array.from({ length: MOST }, (_, k) => h('option', { value: k + 1, textContent: k + 1, selected: k + 1 === shown })));
  pick.onchange = () => setStepsShown(Number(pick.value));
  // The same setting is in the gear menu.
  const follow = () => {
    if (!box.isConnected) { removeEventListener('stepsshown', follow); return; }
    shown = stepsShown(); pick.value = shown; show(start);
  };
  addEventListener('stepsshown', follow);

  /** Each diagram is sized to the column it is in. */
  function fit() {
    const width = box.clientWidth;
    if (!width) return;
    const on = Math.min(shown, n), most = width < 560 ? 1 : width < 900 ? 2 : width < 1250 ? 3 : 4;
    cols = on === 4 && most === 3 ? 2 : Math.min(on, most);
    box.style.setProperty('--cols', cols);
    box.classList.toggle('is-many', on > 1);
    const room = width / cols - (on > 1 ? 32 : 56), tall = on > 1 ? 260 : 380;
    for (const d of pics.slice(start, start + on)) {
      const inner = d.firstChild.style, w = parseFloat(inner.width) + (parseFloat(d.style.paddingLeft) || 0) + (parseFloat(d.style.paddingRight) || 0), t = parseFloat(inner.height);
      d.style.zoom = Math.max(0.45, Math.min(cols > 1 ? 1.25 : 1.7, room / (w * 1.1), tall / t));
    }
  }
  /** Shows the steps from `from` on, staying inside the proof. */
  function show(from) {
    const on = Math.min(shown, n);
    start = Math.max(0, Math.min(from, n - on));
    const seen = (k) => k >= start && k < start + on;
    slides.forEach((x, k) => { x.hidden = !seen(k); });
    strip.forEach((b, k) => { b.classList.toggle('is-on', seen(k)); seen(k) ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    back.disabled = start === 0; next.disabled = start === n - on;
    range.textContent = on === n ? `All ${many(n, 'step')} shown` : on === 1 ? `Step ${start + 1} of ${n}` : `Steps ${start + 1}–${start + on} of ${n}`;
    fit();
    const first = strip[start], last = strip[start + on - 1], row = first.parentElement;
    if (row) row.scrollLeft = (first.offsetLeft + last.offsetLeft + last.clientWidth) / 2 - row.clientWidth / 2;
  }
  box.addEventListener('keydown', (e) => {
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (by && !e.target.closest('input, textarea, select')) { e.preventDefault(); show(start + by); }
  });
  let touch = null;
  box.addEventListener('touchstart', (e) => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (!touch) return;
    const x = e.changedTouches[0].clientX - touch[0], y = e.changedTouches[0].clientY - touch[1];
    if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) show(start + (x < 0 ? 1 : -1));
  }, { passive: true });
  const bar = n > 1 ? h('div', { className: 'stage-bar' }, h('label', { htmlFor: `${id}-shown`, textContent: 'Steps shown at once' }), pick, range) : null;
  const el = h('section', { className: 'chase-stage' }, bar, h('div', { className: 'stage-row' }, back, box, next), n > 1 ? h('div', { className: 'film-strip' }, ...strip) : null);
  show(0);
  let width = 0;
  new ResizeObserver(([entry]) => { const w = Math.round(entry.contentRect.width); if (w !== width) { width = w; show(start); } }).observe(box);
  return el;
}
/** A theorem with hypotheses that are rules shows each as one card. */
const statement = (theorem) => (theorem.blocks || theorem.joins || theorem.not ? folded(theorem, null, true) : flatStatement(theorem));
const and = () => h('div', { className: 'implies is-and', role: 'img', ariaLabel: 'and' }, tex('\\wedge'));
const flatStatement = (theorem) => h('div', { className: 'chain is-small' }, ...theorem.steps.map((s, i) => h('div', { className: 'link' }, !i ? null : i === theorem.steps.length - 1 ? implies() : and(), h('figure', { className: 'step' }, h('div', { className: 'pic-wrap' }, pic(s, 190), actions(s.diagram, s, { pathsOnly: true })), h('figcaption', {}, h('span', { className: 'step-name' }, tex(`J_{${i + 1}}`)), badges(s, { short: true, link: false, q: s.diagram }))))));

async function load(rule, slug) {
  if (!SLUG.test(rule) || !SLUG.test(slug)) throw new Error('404');
  const r = await siteFetch(`chase_db/${rule}/${slug}.json`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('404');
  const text = (await r.text()).replace(/\r\n?/g, '\n');
  return { text, chase: validateChase(JSON.parse(text)) };
}

/**
 * One step of a stored proof, for editing it in place under the prover's rules: a hypothesis may change freely,
 * and becomes an extra premise if it says more than the theorem gives; anything derived may only lose parts.
 */
export async function stepHome(rule, slug, at, seen) {
  await loadRules();
  const { text, chase } = await load(rule, slug), theorem = theoremOf(rule), vs = verdicts(chase.steps, theorem);
  const i = at ?? chase.steps.findIndex((s) => JSON.stringify(s.diagram) === JSON.stringify(seen)), s = chase.steps[i];
  if (!s) throw new Error('That diagram has changed since the list was made.');
  if (vs[i].is === 'need') throw new Error('This step is a goal that comes from a rule. Open the proof in the prover to change it.');
  const free = ['given', 'premise'].includes(vs[i].is);
  const unchecked = (list) => list.filter((v) => ['hand', 'need'].includes(v.is)).length;
  return { text, path: `chase_db/${rule}/${slug}.json`, title: chase.title, i, s, removeOnly: free ? null : `Step ${i + 1}: move or remove`, apply(q, m) {
    const { exact: _, name: __, ...rest } = s, exact = carryExact(s, q), claims = exact ? { exact } : {};
    let step = { ...named(m), ...rest, diagram: q, ...claims };
    if (free) {
      step = { ...step, commutes: m.commutes, category: m.category };
      const { given, note } = s.by ?? {}, known = given !== undefined && partOf(step, theorem.steps[given]);
      step.by = { ...(known ? { given } : { as: 'premise' }), ...(note && { note }) };
    } else if (!partOf(step, s)) return 'This step has to follow from the ones before it, so you can only remove things here.';
    let next;
    try { next = validateChase({ ...chase, steps: chase.steps.map((x, k) => (k === i ? step : x)) }); } catch (e) { return e.message; }
    const after = verdicts(next.steps, theorem), more = unchecked(after) - unchecked(vs), warning = [step.by?.as === 'premise' && vs[i].is === 'given' ? 'This step now says something the theorem does not give, so it becomes an extra premise.' : '', more > 0 ? `${many(more, 'step')} could no longer be checked after this change.` : ''].filter(Boolean).join(' ');
    return { step: next.steps[i], chase: next, warning };
  } };
}

export async function chaseView(main, rule, slug) {
  await Promise.all([loadRules(), loadBib()]);
  const { chase } = await load(rule, slug), theorem = aimOf(chase), path = `chase_db/${rule}/${slug}.json`, vote = h('span');
  const vs = verdicts(chase.steps, theorem), extra = chase.steps.map((s, i) => ({ s, i })).filter(({ i }) => vs[i].is === 'premise');
  main.replaceChildren(h('header', { className: 'page-head' }, h('div', {}, h('p', { className: 'quiet' }, link('#/chases', 'Diagram chases'), ' / ', link(`#/chases/${rule}`, theorem.title)), h('h1', { textContent: chase.title }), credit(path)),
    h('div', { className: 'page-acts' }, teachButton(() => chase), vote, commentButton({ path, name: chase.title }, () => chase.steps.map((s, i) => ({ label: `Step ${i + 1}`, q: s.diagram, meta: s }))), h('a', { className: 'btn btn-outline-primary', href: `#/prove/${rule}/${slug}`, textContent: 'Open in prover' }),
      button('Delete…', 'btn-outline-danger', () => propose({ title: `Delete “${chase.title}”?`, body: [noteField('Why should it go? (optional)')], build: () => ({ meta: { action: 'delete-chase', path, name: chase.title }, note: noteValue() }) })))),
  h('div', { className: 'badge-line mb-3' }, state(summary(chase, theorem, ruleOf, category, functor)), where(chase), tagRow(chase.tags, { path, name: chase.title })), chase.in ? h('p', { className: 'quiet' }, 'This proves the rule in ', h('a', { href: `#/categories/${chase.in}` }, tex(category(chase.in).name)), ' only, by ', link('#/read/remarks/concrete-categories', 'chasing elements'), '.') : '', ruleTypes(theorem) ?? '', ownRemark(path, chase.description, { working: path }) ?? '', carousel(chase, theorem, slug),
  remarkSlot(path, { name: chase.title, loose: true, placed: chase.steps.map((_, i) => String(i + 1)), part: 'step' }),
  h('section', { className: 'fct-part' }, h('h2', {}, 'What it proves: ', link(`#/rules/${rule}`, theorem.title)), statement(theorem),
    extra.length ? h('div', { className: 'mt-4' }, h('h3', { className: 'extra-head', textContent: `Under ${many(extra.length, 'extra premise')}` }), h('div', { className: 'chain is-small' }, ...extra.map(({ s, i }) => h('figure', { className: 'step' }, pic(s, 190), h('figcaption', {}, `Step ${i + 1}`))))) : null),
  citationSection(chase.citations, path, chase.title));
  document.title = `${chase.title} · QuiverDC`;
  loadVotes().then(() => { const v = voteLink({ rule, slug }); if (v) { v.classList.remove('btn-sm'); vote.replaceWith(v); } });
}

/* ---- the prover ---- */
/** A copy with some cells coloured green, to show where a rule applies. */
function lit(q, cells) {
  const GREEN = [120, 75, 33, 1];
  return [q[0], q[1], ...q.slice(2).map((c, i) => {
    if (!cells.has(i)) return c;
    if (i < q[1]) return c[2] ? [c[0], c[1], c[2], GREEN] : c;
    const o = c.find((x) => x && typeof x === 'object' && !Array.isArray(x)) ?? {};
    return [c[0], c[1], typeof c[2] === 'string' ? c[2] : '', typeof c[3] === 'number' ? c[3] : 0, { ...o, colour: GREEN }];
  })];
}

/** A rule about abelian categories can be proved for modules, and then with elements. */
function elementsSwitch(rule, chosen) {
  const t = theoremOf(rule), into = placed(t, 'r-mod', category), able = t.steps.every((s) => s.category !== 'r-mod') && into.steps.every((s) => s.category === 'r-mod');
  return !able || t.adjunction ? null : h('p', { className: 'quiet' }, ...(chosen ? ['You are proving it in ', tex(category(chosen).name), ', where you can take elements. ', link(`#/prove/${rule}`, 'Prove it in general instead')] : ['Would you rather chase elements? ', h('a', { href: `#/prove/${rule}@r-mod` }, 'Prove it for left ', tex('R'), '-modules')]));
}
/** The prover that is open, for lessons (teach.js). */
let boardNow = null;
export const board = () => boardNow;
export { same };
export const pictureOf = (s, width) => roomy(s.diagram, width, s.commutes);
/** Why step k of a proof holds, in words. */
export function reasonFor(steps, k, aim) { const v = verdicts(steps, aim)[k]; return h('div', {}, v.is === 'part' && v.says ? null : reason(steps[k], v, steps), v.takes ? h('p', { className: 'takes' }, 'Let ', ...v.takes.flatMap((x, i) => [i ? ', ' : '', tex(x)]), '.') : null, saying(v, steps[k])); }
/** The button that starts a lesson. */
const teachButton = (get, cls = 'btn-info') => button('Teach me this proof', cls, async () => { const [{ teach }, chase] = await Promise.all([import('./teach.js'), get()]); teach(chase, aimOf(chase)); });

/** #/prove/rule, #/prove/rule@category for a proof in one category, #/prove/rule/slug for a proof there is. */
export async function prover(main, what, slug = null) {
  await loadRules();
  const [rule, chosen] = what.split('@'), saved = slug ? await load(rule, slug) : null, where0 = saved ? saved.chase.in : chosen, theorem = placed(theoremOf(rule), where0, category), key = `quiverdc.chase:${rule}/${slug ?? 'new'}${chosen ? `@${chosen}` : ''}`;
  if (chosen && !category(chosen).concrete) throw new Error('404');
  const last = theorem.steps.length - 1, given = (k) => ({ ...theorem.steps[k], by: { given: k } });
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(key)); if (draft) validateDraft(draft); } catch { draft = null; }
  function validateDraft(d) { if (d.steps.length) validateChase({ rule, title: 'x', steps: d.steps }); }
  const now = draft ?? { title: saved?.chase.title ?? `Proof of ${theorem.title}`, description: saved?.chase.description ?? '', steps: saved?.chase.steps ?? theorem.steps.slice(0, last).map((_, k) => k).filter((k) => givable(theorem, k)).map(given), base: saved && await blobSha(saved.text) };
  const past = [];
  let selected = now.steps.length - 1, panelAt = null;
  const stated = statement(theorem);

  const title = h('input', { id: 'chase-title', className: 'form-control form-control-lg', value: now.title, maxLength: 120, autocomplete: 'off', oninput: () => keep() });
  const text = markdownEditor({ docs: [{ key: 'about', label: 'Remark', text: now.description, note: 'Optional. Say what the idea of the proof is.' }], onChange: () => keep() });
  const cites = citationList(now.citations ?? saved?.chase.citations, () => keep());
  const status = h('span', { className: 'quiet', role: 'status', textContent: draft ? 'Your unsent draft, restored.' : '' });
  const undo = button('Undo', 'btn-outline-primary', () => { now.steps = past.pop(); selected = now.steps.length - 1; keep(); show(); say('Undone.'); });
  const area = h('div', { className: 'sequence' }), goal = h('div', { className: 'goal' }), goalList = h('div', { className: 'goal-list' });
  const say = (m) => { status.textContent = m; };
  function keep() { now.title = title.value; now.description = text.get('about'); now.citations = cites.get(); try { localStorage.setItem(key, JSON.stringify(now)); status.textContent = 'Draft saved in this browser.'; } catch { status.textContent = 'This browser won’t save drafts.'; } }

  /** Every change to the sequence goes through here, so references to other steps stay right. */
  function change(at, remove, add, message) {
    past.push(now.steps); if (past.length > 50) past.shift();
    const shift = add.length - remove, moved = (from) => (from < at ? from : from < at + remove ? (remove === 1 && add.length === 1 ? at : null) : from + shift);
    now.steps = [...now.steps.slice(0, at), ...add, ...now.steps.slice(at + remove).map((s) => redirect(s, moved))];
    selected = add.length ? at + add.length - 1 : Math.min(at, now.steps.length - 1);
    const done = tidyUp();
    keep(); show(); if (message || done) say([message, done].filter(Boolean).join(' '));
    area.querySelectorAll('.step')[selected]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  /** Goals that the steps now prove, wherever the proof was written. */
  function tidyUp() {
    const { steps, order, proved } = settle(now.steps, theorem, ruleOf, category, functor);
    if (!proved.length) return '';
    now.steps = steps; selected = order.indexOf(selected);
    return `This proves step ${proved.map((k) => k + 1).join(', ')}, so its proof now stands before it.`;
  }
  /** A hypothesis that a rule brought along: assume it, or make it something to prove. */
  function choose(i, as) {
    past.push(now.steps);
    now.steps = now.steps.map((s, k) => (k === i ? { ...s, by: { ...s.by, as } } : s));
    selected = i;
    const done = tidyUp();
    keep(); show(); say(done || (as === 'premise' ? `Step ${i + 1} is now an extra premise. The proof holds only where it does.` : `Step ${i + 1} is now a goal. Prove it from diagrams that don’t depend on it, in any order.`));
  }
  function obligation(s, i, v) {
    if (!v.hyp || v.is === 'part') return null;
    const b = (label, title, onclick) => h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: label, title, ariaLabel: `${title}, step ${i + 1}`, onclick });
    const barred = theorem.steps[last].category === s.category && check([{ ...s, by: {} }, { ...theorem.steps[last], by: {} }], theorem, ruleOf, category)[1].is === 'part';
    return h('div', { className: 'obligation' },
      v.is === 'premise' || barred ? null : b('+ Premise', 'Assume it as an extra premise', () => choose(i, 'premise')),
      s.by.as === 'goal' ? b('Draw a step towards it', 'Draw a step just before it', () => draw(i, now.steps[i - 1])) : b('+ Goal', 'Make it a goal to prove', () => choose(i, 'goal')));
  }

  // A step drawn by hand follows from the one it was drawn from, or else from the one before it.
  const drawn = (q, m, from, note) => ({ ...named(m), diagram: q, commutes: m.commutes, category: m.category, ...claimed(q, now.steps[from]), by: { ...(from >= 0 && { from }), ...(note && { note }) } });
  const claimed = (q, old) => { const exact = carryExact(old, q); return exact ? { exact } : {}; };
  // If it proves an open goal, that goal and what follows from it can't be the reason.
  const basis = (at, q, m) => {
    const vs = verdicts(now.steps, theorem), g = now.steps.findIndex((s, i) => i < at && vs[i].hyp && vs[i].is === 'need' && check([{ diagram: q, commutes: m.commutes, category: m.category }, { ...s, by: {} }], theorem, ruleOf, category)[1].is === 'part');
    return g < 0 ? at - 1 : g - 1;
  };
  const put = ({ at, replace }, q, m) => (replace ? assume(at, q, m) : change(at, 0, [drawn(q, m, basis(at, q, m))], `Added step ${at + 1}.`));
  const draw = (at, from = null) => { const place = { at, replace: false }; openQuiver({ ...(from && { diagram: from.diagram, meta: from }), place, insert: (q, m) => put(place, q, m) }); };

  /** Hypotheses are the author's to change. One that says more than the theorem gives becomes an extra premise. */
  function edit(i) { const s = now.steps[i], place = { at: i, replace: true }; openQuiver({ diagram: s.diagram, meta: s, place, insert: (q, m) => put(place, q, m) }); }
  function assume(i, q, m) {
    const { given, note } = now.steps[i].by ?? {}, next = { ...named(m), diagram: q, commutes: m.commutes, category: m.category, ...claimed(q, now.steps[i]) }, known = given !== undefined && partOf(next, theorem.steps[given]);
    change(i, 1, [{ ...next, by: { ...(known ? { given } : { as: 'premise' }), ...(note && { note }) } }], known ? `Step ${i + 1} changed.` : `Step ${i + 1} now says something the theorem does not give, so it is an extra premise.`);
  }
  /** Everything else can only lose parts, so it still holds for the same reason. */
  function trim(i) {
    const s = now.steps[i];
    openQuiver({ diagram: s.diagram, meta: s, removeOnly: `Step ${i + 1}: move or remove`, insert: (q) => {
      const { exact: _, ...rest } = s, next = { ...rest, diagram: q, ...claimed(q, s) };
      if (!partOf(next, s)) say('That would add something, so nothing was changed.');
      else if (JSON.stringify(q) !== JSON.stringify(s.diagram)) change(i, 1, [next], partOf(s, next) ? `Rearranged step ${i + 1}.` : `Removed parts of step ${i + 1}.`);
    } });
  }

  boardNow = {
    steps: () => now.steps, rule: ruleOf, panelAt: () => panelAt,
    add: (s) => change(now.steps.length, 0, [s], `Added step ${now.steps.length + 1}.`),
    redraw: (list) => { for (const [i, diagram] of list) now.steps = now.steps.map((s, k) => (k === i ? { ...s, diagram } : s)); keep(); show(); },
    last: (i) => { while (i < now.steps.length - 1) { now.steps = swapped(now.steps, i); i++; } selected = now.steps.length - 1; keep(); show(); },
  };
  window.addEventListener('routechange', () => { boardNow = null; }, { once: true });

  function avatar(s, i, v, vs) {
    const act = (label, onclick, cls = '', name = '') => h('button', { type: 'button', className: cls, ...(name ? { innerHTML: icon(name), title: label } : { textContent: label }), ariaLabel: `${label}, step ${i + 1}`, onclick: (e) => { e.stopPropagation(); onclick(); } });
    const free = ['given', 'premise'].includes(v.is); // hypotheses may be changed; what is derived may only lose parts
    const pick = () => { selected = i; area.querySelectorAll('.step').forEach((f, k) => { f.classList.toggle('is-picked', k === i); f.querySelector('.pick').ariaPressed = String(k === i); }); if (panelAt !== null) openRules(i); };
    const bar = h('div', { className: 'step-tools prove-tools', role: 'toolbar', ariaLabel: `Step ${i + 1}` },
      act('Rules', () => { pick(); openRules(i); }, 'is-rules'),
      functorButton(s, i, act, pick),
      glueButton(i, act, pick),
      act('Draw the next step from this one', () => draw(i + 1, s), '', 'plus'),
      ['hand', 'chase', 'part', 'premise'].includes(v.is) && !s.by?.rule && places(s.diagram).length ? act('Exact at…', () => editExact(s, (exact) => { const { exact: _, ...rest } = s; change(i, 1, [{ ...rest, ...(exact && { exact }) }], `Step ${i + 1} changed.`); }), '', 'exact') : null,
      act('Copy', () => { copyDiagram(s.diagram, s); say(`Copied step ${i + 1}.`); }, '', 'copy'),
      v.is === 'need' ? null : act(free ? 'Edit' : 'Move or remove', () => (free ? edit(i) : trim(i)), '', 'edit'),
      act('Delete', () => change(i, 1, [], `Deleted step ${i + 1}.`), '', 'trash'));
    const hint = v.is === 'hand' || s.by?.note ? h('input', { className: 'form-control form-control-sm', placeholder: 'Hint for the reader (optional)', ariaLabel: `Hint for step ${i + 1}`, value: s.by?.note ?? '', maxLength: 2000, oninput: (e) => { const { note, ...by } = now.steps[i].by ?? {}; now.steps[i] = { ...now.steps[i], by: { ...by, ...(e.target.value.trim() && { note: e.target.value }) } }; keep(); } }) : null;
    return h('figure', { className: `step is-${v.is}${i === selected ? ' is-picked' : ''}` },
      h('div', { className: 'pic-wrap' }, h('button', { type: 'button', className: 'pick', ariaPressed: String(i === selected), ariaLabel: `Select step ${i + 1}`, onclick: pick }, pic(s, 270)), actions(s.diagram, s, { pathsOnly: true }), bar),
      h('figcaption', {}, h('div', { className: 'stage-line' }, h('b', { textContent: i + 1 }), badges(s, { q: s.diagram })), v.is === 'part' && v.says ? null : reason(s, v, now.steps), v.takes ? h('p', { className: 'takes' }, 'Let ', ...v.takes.flatMap((x, k) => [k ? ', ' : '', tex(x)]), '.') : null, saying(v, s), obligation(s, i, v), follows(s, i, v, vs), hint));
  }
  /** "F(.)": pick a functor and its image goes to the end of the proof. */
  function functorButton(s, i, act, pick) {
    const list = functorsFor(s.category);
    if (!list.length) return null;
    const b = act('Take the image under a functor', () => {
      if (b.ariaExpanded === 'true') return closeMenu();
      pick();
      const item = (f) => h('li', {}, h('button', { type: 'button', 'data-functor': f.slug, className: 'dropdown-item', onclick: () => { closeMenu(); change(now.steps.length, 0, [{ ...functorImage(s, f, category), by: { functor: f.slug, from: i } }], `Added the image of step ${i + 1} under “${f.name}”.`); } }, tex(nameIn(f, s.category, s.diagram)), h('span', { textContent: f.name })));
      openMenu(b, h('ul', { className: 'dropdown-menu tex-menu show functor-pick', ariaLabel: `Functors for step ${i + 1}` }, ...list.map(item)));
    }, 'is-functor');
    b.replaceChildren(tex('F(\\cdot)')); b.title = 'Take the image under a functor'; b.ariaExpanded = 'false';
    return b;
  }
  /** "Glue": any two steps with a common side, whether or not they are neighbours. */
  function glueButton(i, act, pick) {
    const list = now.steps.flatMap((_, j) => (j === i ? [] : [[i, j], [j, i]].flatMap(([a, b]) => ['right', 'bottom'].map((side) => ({ a, b, side, j })))))
      .map((x) => ({ ...x, at: now.steps.some((s) => s.by?.glue?.[0] === x.a && s.by.glue[1] === x.b && s.by.side === x.side) ? null : seam(now.steps[x.a], now.steps[x.b], x.side) })).filter((x) => x.at);
    if (!list.length) return null;
    const words = ({ a, side }) => (a === i ? { right: 'on its right', bottom: 'below it' } : { right: 'on its left', bottom: 'above it' })[side];
    const b = act('Glue to another step', () => {
      if (b.ariaExpanded === 'true') return closeMenu();
      pick();
      const item = (x) => h('li', {}, h('button', { type: 'button', 'data-glue': `${x.a} ${x.b} ${x.side}`, className: 'dropdown-item', onclick: () => { closeMenu(); change(now.steps.length, 0, [{ ...glue(now.steps[x.a], now.steps[x.b], x.side), by: { glue: [x.a, x.b], side: x.side } }], `Glued steps ${x.a + 1} and ${x.b + 1}.`); } }, h('span', { textContent: `Step ${x.j + 1} ${words(x)}, along` }), tex(pathTex(now.steps[x.a].diagram, x.at.a))));
      openMenu(b, h('ul', { className: 'dropdown-menu tex-menu show glue-pick', ariaLabel: `Steps that share a side with step ${i + 1}` }, ...list.map(item)));
    }, 'is-glue', 'glue');
    b.ariaExpanded = 'false';
    return b;
  }
  // The menu lives on the page itself, so the scrolling row of diagrams can't cut it off.
  let closeMenu = () => {};
  function openMenu(b, menu) {
    closeMenu();
    const away = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !menu.contains(e.target) && !b.contains(e.target)) { closeMenu(); if (e.type === 'keydown') b.focus(); } };
    closeMenu = () => { menu.remove(); b.ariaExpanded = 'false'; for (const t of ['pointerdown', 'keydown', 'scroll']) document.removeEventListener(t, away, true); window.removeEventListener('routechange', closeMenu); closeMenu = () => {}; };
    document.body.append(menu);
    const r = b.getBoundingClientRect(), room = innerHeight - r.bottom - 12, up = room < 260 && r.top > room;
    Object.assign(menu.style, { position: 'fixed', left: `${Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))}px`, maxHeight: `${Math.min(420, (up ? r.top : room + 12) - 16)}px`, ...(up ? { bottom: `${innerHeight - r.top + 6}px` } : { top: `${r.bottom + 6}px` }) });
    b.ariaExpanded = 'true';
    for (const t of ['pointerdown', 'keydown', 'scroll']) document.addEventListener(t, away, true);
    window.addEventListener('routechange', closeMenu);
    menu.querySelector('button').focus({ preventScroll: true });
  }

  /* side by side, or one above the other: it decides which sides are neighbours */
  const FLOW = 'quiverdc.proveflow';
  let flow = null;
  try { flow = localStorage.getItem(FLOW); } catch { /* use the shape of the window */ }
  if (!['row', 'column'].includes(flow)) flow = matchMedia('(orientation: portrait)').matches ? 'column' : 'row';
  const turn = h('button', { type: 'button', className: 'btn btn-outline-primary', onclick: () => { flow = flow === 'row' ? 'column' : 'row'; try { localStorage.setItem(FLOW, flow); } catch { /* fine */ } show(); } });

  /** What stands between two steps: the arrow, and what can be done with the two of them. */
  function between(i) {
    const [a, b] = [now.steps[i], now.steps[i + 1]], side = flow === 'row' ? 'right' : 'bottom', done = now.steps.some((s) => s.by?.glue?.[0] === i && s.by.glue[1] === i + 1 && s.by.side === side), at = done ? null : seam(a, b, side);
    const tool = (label, glyph, title, onclick) => h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', title, ariaLabel: title, onclick, innerHTML: `${icon(glyph)}<span>${label}</span>` });
    const swap = canSwap(now.steps, i, theorem, ruleOf, category, functor);
    let glued = null;
    if (at) {
      glued = tool('Glue', 'glue', `Glue steps ${i + 1} and ${i + 2} along their shared side`, () => change(i + 2, 0, [{ ...glue(a, b, side), by: { glue: [i, i + 1], side } }], `Glued steps ${i + 1} and ${i + 2}.`));
      // Pointing at the button shows the shared path in both diagrams.
      const lightUp = (on) => [[i, at.a], [i + 1, at.b]].forEach(([k, p]) => { const f = area.querySelectorAll('.step')[k], s = now.steps[k]; f?.querySelector('.match-pic').replaceWith(pic(on ? { ...s, diagram: lit(s.diagram, new Set([...p.vertices, ...p.arrows])) } : s, 270)); });
      glued.onpointerenter = glued.onfocus = () => lightUp(true); glued.onpointerleave = glued.onblur = () => lightUp(false);
    }
    return h('div', { className: 'between' }, glued, implies(),
      swap ? tool('Swap', flow === 'row' ? 'swap' : 'swapv', `Swap steps ${i + 1} and ${i + 2}`, () => { past.push(now.steps); now.steps = swapped(now.steps, i); selected = selected === i ? i + 1 : selected === i + 1 ? i : selected; keep(); show(); say(`Swapped steps ${i + 1} and ${i + 2}.`); }) : null);
  }

  /** For a step drawn by hand: which earlier step it follows from. */
  function follows(s, i, v, vs) {
    const by = s.by ?? {}, unsure = v.is === 'part' && !v.hyp && vs[v.step].is === 'need';
    if (!i || by.rule || by.functor || by.glue || by.given !== undefined || !(v.is === 'hand' || unsure)) return null;
    const pick = h('select', { className: 'form-select form-select-sm', onchange: () => { past.push(now.steps); const { from, ...others } = by; now.steps = now.steps.map((x, k) => (k === i ? { ...x, by: { ...others, ...(pick.value && { from: Number(pick.value) }) } } : x)); selected = i; const done = tidyUp(); keep(); show(); if (done) say(done); } },
      h('option', { value: '', textContent: 'the givens', selected: by.from === undefined }), ...now.steps.slice(0, i).map((_, k) => h('option', { value: String(k), textContent: `step ${k + 1}`, selected: by.from === k })));
    return h('label', { className: 'follows' }, 'Follows from', pick);
  }

  function show() {
    closeMenu();
    offerCategories([...theorem.steps, ...now.steps].map((s) => s.category));
    const scrolled = area.scrollLeft;
    area.className = `sequence is-${flow}`;
    turn.innerHTML = `${icon(flow === 'row' ? 'swapv' : 'swap')} <span>${flow === 'row' ? 'Stack top to bottom' : 'Lay out left to right'}</span>`;
    const vs = verdicts(now.steps, theorem), missing = theorem.steps.slice(0, last).map((_, k) => k).filter((k) => givable(theorem, k) && !now.steps.some((s, i) => s.by?.given === k && same(s, theorem.steps[k])));
    const end = now.steps.length, sum = end ? summary({ steps: now.steps }, theorem, ruleOf, category, functor) : { needs: 0, hand: 0 };
    area.replaceChildren(h('div', { className: 'chain' }, ...now.steps.map((s, i) => h('div', { className: 'link' }, i ? between(i - 1) : null, avatar(s, i, vs[i], vs))),
      h('div', { className: 'link' }, end ? h('div', { className: 'between' }, implies()) : null, h('div', { className: 'step-add' },
        button(end ? 'Draw the next step' : 'Draw the first step', 'btn-primary', () => draw(end)),
        button('Paste', 'btn-outline-primary', async () => { const w = await lookAtClipboard(true); if (w) { usedUp(); put({ at: end, replace: false }, w.q, w.meta); } else say('There is no diagram on the clipboard.'); }),
        ...missing.map((k) => { const b = button('', 'btn-outline-primary', () => change(0, 0, [given(k)], 'Added a given diagram.')); b.dataset.given = k; b.append('Add given ', tex(`J_{${k + 1}}`)); return b; })))));
    area.scrollLeft = scrolled;
    const early = now.steps.findIndex((s, i) => vs[i].is !== 'given' && same(s, theorem.steps[last]));
    const line = !end ? 'Nothing here yet.' : sum.finished ? (sum.premises ? `Reached, assuming ${many(sum.premises, 'extra premise')}.` : sum.hand ? `Reached. ${many(sum.hand, 'step')} left to the reader as ${sum.hand === 1 ? 'an exercise' : 'exercises'}.` : 'Reached, and every step is checked.') : sum.reached ? `Reached, but ${many(sum.needs, 'diagram')} still to prove or assume.` : early > 0 ? `Step ${early + 1} is the goal, but a proof has to end with it. Swap it to the end, or delete what follows.` : 'Not reached yet.';
    const goals = now.steps.map((s, i) => ({ s, i, v: vs[i] })).filter(({ s, v }) => v.is === 'premise' || v.hyp && (s.by.as === 'goal' || v.is !== 'part'));
    const goTo = (i) => { const f = area.querySelectorAll('.step')[i]; f.querySelector('.pick').click(); f.scrollIntoView({ block: 'center', inline: 'center' }); };
    const status = ({ s, v }) => (v.is === 'part' ? ['is-checked', `Proved by step ${v.step + 1}`] : v.is === 'premise' ? ['is-not', 'Assumed'] : s.by.as === 'goal' ? ['is-omitted', 'Open goal'] : ['is-omitted', 'Undecided']);
    goalList.replaceChildren(...(goals.length ? [h('h3', { textContent: 'On the way' }), h('ul', {}, ...goals.map((g) => { const [cls, t] = status(g); return h('li', {}, h('button', { type: 'button', className: 'btn btn-link', textContent: `Step ${g.i + 1}`, onclick: () => goTo(g.i) }), h('span', { className: `cd-badge ${cls}`, textContent: t })); }))] : []));
    goal.replaceChildren(h('h2', { textContent: 'Goal' }), h('div', { className: 'pic-wrap' }, pic(theorem.steps[last], 230), actions(theorem.steps[last].diagram, theorem.steps[last], { pathsOnly: true })), h('p', { className: `goal-state${sum.finished && !sum.premises ? ' is-done' : ''}`, role: 'status', textContent: line }), goalList);
    undo.disabled = !past.length;
    if (panelAt !== null) (panelAt < end ? openRules(Math.min(selected, end - 1)) : panel.hide());
  }

  /* the side panel: rules whose first diagram fits this step */
  document.getElementById('rules-panel')?.remove();
  const list = h('div', { className: 'offcanvas-body' }), head = h('h2', { className: 'offcanvas-title', id: 'rules-panel-title' });
  const find = h('input', { type: 'search', className: 'form-control', placeholder: 'Filter by name', ariaLabel: 'Filter rules by name', oninput: () => results() });
  const pane = h('aside', { className: 'offcanvas offcanvas-end', id: 'rules-panel', tabIndex: -1 }, h('div', { className: 'offcanvas-header' }, head, h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Close', onclick: () => panel.hide() })), h('div', { className: 'rules-find' }, find), list);
  pane.setAttribute('aria-labelledby', 'rules-panel-title');
  document.body.append(pane);
  const panel = new bootstrap.Offcanvas(pane, { backdrop: false, scroll: true });
  pane.addEventListener('hide.bs.offcanvas', () => { panelAt = null; document.body.classList.remove('has-panel'); });
  // Leaving the prover takes the panel with it.
  window.addEventListener('routechange', () => { document.body.classList.remove('has-panel'); pane.remove(); setTimeout(() => panel.dispose(), 600); }, { once: true });

  function openRules(i) {
    panelAt = i;
    head.textContent = `Rules for step ${i + 1}`;
    results();
    document.body.classList.add('has-panel');
    panel.show();
  }
  function results() {
    const at = panelAt, step = now.steps[at], want = find.value.trim().toLowerCase();
    // A rule may not be used to prove itself.
    // The theorem's own hypotheses that are rules come first: each holds for every arrow of its kind.
    const own = (theorem.blocks ?? []).map((_, k) => blockRule(theorem, k, ruleOf)).filter((r) => r && plainTitle(r.title).toLowerCase().includes(want)).flatMap((r) => matches(r, now.steps, at, category).map((m) => ({ r, m })));
    const hits = [...own, ...rules.filter((r) => r.slug !== rule && usable(r, theorem) && r.title.toLowerCase().includes(want)).flatMap((r) => matches(r, now.steps, at, category).map((m) => ({ r, m }))).sort((a, b) => b.m.whole - a.m.whole)];
    // Say so when a rule would fit but for the category.
    const barred = rules.filter((r) => { const c = r.steps[0].category; return r.slug !== rule && !r.adjunction && c !== step.category && r.title.toLowerCase().includes(want) && !hits.some((x) => x.r === r) && matches(r, now.steps.map((s, k) => (k === at ? { ...s, category: c } : s)), at, category).length; });
    const elsewhere = barred.length ? h('div', { className: 'result' }, h('h3', { textContent: 'Only in another category' }), h('ul', { className: 'barred' }, ...barred.map((r) => h('li', {}, ruleLink(r.slug), h('span', { className: 'quiet' }, ` ${phrase(category(r.steps[0].category))}`))))) : '';
    list.replaceChildren(...(hits.length ? hits.map(({ r, m }) => result(r, m, at, step)) : [h('p', { textContent: want ? 'No rule with that name starts from this diagram.' : 'No rule in the database starts from this diagram or a part of it.' }), h('p', {}, 'Draw the next step yourself, or ', h('a', { href: '#/new-rule', target: '_blank', rel: 'noopener', textContent: 'write the rule you need' }), '.')]), elsewhere);
  }
  function result(r, m, at, step) {
    const upto = r.fixed ? now.steps.length : at + 1; // what a hypothesis of the theorem gives goes to the end: it may rest on any step
    const sub = new Map(m.sub), out = h('div', { className: 'result-chain' }), error = h('p', { className: 'text-danger-emphasis', role: 'alert' });
    const preview = () => out.replaceChildren(...consequences(r.slug, r, sub, at, step.category).flatMap((s, k, all) => {
      const have = k < all.length - 1 && now.steps.slice(0, upto).some((e) => check([e, s], theorem, ruleOf, category, functor)[1].is === 'part');
      return [h('div', { className: 'result-arrow', ariaHidden: 'true' }, tex('\\Downarrow')), pic(s, 330), k < all.length - 1 ? h('p', { className: 'quiet', textContent: have ? 'Hypothesis, already in your sequence' : 'Hypothesis, still to show' }) : badges(s, { link: false, q: s.diagram })];
    }));
    const names = m.choose.map((v) => h('label', { className: 'name-field' }, tex(`${v} :=`), h('input', { className: 'form-control form-control-sm', value: sub.get(v), 'data-name': v, maxLength: 60, ariaLabel: `Name for ${v}`, spellcheck: false, oninput: (e) => { if (e.target.value.trim()) { sub.set(v, e.target.value.trim()); preview(); } } })));
    const bound = [...m.sub].filter(([v, x]) => !m.choose.includes(v) && v !== x);
    preview();
    const box = h('article', { className: 'result' }, h('h3', {}, h('a', { href: ruleHref(r.slug), target: '_blank', rel: 'noopener' }, withMath(r.title))),
      r.fixed ? h('p', {}, h('span', { className: 'cd-badge is-checked', textContent: 'Hypothesis of this theorem' }), ' It holds for every arrow of its kind, so you may use it as often as you like.') : null,
      h('p', { className: 'quiet', textContent: m.whole ? 'Matches the whole diagram' : 'Matches the green part' }),
      m.whole ? null : h('div', { className: 'match-pic' }, roomy(lit(step.diagram, m.cells), 330, false)),
      bound.length ? h('p', { className: 'bindings' }, ...bound.map(([v, x]) => h('span', {}, tex(`${v} := ${x}`)))) : null,
      out, names.length ? h('fieldset', { className: 'names' }, h('legend', { textContent: 'Name what is new' }), ...names) : null, error,
      button('Apply', 'btn-success', () => {
        const add = consequences(r.slug, r, sub, at, step.category), sofar = lettersIn(now.steps);
        const verdict = check([...now.steps.slice(0, upto), ...add], theorem, ruleOf, category, functor).at(-1);
        if (verdict.is === 'hand') { const v = m.choose.find((x) => sofar.has(sub.get(x))); error.textContent = v ? `${sub.get(v)} is already in use. Try ${freshName(sub.get(v), sofar)}.` : 'That name is already in use. Pick another.'; return; }
        change(upto, 0, add, `Applied “${plainTitle(r.title)}”.`);
      }));
    box.dataset.rule = r.slug; box.dataset.choose = JSON.stringify(m.choose); box.dataset.sub = JSON.stringify(Object.fromEntries(m.sub));
    return box;
  }

  main.replaceChildren(h('div', { className: 'editor-page prover' },
    h('div', { className: 'editor-head' }, h('div', { className: 'flex-grow-1' }, h('label', { className: 'form-label', htmlFor: 'chase-title', textContent: 'Name of this proof' }), title), button('Propose…', 'btn-success btn-lg', send)),
    h('section', { className: 'prove-top' }, h('div', { className: 'prove-what' }, h('h1', {}, 'Prove: ', link(`#/rules/${rule}`, theorem.title)), slug ? null : elementsSwitch(rule, chosen), stated), goal),
    h('div', { className: 'proof-head mt-4' }, h('h2', { textContent: 'Your proof' }), undo, turn, h('span', { className: 'quiet', textContent: 'Press a diagram, then Rules, to find rules that start from it.' })),
    area, h('div', { className: 'proof-head mt-4' }, h('h2', { textContent: 'Remark: the idea of the proof' })), text.el, h('div', { className: 'proof-head mt-4' }, h('h2', { textContent: 'References' })), cites.el,
    h('div', { className: 'editor-foot' }, status, button('Discard draft', 'btn-link', (e) => { if (e.currentTarget.textContent === 'Discard draft') { e.currentTarget.textContent = 'Discard it for good?'; return; } try { localStorage.removeItem(key); } catch { /* fine */ } reroute(); }))));
  text.mount();
  show();
  document.title = `Prove ${theorem.title} · QuiverDC`;
  resumeQuiver((place, q, m, f) => (place.doc ? text.putDiagram(place, q, m, f) : put(place, q, m)));

  function send() {
    let chase;
    try { chase = validateChase({ rule, ...(where0 && { in: where0 }), title: title.value, description: text.get('about'), citations: cites.get(), ...(saved?.chase.tags && { tags: saved.chase.tags }), steps: now.steps }); } catch (e) { say(e.message); if (!title.value.trim()) title.focus(); return; }
    const sum = summary(chase, theorem, ruleOf, category, functor);
    propose({
      title: slug ? `Propose changes to “${saved.chase.title}”` : `Propose a proof of “${theorem.title}”`,
      body: [h('div', { className: 'chase-foot mb-3' }, state(sum), h('span', { textContent: many(sum.length, 'step') })), chaseAvatar(chase.steps[0], chase.steps.at(-1), chase.steps.length === 1),
        h('p', { className: 'mt-3', textContent: 'Your GitHub account is credited as its author, with a link to your GitHub page.' }), noteField()],
      build: () => {
        if (!slugify(chase.title)) return 'The name needs at least one letter or digit.';
        if (slug && JSON.stringify(chase) === JSON.stringify(saved.chase)) return 'Nothing has changed yet.';
        return { meta: slug ? { action: 'edit-chase', path: `chase_db/${rule}/${slug}.json`, name: chase.title, base: now.base } : { action: 'add-chase', name: theorem.title }, blocks: { chase: JSON.stringify(chase) }, note: noteValue() };
      },
      draft: key,
    });
  }
}

/** A proposed proof, for the page that renders proposals. */
export async function chasePreview(chase) {
  await loadRules();
  const theorem = ruleOf(chase.rule) && aimOf(chase);
  if (!theorem) return [h('p', { textContent: 'The rule it proves is not on the site.' })];
  return [h('h3', { textContent: chase.title }), h('p', {}, 'Proves ', link(`#/rules/${chase.rule}`, theorem.title)), state(summary(chase, theorem, ruleOf, category, functor)), chase.description ? inline(chase.description) : '', carousel(chase, theorem)];
}
