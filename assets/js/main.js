import { siteFetch } from './source.js';
import { BASE, here, initNav, cleanLinks } from './nav.js';
import { renderInto } from './render.js';
import { frontMatter } from './format.js';
import { initPropose, propose, noteField, noteValue, h, repoUrl } from './propose.js';
import { initQuiver, resumeQuiver, getJson } from './quiver.js';
import { initTheme } from './theme.js';
import { initTour } from './tour.js';
import { initSettings } from './settings.js';
import { split } from './split.js';
import { badges, setTopics, setCategories, setFunctors } from './badges.js';
import { initActions } from './actions.js';
import { browseView, categoryPage, functorPage } from './explore.js';
import { adjunctionPage, setAdjunctions } from './adjoint.js';
import { rulesView, ruleView, ruleEditor } from './rules.js';
import { chasesView, chaseView, prover } from './chases.js';
import { credit, setCredits } from './credits.js';
import { fitted } from './draw.js';
import { proposalView } from './preview.js';
import { cloud } from './cloud.js';
import { aboutLine, remarkSlot, setRemarks } from './remarks.js';
import { parseAbout } from './about.js';
import { loadOwn } from './own.js';
import { remarksView } from './remarklist.js';
import { diagramsView } from './gallery.js';
import { tagsView, tagView } from './tagpages.js';
import { tagRow } from './tagging.js';
import { splitTags } from './tags.js';
import { editorView } from './editor.js';
import { comment as commentOnAll, commentable } from './comments.js';
import { initUpdates } from './updates.js';
import { finishSignIn } from './github.js';
import { proofsView } from './proof/view.js';

const main = document.getElementById('main');
const pageOf = (path) => path.replace(/^content\//, '').replace(/\.md$/, '');
let pages, tags = [];

const crumbs = { reference: 'Reference', remarks: 'Remark' };
const fmtDate = (d) => new Date(`${d}T12:00`).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });

function contents(section) {
  const list = pages.filter((p) => p.path.startsWith(`content/${section}/`));
  if (section === 'remarks') {
    list.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || a.title.localeCompare(b.title));
    return [['', list]];
  }
  const groups = new Map();
  for (const p of list) { const t = p.topic ?? 'General'; groups.set(t, [...(groups.get(t) ?? []), p]); }
  return [...groups];
}

const GITHUB_ICON = 'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.13.2/icons/github.svg';
const HERO = `<div><h1>Every proof here is <mark>yours</mark> to write.</h1>
  <p>A free reference for homological algebra and topos theory, and an app for diagram chasing that checks your steps. Theorems are stated in full. Where a proof would go, there is an exercise and room to work.</p>
  <div class="hero-acts"><a class="btn btn-success btn-lg" href="#/proofs/new">Draw a proof</a><a class="btn btn-outline-primary btn-lg" href="#/read/reference/commutative-diagrams">Start reading</a><a class="btn btn-outline-primary btn-lg" href="#/new">Write a page</a><button type="button" class="btn btn-info btn-lg hero-tour" data-tour>Take a tutorial</button></div></div>
  <svg class="cube" viewBox="0 0 490 470" role="img" aria-label="A commutative cube. Two dots leave one corner by different routes and arrive at the opposite corner together.">
    <path class="c" d="M104 92H276M268 85l9 7-9 7M82 116V280M75 272l7 9 7-9M302 116V280M295 272l7 9 7-9M104 308H276M268 301l9 7-9 7"/>
    <path class="a" d="M101 106L168 157M158 156l11 2-4-10M321 106L388 157M378 156l11 2-4-10M101 322L168 373M158 372l11 2-4-10M321 322L388 373M378 372l11 2-4-10"/>
    <path class="b" d="M210 172H382M374 165l9 7-9 7M188 196V360M181 352l7 9 7-9M408 196V360M401 352l7 9 7-9M210 388H382M374 381l9 7-9 7"/>
    <text x="82" y="100">A</text><text x="302" y="100">B</text><text x="82" y="316">C</text><text x="302" y="316">D</text>
    <text x="188" y="180">A′</text><text x="410" y="180">B′</text><text x="188" y="396">C′</text><text x="410" y="396">D′</text>
    <circle class="pulse p1" r="7"/><circle class="pulse p2" r="7"/>
  </svg>`;

function listView(section) {
  if (section === 'reference') {
    const tile = (p) => h('a', { className: 'tile', href: `#/read/${pageOf(p.path)}` },
      h('h3', { textContent: p.title }),
      h('div', { className: 'tile-pic' }, p.diagram ? fitted(p.diagram, p.commutes, 84, 250) : h('span', { className: 'tile-mark', textContent: '$…$', ariaHidden: 'true' })),
      h('div', { className: 'tile-text' }, p.diagram ? badges(p, { link: false, q: p.diagram }) : null, p.summary ? h('p', { textContent: p.summary }) : null));
    main.replaceChildren(cleanLinks(h('div', { className: 'hero', innerHTML: HERO })), tags.length ? cloud(tags) : '', h('div', { className: 'topics' }, ...contents(section).map(([topic, list]) =>
      h('section', { className: 'topic', style: `--n:${list.length}` }, h('h2', { textContent: topic }), h('div', { className: 'tiles' }, ...list.map(tile))))),
      repoUrl ? h('footer', { className: 'home-foot' }, h('a', { className: 'repo-link', href: repoUrl, target: '_blank', rel: 'noopener', ariaLabel: 'Source code on GitHub', title: 'Source code on GitHub' },
        h('img', { src: GITHUB_ICON, width: 28, height: 28, alt: '' }))) : '');
    return;
  }
}

async function load(path) {
  const r = await siteFetch(path, { cache: 'no-cache' });
  if (!r.ok) throw new Error(String(r.status));
  return (await r.text()).replace(/\r\n?/g, '\n');
}

async function readView(where) {
  const [route, spot] = where.split('@');
  const path = `content/${route}.md`, section = route.split('/')[0];
  const { data, body } = frontMatter(await load(path));
  let about = [];
  try { about = parseAbout(data.about); } catch { /* written by hand, and wrongly */ }
  const prose = h('div', { className: 'prose' });
  const comment = h('button', { type: 'button', className: 'btn btn-outline-primary is-comment', textContent: 'Comment', ariaPressed: 'false', onclick: () => {
    const on = prose.classList.toggle('commenting');
    comment.ariaPressed = String(on); comment.classList.toggle('active', on);
    comment.textContent = on ? 'Done commenting' : 'Comment'; whole.hidden = !on;
  } });
  const whole = h('p', { className: 'comment-hint', role: 'status', hidden: true }, 'Press Comment beside a passage, or ', h('button', { type: 'button', className: 'btn btn-link p-0 align-baseline', textContent: 'comment on the whole page', onclick: () => commentOnAll({ path, name: data.title ?? route }) }), '.');
  main.replaceChildren(h('div', { className: 'reader' },
    h('article', {},
      h('header', { className: 'page-head' },
        h('div', {}, h('p', { className: 'quiet', textContent: data.date ? fmtDate(data.date) : data.topic ?? crumbs[section] }), h('h1', { textContent: data.title ?? route }), credit(path), tagRow(data.tags ? splitTags(data.tags) : null, { path, name: data.title ?? route }), about.length ? aboutLine(about) : null),
        h('div', { className: 'page-acts' }, comment, h('a', { className: 'btn btn-outline-primary', href: `#/edit/${route}`, textContent: 'Edit' }))),
      whole, prose)));
  document.title = `${data.title} · QuiverDC`;
  renderInto(prose, body, { working: path, tagging: path, onComment: (raw) => commentOn(path, raw) });
  // Remarks on a statement stand under it. The others, and those whose statement has changed, come at the end.
  const slot = remarkSlot(path, { name: data.title ?? 'this page', loose: true, placed: [...prose.querySelectorAll('[data-key]')].map((b) => b.dataset.key), add: section !== 'remarks' });
  if (slot) prose.after(slot);
  const at = /^[0-9a-f]{12}$/.test(spot ?? '') && prose.querySelector(`[data-key="${spot}"]`);
  if (at) setTimeout(() => { at.scrollIntoView({ block: 'start' }); at.classList.add('is-found'); }, 60);
}

function commentOn(path, raw) {
  const quote = h('div', { className: 'prose quoted' });
  renderInto(quote, raw);
  const edit = h('textarea', { id: 'edit-src', className: 'form-control font-monospace', rows: Math.min(14, raw.split('\n').length + 2), value: raw });
  const check = h('input', { type: 'checkbox', className: 'form-check-input', id: 'edit-on' });
  const area = h('div', { hidden: true }, h('label', { className: 'form-label', htmlFor: 'edit-src', textContent: 'Your version, in Markdown' }), split(edit, renderInto));
  check.onchange = () => { area.hidden = !check.checked; if (check.checked) edit.focus(); };
  propose({
    title: 'Comment on this passage',
    body: [quote, noteField('Your comment'), h('div', { className: 'form-check mb-3' }, check, h('label', { className: 'form-check-label', htmlFor: 'edit-on', textContent: 'Suggest new wording' })), area],
    build: () => {
      const note = noteValue();
      if (check.checked) return edit.value === raw ? 'The wording is unchanged. Edit it, or untick “Suggest new wording”.' : { meta: { action: 'edit-block', path }, blocks: { original: raw, replacement: edit.value }, note };
      return note.trim() ? { meta: { action: 'comment', path }, blocks: { passage: raw }, note } : 'Write a comment first.';
    },
  });
}

async function route() {
  const [, view = '', ...rest] = here().split('/');
  const arg = rest.join('/');
  const nav = view === '' ? 'reference' : view === 'read' ? rest[0] : /^remark/.test(rest[0] ?? '') && ['new', 'edit'].includes(view) ? 'remarks' : { edit: 'new', functors: 'categories', graph: 'categories', adjunctions: 'categories', 'new-rule': 'rules', 'edit-rule': 'rules', prove: 'chases' }[view] ?? view;
  document.querySelectorAll('[data-nav]').forEach((a) => { const on = a.dataset.nav === nav; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  bootstrap.Collapse.getInstance(document.getElementById('nav'))?.hide();
  document.title = 'QuiverDC';
  try {
    if (view === '') listView('reference');
    else if (view === 'remarks') await remarksView(main, arg, contents('remarks')[0][1], fmtDate);
    else if (view === 'read') await readView(arg);
    else if (view === 'diagrams') { document.title = 'Diagrams · QuiverDC'; await diagramsView(main, arg); }
    else if (view === 'categories' && arg) categoryPage(main, arg);
    else if (view === 'functors' && arg) await functorPage(main, arg);
    else if (view === 'adjunctions' && arg) await adjunctionPage(main, arg);
    else if (['categories', 'functors', 'adjunctions', 'graph'].includes(view)) { document.title = `${view[0].toUpperCase()}${view.slice(1)} · QuiverDC`; browseView(main, view, arg); }
    else if (view === 'rules' && arg) await ruleView(main, arg);
    else if (view === 'rules') { document.title = 'Diagram rules · QuiverDC'; await rulesView(main); }
    else if (view === 'chases' && rest.length > 1) await chaseView(main, rest[0], rest[1]);
    else if (view === 'chases') { document.title = 'Diagram chases · QuiverDC'; await chasesView(main, arg); }
    else if (view === 'prove') await prover(main, rest[0], rest[1]);
    else if (view === 'proofs') await proofsView(main, rest[0], rest[1]);
    else if (view === 'tags' && arg) await tagView(main, arg, pages, pageOf);
    else if (view === 'tags') { document.title = 'Topics · QuiverDC'; await tagsView(main); }
    else if (view === 'proposal') await proposalView(main, arg);
    else if (view === 'new-rule') await ruleEditor(main);
    else if (view === 'edit-rule') await ruleEditor(main, arg);
    else if (view === 'new' && rest[0] === 'remark') { document.title = 'New remark · QuiverDC'; await editorView(main, { section: 'remarks', about: rest.slice(1).join('/') }); }
    else if (view === 'new') await editorView(main, { section: 'reference' });
    else if (view === 'edit' && rest[0] === 'remark') { document.title = 'Edit a remark · QuiverDC'; await editorView(main, { section: 'remarks', own: await loadOwn(rest.slice(1).join('/')) }); }
    else if (view === 'edit') await editorView(main, { path: `content/${arg}.md`, source: await load(`content/${arg}.md`) });
    else throw new Error('404');
  } catch (e) {
    console.error(e);
    main.replaceChildren(h('div', { className: 'lede' }, h('h1', { textContent: 'That page isn’t here' }), h('p', {}, 'It may have been renamed or deleted. ', h('a', { href: '#/', textContent: 'See the contents' }))));
  }
  commentable(main);
  window.scrollTo(0, 0);
  resumeQuiver();
}

document.getElementById('skip').onclick = (e) => { e.preventDefault(); main.focus(); };
initTheme();
initSettings();
initTour();
initPropose();
initQuiver();
initActions();
/** What the whole app shares. Read again after a change. */
async function shared() {
  [pages] = await Promise.all([getJson('content/index.json').then((p) => { setRemarks(p ?? []); return p ?? []; }), getJson('cat_db/index.json').then((c) => setCategories(c ?? [])), getJson('fct_db/index.json').then((f) => setFunctors(f ?? [])), getJson('adj_db/index.json').then((a) => setAdjunctions(a ?? [])).catch(() => {}), getJson('tags.json').then((t) => { setTopics(tags = t ?? []); }).catch(() => {}), getJson('credits.json').then((c) => setCredits(c ?? {})).catch(() => {})]);
}
// The small window GitHub comes back to has nothing else to show.
const done = await finishSignIn();
if (done) { main.replaceChildren(h('div', { className: 'lede' }, h('h1', { textContent: done === true ? 'You are signed in' : 'Signing in did not work' }), h('p', { textContent: done === true ? 'You can close this window.' : `${done} Close this window and try again.` }))); await new Promise(() => {}); }
await shared();
const title = document.title, started = main.dataset.page !== undefined && BASE + main.dataset.page === location.pathname && !location.hash.startsWith('#/');
await initNav(route);
initUpdates(shared);
if (started) document.title = title; // the page came with a fuller title than the app gives it
