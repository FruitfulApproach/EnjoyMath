// The page: a drawing in Quiver, and beside it the step it is on. Every step has an address of its own; drawing
// moves to the next one, and the browser's Back and Forward move like the buttons do.
import config from '../../../config.js';
import { h, withMath, debug } from '../base.js';
import { account } from '../github.js';
import { theme, onTheme } from '../theme.js';
import { encode, fromUrl } from '../qjson.js';
import { sync, derive, names, assumeCommutes, assumeNothingCommutes, commuting, applyFunctor, assumeProperty, addFold, addIdentity } from '../proof/session.js';
import { specification, mmb, mm1 } from '../proof/mm0.js';
import { check } from '../proof/verify.js';
import { statement } from '../proof/statement.js';
import { meanings } from '../proof/styles.js';
import { catTex } from '../proof/words.js';
import { canonical, live } from './state.js';
import { makeNode, stepSlug, stepText, changeText, varsIn, dirFor, tidyInfo } from './node.js';
import { getNode, childrenOf, putLocal, moveLocal, isLocal, noteSent, pathOf, urlOf, infoOf, setInfo, hasEdit, isPublished } from './store.js';
import { watch } from './saving.js';
import { share } from './share.js';
import { askFunctor } from './functor.js';

const copy = (x) => JSON.parse(JSON.stringify(x));
const VIEW = 'quiverdb.view:', FORWARD = 'quiverdb.forward';
const kept = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* fine */ } } };
const parentOf = (path) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '');
// The ways to read a drawing, as the page calls them.
const KINDS = { definition: 'Definition', statement: 'Theorem', proof: 'Proof' };
const inMath = (c) => `$${catTex(c)}$`;
const SETTLE = 600; // a drawing has to stand still this long before it counts as a step

export function openDatabase(main) {
  const frame = h('iframe', { title: 'Quiver diagram editor', className: 'db-frame' });
  const said = h('p', { className: 'db-said', role: 'status' }), panel = h('aside', { className: 'db-panel', ariaLabel: 'This step' });
  const say = (text) => said.replaceChildren(text ? withMath(text) : '');
  const button = (text, act, kind = 'outline-primary') => h('button', { type: 'button', className: `btn btn-sm btn-${kind}`, textContent: text, onclick: act });

  // ---- where we are ----
  let path = '', chain = [], model = null, settled = null; // chain: [{path, node, local}] from the root to here; settled: the drawing as it was when it last counted
  let expecting = false, order = [], changedAt = 0, busy = false, run = 0;
  const here = () => chain.at(-1);
  // A diagram is a theorem, a definition or a proof of a theorem, and stays what it is. A theorem or a definition is
  // chosen before anything is drawn (mode), and is in the model from the first thing drawn. A proof goes on from a
  // theorem, and in it nothing is drawn by hand. Older paths began without a choice: there it can still be made.
  let mode = 'statement', locked = false;
  const proofs = new Set(); // where a proof was begun at a step that was there before its theorem
  const decided = () => chain.some((x) => x.node.model.reads), proving = () => !model.reads && (decided() || chain.some((x) => proofs.has(x.path)));

  /** The nodes from the root down to a path, or null if one is missing. */
  async function chainTo(to) {
    const parts = to ? to.split('/') : [], paths = [''];
    parts.forEach((s, i) => paths.push(parts.slice(0, i + 1).join('/')));
    const got = await Promise.all(paths.map(getNode));
    return got.every(Boolean) ? renewed(got.map((g, i) => ({ path: paths[i], ...g }))) : null;
  }
  /** Steps this browser kept from before the canonical form last changed are worked out again, and move to the folder they have now. */
  function renewed(list) {
    for (let i = 1; i < list.length; i++) {
      const { path: from, node, local } = list[i], up = list[i - 1];
      if (!local || canonical(node.model).key === node.key) continue;
      const cats = Object.fromEntries(node.model.categories.map((c, k) => [c, node.vars.cats[k]]));
      const made = makeNode(up.node, node.model, { ids: node.vars.ids, cats, n: node.n }, node.slug), beside = childrenOf(up.path, up.node).filter((x) => x.dir !== node.dir);
      if (node.info) made.info = node.info;
      made.dir = beside.find((x) => x.key === made.key)?.dir ?? dirFor(made.key, beside.map((x) => x.dir));
      const to = up.path ? `${up.path}/${made.dir}` : made.dir;
      moveLocal(from, to, made);
      list[i] = { path: to, node: made, local: true };
      for (const x of list.slice(i + 1)) x.path = to + x.path.slice(from.length);
    }
    return list;
  }
  /** Shows a step. keep: the drawing on screen is already in that state, so it stays as the reader drew it. */
  async function show(to, { keep = false } = {}) {
    busy = true;
    const next = await chainTo(to);
    if (!next) { busy = false; history.replaceState(null, '', urlOf('')); return show(''); }
    path = next.at(-1).path; chain = next;
    if (path !== to) history.replaceState(null, '', urlOf(path));
    if (!keep) {
      const mine = kept.get(VIEW + path);
      let fits = false;
      try { fits = !!mine && canonical(mine).key === here().node.key; } catch { fits = false; }
      model = fits ? mine : copy(here().node.model);
      say('');
      redraw();
    }
    settle();
    mode = model.reads ?? mode;
    if (locked !== proving()) redraw();
    busy = false;
    render();
    // Steps that were sent before this page was opened are still watched.
    const sent = chain.filter((x) => x.path && isLocal(x.path) && x.node.sent);
    if (sent.length && sent.length === chain.filter((x) => x.path && isLocal(x.path)).length) follow(sent, { issue: sent[0].node.sent });
  }
  /** The drawing counts as it is now. */
  function settle() {
    const now = live(model);
    for (const k of Object.keys(model)) delete model[k];
    Object.assign(model, now);
    settled = copy(now);
    kept.set(VIEW + path, model);
  }
  function go(to, opts) {
    if (to === path) return;
    if (parentOf(to) === path) kept.set(FORWARD, { ...kept.get(FORWARD), [path]: to });
    history.pushState(null, '', urlOf(to));
    return show(to, opts);
  }
  window.addEventListener('quiverdb:debug', () => { if (chain.length) render(); });
  window.addEventListener('popstate', () => { const to = pathOf(location.pathname); if (to !== null) show(to); });

  // ---- the drawing ----
  const win = () => frame.contentWindow;
  const ready = () => !!win()?.quiverdcCells && !win().quiverdcLeaving && !!win().quiverdcDiagram && win().document.querySelector('.loading-screen')?.classList.contains('hidden') !== false;
  let refused = 0;
  const BY_HAND = 'In a proof nothing is drawn by hand. Use the buttons below the drawing.';
  function redraw() {
    const cells = Object.values(model.cells).filter((c) => !c.gone && c.kind !== 'other');
    const objects = cells.filter((c) => c.kind === 'object'), arrows = cells.filter((c) => c.kind === 'arrow');
    const x0 = Math.min(0, ...objects.map((c) => c.x)), y0 = Math.min(0, ...objects.map((c) => c.y));
    const at = new Map(objects.map((c, i) => [c.id, i]));
    const q = objects.length ? [0, objects.length, ...objects.map((c) => [c.x - x0, c.y - y0, c.label, ...(c.options ?? [])]), ...arrows.map((c) => [at.get(c.src), at.get(c.tgt), c.label, ...(c.options ?? [])])] : null;
    order = [...objects, ...arrows].map((c) => c.id);
    for (const c of Object.values(model.cells)) c.key = null;
    expecting = true; refused = 0; locked = proving();
    // Until the new drawing has loaded, the old one is still in the frame, and must not be taken for it.
    if (win()) win().quiverdcLeaving = true;
    frame.src = `quiver/index.html?t=${Date.now()}#theme=${theme()}${locked ? '&only=remove' : ''}${q ? `&q=${encode(q)}` : ''}`;
  }
  onTheme(() => { if (model) redraw(); });
  function drawnNow() {
    const q = fromUrl(win().quiverdcDiagram());
    return win().quiverdcCells().map((c, i) => ({ ...c, options: q?.[2 + i]?.slice(3).length ? q[2 + i].slice(3) : undefined }));
  }
  /** Whatever has no name gets the one the logic calls it by: at once when it is new, but a name the reader wiped out only when they have moved on. */
  const named = new Set();
  function nameUnnamed() {
    if (win().quiverdcBusy()) return;
    const picked = new Set(win().quiverdcSelection()), cells = win().quiverdcCells(), byKey = new Map(Object.values(model.cells).map((c) => [c.key, c])), n = names(model), labels = {};
    cells.forEach((d, i) => { const c = byKey.get(d.key); if (c && !c.label && c.kind !== 'other' && !(picked.has(i) && named.has(d.key))) { c.label = n.get(c.id); labels[i] = c.label; } if (c?.label) named.add(d.key); });
    if (Object.keys(labels).length) win().quiverdcRelabel(labels);
  }
  async function poll() {
    if (!frame.isConnected) return clearInterval(timer);
    if (busy || !model || !ready()) return;
    if (expecting) {
      const cells = win().quiverdcCells();
      if (cells.length !== order.length) return;
      order.forEach((id, i) => { model.cells[id].key = cells[i].key; });
      expecting = false;
      win().quiverdcCentre?.();
      return;
    }
    // The look of an arrow is part of the state too, and sync does not report it.
    const look = () => JSON.stringify(Object.values(model.cells).map((c) => [c.id, c.dashed, c.options]));
    const was = look();
    if (sync(model, drawnNow()) || look() !== was) changedAt = Date.now();
    if (locked) {
      if ((win().quiverdcRefused ?? 0) > refused) { refused = win().quiverdcRefused; say(BY_HAND); }
      // What the theorem is about stays; only what the proof made can go again.
      const d = derive(model), gone = Object.values(model.cells).filter((c) => c.gone);
      if (gone.some((c) => ['assumed', 'exists', undefined].includes(d.info.get(c.id)?.made))) {
        for (const c of gone) delete c.gone;
        changedAt = 0; say('That is part of the theorem, so it stays. In a proof you can delete only what the proof has made.');
        return redraw();
      }
    }
    nameUnnamed();
    if (changedAt && Date.now() - changedAt >= SETTLE) { changedAt = 0; await moved(); }
  }
  const timer = setInterval(poll, 200);

  /**
   * The drawing changed. Still the same state: nothing happens. A state this path has been in: back to it.
   * A step someone took before: on to it. Otherwise a new step, kept in this browser until it is saved.
   */
  let beginning = false; // a proof is being begun
  async function moved() {
    let c = canonical(model);
    const node = here().node;
    if (c.key === node.key) { kept.set(VIEW + path, model); settled = copy(live(model)); return render(); }
    if (!Object.values(model.cells).some((x) => !x.gone)) delete model.reads; else if (!model.reads && !proving()) model.reads = mode;
    c = canonical(model);
    busy = true;
    try {
      const back = chain.find((x) => x.node.key === c.key);
      if (back && beginning) { proofs.add(back.path); return await go(back.path, { keep: true }); }
      if (back) { say('That is a state this path was in before, so you are back at it.'); return await go(back.path, { keep: true }); }
      const next = childrenOf(path, node), there = next.find((x) => x.key === c.key);
      if (there) { say(''); return await go(path ? `${path}/${there.dir}` : there.dir, { keep: true }); }
      const made = makeNode(node, model, varsIn(node, settled), 'step'), v = varsIn(made, model);
      made.slug = stepSlug(settled, live(model), (id) => v.ids[id], (cat) => v.cats[cat]);
      made.dir = dirFor(made.key, next.map((x) => x.dir));
      const to = path ? `${path}/${made.dir}` : made.dir;
      // The diagram keeps its title, category and tags as it grows.
      const about = infoOf(path, node);
      if (Object.keys(about).length) made.info = copy(about);
      putLocal(to, made);
      say('');
      await go(to, { keep: true });
    } catch (e) { console.error(e); say(e.message); } finally { busy = false; }
  }

  // ---- what it says ----
  function render() {
    // shown: the node in the reader's own names, where they drew it otherwise.
    const { node } = here(), depth = chain.length - 1, mine = ++run;
    let shown = node;
    try { if (depth) shown = makeNode(chain.at(-2).node, model, varsIn(node, model), node.slug); } catch { shown = node; }
    // What each step did. One that only changed how the drawing is read is not counted.
    const did = chain.slice(1).map((x, i) => changeText(chain[i].node, i + 1 === depth ? shown : x.node)), count = did.filter((x) => x.length).length;
    fillActions();
    document.title = `${depth ? `Step ${count}${debug() ? `: ${node.slug}` : ''}` : 'The empty diagram'} · QuiverDB`;
    const d = derive(model), proof = proving(), next = childrenOf(path, node).filter((c) => !(decided() && /^read_as_(statement|definition)$/.test(c.slug))), forward = kept.get(FORWARD)?.[path] ?? (next.length === 1 ? (path ? `${path}/${next[0].dir}` : next[0].dir) : null);
    const link = (to, text, cls = '') => h('a', { href: urlOf(to), className: cls, textContent: text, onclick: (e) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(to); } });
    const inShort = (said) => said.slice(0, 3).join(' ') + (said.length > 3 ? ' …' : '');
    // The steps that built the drawing, each by what it did.
    const built = () => h('div', { className: 'db-built' }, h('h2', { textContent: 'How it was built' }), h('ol', {}, ...chain.slice(1).map((x, i) => {
      if (!did[i].length) return '';
      const text = withMath(inShort(did[i]));
      if (i + 1 === depth) return h('li', { className: 'is-here', ariaCurrent: 'step' }, text);
      const a = link(x.path, ''); a.replaceChildren(text); return h('li', {}, a);
    })));
    // A step on from here is called by what it says. Its internal name is for debug mode.
    const nextLink = (c) => {
      const to = path ? `${path}/${c.dir}` : c.dir, a = link(to, debug() ? c.slug : 'A step');
      if (!debug()) getNode(to).then((got) => { if (got && mine === run) { const x = changeText(node, got.node), as = got.node.model.reads, other = as !== node.model.reads ? (as ? KINDS[as].toLowerCase() : 'proof') : ''; a.replaceChildren(withMath(x.length ? `${inShort(x)}${other ? ` (${other})` : ''}` : as ? `As a ${other}` : 'Its proof')); } });
      return a;
    };
    const words = h('div', {}), code = h('div', { hidden: true }), status = h('p', { className: 'db-status', role: 'status' });
    const bullets = (list) => h('ul', {}, ...list.map((x) => (typeof x === 'string' ? h('li', {}, withMath(x)) : h('li', {}, withMath(`${x.text}:`), bullets(x.items)))));
    const stated = model.reads === 'statement' || model.reads === 'definition';
    const english = (stated && statement(model, { define: model.reads === 'definition' })?.brief) || (stated ? [{ head: 'It says', items: [`Nothing yet: a ${KINDS[model.reads].toLowerCase()} needs a dotted or a dashed arrow.`] }] : depth ? stepText(chain.at(-2).node, shown).brief : []);
    const claim = proof ? chain.findLast((x) => x.node.model.reads)?.node : null, claimed = claim && statement(claim.model, { define: claim.model.reads === 'definition' })?.brief;
    const proved = h('p', { className: 'db-status', role: 'status' });
    if (claimed) words.append(h('h2', { textContent: 'To prove' }), ...claimed.flatMap((p) => [h('h3', { textContent: `${p.head}:` }), bullets(p.items)]), h('h2', { textContent: 'This step' }));
    words.append(...(english.length ? english.flatMap((p) => [h('h3', { textContent: `${p.head}:` }), bullets(p.items)]) : [h('p', { textContent: proof ? 'Nothing is done yet. Use the buttons below the drawing: what they make follows from what is given.' : depth ? 'This step changes nothing that the logic reads.' : 'Nothing is drawn yet. Double-click the grid to add an object; drag from one object to another to draw an arrow.' })]),
      ...(stated ? [] : d.problems).map((p) => h('p', { className: 'alert alert-warning py-2' }, withMath(p))),
      ...(proof ? [proved] : []),
      ...(model.reads === 'statement' ? [proveBox()] : []),
      // Before a mode is chosen, a dotted arrow is only supposed to be there. "There is" is what it says in a theorem.
      ...(!stated && !proof && Object.values(model.cells).some((c) => !c.gone && c.kind === 'arrow' && JSON.stringify(c.options ?? '').includes('"dotted"'))
        ? [h('p', { className: 'alert alert-info py-2' }, 'Here a dotted arrow is one you suppose is there, like a solid one. In a theorem it says “there is”. ',
          h('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: 'Make it a theorem', onclick: () => readAs('statement') }))] : []));
    code.append(h('h3', { textContent: stated ? `The ${KINDS[model.reads].toLowerCase()}` : 'This step' }), h('pre', { textContent: shown.step.mm0 || '-- nothing' }),
      ...(stated ? [h('p', { className: 'quiet', textContent: `Read as a ${KINDS[model.reads].toLowerCase()}: nothing is proved, and the MM0 verifier is not asked.` })] : d.theorem ? [h('h3', { textContent: 'What the diagram proves (MM1)' }), h('pre', { textContent: mm1(d.theorem) }), status] : [h('p', { className: 'quiet', textContent: 'Nothing is proven yet: everything drawn is an assumption.' })]));
    const tab = (text, on, off, active) => { const b = h('button', { type: 'button', className: `nav-link${active ? ' active' : ''}`, textContent: text, onclick: () => { on.hidden = false; off.hidden = true; b.closest('ul').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); } }); return h('li', { className: 'nav-item' }, b); };
    const unsaved = chain.filter((x) => x.path && (isLocal(x.path) || hasEdit(x.path)));
    const backB = button('‹ Back', () => go(parentOf(path))), fwdB = button('Forward ›', () => forward && go(forward));
    backB.disabled = !depth; fwdB.disabled = !forward;
    // What the step says scrolls; under it stay the tabs, and Back and Forward in the corners with the next steps between them.
    panel.replaceChildren(h('div', { className: 'db-page' },
      h('div', { className: 'db-count', textContent: depth ? (count ? `Step ${count}` : 'Nothing drawn yet') : 'Start' }),
      aboutBox(depth > 0),
      debug() ? h('ol', { className: 'db-path', ariaLabel: 'The path to this step' }, ...chain.map((x, i) => h('li', { style: `--d:${i}`, className: `${i === depth ? 'is-here' : ''}${isLocal(x.path) ? ' is-local' : ''}` }, i === depth ? (x.node.slug || 'db_root') : link(x.path, x.node.slug || 'db_root')))) : '',
      words, code, count ? built() : '', unsaved.length ? saveBox(unsaved) : ''),
    h('ul', { className: 'nav nav-tabs db-tabs' }, tab('Words', words, code, true), tab('MetaMathZero', code, words, false)),
    h('div', { className: 'db-nav' }, backB,
      h('div', { className: 'db-steps' }, ...(next.length ? [h('h2', { textContent: 'Steps taken from here' }), h('ul', { className: 'db-next' }, ...next.map((c) => h('li', {}, nextLink(c), c.local ? h('span', { className: 'quiet', textContent: ' (not saved)' }) : '')))] : [])),
      fwdB));
    if (d.theorem && !stated) {
      status.textContent = 'Checking…';
      check(specification(d.theorem), mmb(d.theorem)).then((ok) => { if (mine !== run) return; status.textContent = ok ? '✓ Checked by the MM0 verifier' : '✗ The MM0 verifier does not accept this. Please report it.'; status.className = `db-status ${ok ? 'is-ok' : 'is-bad'}`; if (ok && !d.problems.length) { proved.textContent = '✓ Proved, and checked by the MM0 verifier'; proved.className = 'db-status is-ok'; } }, () => { if (mine === run) status.textContent = 'The verifier could not be loaded.'; });
    }
  }
  // ---- saving ----
  /** Sends steps and what is said about them, then watches out of sight until the site has them. */
  async function save(list) {
    const steps = list.map((x) => ({ path: x.path, node: hasEdit(x.path) ? { ...x.node, info: infoOf(x.path, x.node) } : x.node }));
    const r = await share(steps);
    if (r.issue) noteSent(steps.map((x) => x.path), r.issue);
    follow(steps, r);
    render();
  }
  function follow(steps, { issue, id }) {
    watch({
      key: steps.map((x) => x.path).join(' '), issue, id,
      done: async () => (await Promise.all(steps.map((x) => isPublished(x.path, x.node.info)))).every(Boolean),
      onDone: async () => { const next = await chainTo(path); if (next) { chain = next; render(); } },
    });
  }
  function saveBox(unsaved) {
    const note = h('p', { className: 'quiet', role: 'status' }), sent = unsaved.every((x) => x.node.sent);
    const act = button('Save to the database', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try { await save(unsaved); } catch (x) { note.textContent = x.message; b.disabled = false; }
    }, 'success');
    const n = unsaved.length;
    return h('div', { className: 'db-save' },
      h('p', {}, sent ? 'Sent. You see these steps already; everyone else will once they are in the database.' : `${n} ${n === 1 ? 'step' : 'steps'} on this path ${n === 1 ? 'is' : 'are'} not saved yet.`),
      sent ? '' : act, note);
  }
  // ---- what is said about the diagram: its title, the category it is in, its tags ----
  /** A pill that opens a menu. */
  function pill(text, title, ...menu) {
    const b = h('button', { type: 'button', className: 'badge rounded-pill db-pill dropdown-toggle', title, 'aria-expanded': 'false', 'data-bs-toggle': 'dropdown', 'data-bs-auto-close': 'outside', 'data-bs-popper-config': '{"strategy":"fixed"}' }, withMath(text));
    return h('span', { className: 'dropdown' }, b, h('ul', { className: 'dropdown-menu' }, ...menu));
  }
  const choice = (text, on, pick) => h('li', {}, h('button', { type: 'button', className: `dropdown-item${on ? ' active' : ''}`, onclick: pick }, withMath(text)));
  /** The category: which one new objects go into, and what it is. */
  function categoryPill(info, set) {
    const now = model.current || 'C', drawn = [...new Set([...Object.values(model.cells).filter((c) => !c.gone).map((c) => c.cat), now])];
    const into = (c) => { model.current = c; if (!model.categories.includes(c)) model.categories.push(c); render(); };
    const other = h('input', { className: 'form-control form-control-sm', placeholder: 'another category', maxLength: 20, ariaLabel: 'Put new objects in another category' });
    other.onkeydown = (e) => { if (e.key === 'Enter' && other.value.trim()) into(other.value.trim()); };
    const kinds = [...new Set([...(config.categories ?? []), ...(info.category ? [info.category] : [])])];
    const kind = h('select', { className: 'form-select form-select-sm', ariaLabel: 'The category this diagram is in' }, h('option', { value: '', textContent: 'not said' }), ...kinds.map((c) => h('option', { value: c, textContent: c })));
    kind.value = info.category ?? '';
    kind.onchange = () => set({ category: kind.value });
    const any = /^any category$/i.test(info.category ?? '');
    return pill(`in ${any ? 'any ' : ''}category ${inMath(now)}${info.category && !any ? ` = ${info.category}` : ''}`, 'The category new objects go into',
      h('li', {}, h('h6', { className: 'dropdown-header', textContent: 'New objects go into' })), ...drawn.map((c) => choice(inMath(c), c === now, () => into(c))), h('li', { className: 'px-3 py-1' }, other),
      ...(set ? [h('li', {}, h('h6', { className: 'dropdown-header', textContent: 'The diagram is in' })), h('li', { className: 'px-3 py-1' }, kind)] : []));
  }
  /** What the diagram is. Chosen before drawing; after that it only shows. */
  function readsPill() {
    if (model.reads || proving()) return h('span', { className: 'badge rounded-pill db-pill', title: 'What this diagram is. It is chosen at the start and stays', textContent: KINDS[model.reads ?? 'proof'] });
    const pick = (k) => { mode = k; if (Object.values(model.cells).some((c) => !c.gone)) readAs(k); else render(); };
    return pill(KINDS[mode], 'What you are going to draw. It stays that once you have begun', ...['statement', 'definition'].map((k) => choice(KINDS[k], k === mode, () => pick(k))));
  }
  /** Under a theorem: the way to its proof, or why there is none. */
  function proveBox() {
    const looks = Object.values(model.cells).filter((c) => !c.gone && c.kind === 'arrow').flatMap(meanings);
    if (looks.some((s) => s.hypExists)) return h('p', { className: 'quiet', textContent: 'A theorem with a dotted arrow cannot be proved here yet.' });
    return looks.some((s) => s.exists) ? button('Prove it', async () => { beginning = true; try { await readAs('proof'); } finally { beginning = false; } }, 'primary') : '';
  }
  /** Does it commute? A theorem or a definition can say so or not; in a proof it has to follow, so there it only shows. */
  function commutesPill() {
    const yes = commuting(model);
    if (yes === null) return '';
    const text = yes ? 'Commutes' : 'Non-commutative', look = `badge rounded-pill db-pill${yes ? ' is-on' : ''}`;
    if (proving()) return h('span', { className: look, title: yes ? 'All paths with the same ends are equal, by what is supposed and what follows' : 'Not all paths with the same ends are known to be equal. In a proof that has to follow from something', textContent: text });
    const fixed = yes && !model.equations.length;
    return h('button', { type: 'button', className: look, ariaPressed: String(yes), disabled: fixed, title: fixed ? 'This follows from what is drawn' : yes ? 'Click if it need not commute' : 'Click to say that all paths with the same ends are equal', textContent: text, onclick: act(() => { if (yes) assumeNothingCommutes(model); else assumeCommutes(model); }, { again: false }) });
  }
  function aboutBox(named) {
    const node = here().node, info = infoOf(path, node);
    if (!named) return h('div', { className: 'db-about' }, h('div', { className: 'db-pills' }, categoryPill({}, null), readsPill(), commutesPill()));
    const set = (next) => {
      let tidy; try { tidy = tidyInfo({ ...info, ...next }); } catch (e) { say(`That cannot be saved: ${e.message}.`); return; }
      setInfo(path, tidy);
      if (!isLocal(path) && hasEdit(path) && account()) save([here()]).catch((e) => say(e.message)); else render();
    };
    const title = h('div', { className: 'db-title' });
    const showTitle = () => title.replaceChildren(h('span', { className: info.title ? '' : 'quiet' }, withMath(info.title || 'Untitled')), h('button', { type: 'button', className: 'db-pencil', title: 'Edit the title', ariaLabel: 'Edit the title', textContent: '✎', onclick: edit }));
    function edit() {
      const field = h('input', { className: 'form-control form-control-sm', value: info.title ?? '', maxLength: 120, ariaLabel: 'Title' });
      let over = false;
      const end = (keep) => { if (over) return; over = true; if (keep && field.value.trim() !== (info.title ?? '')) set({ title: field.value.trim() }); else showTitle(); };
      field.onkeydown = (e) => { if (e.key === 'Enter') end(true); else if (e.key === 'Escape') end(false); };
      field.onblur = () => end(true);
      title.replaceChildren(field); field.focus(); field.select();
    }
    title.ondblclick = (e) => { if (e.target.tagName !== 'INPUT') edit(); };
    showTitle();
    const tags = info.tags ?? [], add = h('input', { className: 'db-pill db-add', placeholder: '+ tag', maxLength: 31, ariaLabel: 'Add a tag' });
    add.onkeydown = (e) => { if (e.key !== 'Enter') return; const t = add.value.trim().toLowerCase(); if (t && !tags.includes(t)) set({ tags: [...tags, t] }); };
    return h('div', { className: 'db-about' }, title,
      h('div', { className: 'db-pills' }, categoryPill(info, set), readsPill(), commutesPill(),
        ...tags.map((t) => h('span', { className: 'badge rounded-pill db-pill is-tag' }, t, h('button', { type: 'button', ariaLabel: `Remove the tag ${t}`, textContent: '×', onclick: () => set({ tags: tags.filter((x) => x !== t) }) }))), add));
  }

  // ---- the buttons ----
  const label = () => { const n = names(model); for (const c of Object.values(model.cells)) if (!c.gone && !c.label) c.label = n.get(c.id); };
  const chosen = () => { const cells = win().quiverdcCells(), byKey = new Map(Object.values(model.cells).map((c) => [c.key, c])); return win().quiverdcSelection().map((i) => byKey.get(cells[i].key)).filter(Boolean); };
  // again: the drawing itself changes, so Quiver has to load it again.
  const act = (fn, { again = true } = {}) => async () => {
    if (busy || !ready() || expecting) return say('The editor is still loading.');
    sync(model, drawnNow());
    try { if (fn() !== false) { changedAt = 0; if (again) redraw(); await moved(); } } catch (e) { say(e.message); }
  };
  const oneArrow = () => { const [f, ...more] = chosen().filter((c) => c.kind === 'arrow'); return f && !more.length ? f : null; };
  const compose = act(() => {
    const [a, b, ...more] = chosen().filter((c) => c.kind === 'arrow');
    const [f, g] = a && b && a.tgt === b.src ? [a, b] : [b, a];
    if (!f || !g || more.length || f.tgt !== g.src) { say('Select two arrows, one ending where the other starts. Shift-click selects a second one.'); return false; }
    label();
    const id = model.next++;
    model.cells[id] = { id, key: null, kind: 'arrow', cat: f.cat, src: f.src, tgt: g.tgt, label: `${g.label} \\circ ${f.label}`, ...(f.src === g.tgt ? {} : { options: [0, { curve: 3 }] }) };
  });
  // Taking a functor: a window asks for the details, and says there what is wrong with them.
  const functor = () => {
    if (busy || !ready() || expecting) return say('The editor is still loading.');
    sync(model, drawnNow()); label();
    const picked = chosen(), from = picked[0]?.cat ?? model.current, ids = picked.map((c) => c.id), n = names(model), called = (id) => n.get(id);
    const cells = Object.values(model.cells).filter((c) => !c.gone && c.cat === from && (!ids.length || ids.includes(c.id))), f = cells.find((c) => c.kind === 'arrow'), x = cells.find((c) => c.kind === 'object');
    if (!cells.length) return say('Draw something first. A functor is applied to what is drawn.');
    say('');
    askFunctor({
      from, to: from === 'D' ? 'E' : 'D', ...(x || f ? { object: called(x?.id ?? f.src) } : {}), ...(f && { arrow: { name: called(f.id), src: called(f.src), tgt: called(f.tgt) } }),
      what: ids.length ? `the ${ids.length === 1 ? 'one thing' : `${ids.length} things`} selected` : `everything in ${inMath(from)}`,
      take: async (how) => {
        if (!applyFunctor(model, { ...how, chosen: ids }).length) throw new Error('There is nothing new to apply it to.');
        changedAt = 0; redraw(); await moved();
      },
    });
  };
  // How the drawing is read: as assumptions and a proof, or as one theorem or definition with nothing proved.
  const readAs = (kind) => act(() => { if (kind === 'proof') delete model.reads; else model.reads = kind; }, { again: false })();
  const suppose = (kind) => act(() => { const f = oneArrow(); if (!f) { say('Select one arrow.'); return false; } label(); assumeProperty(model, kind, f.id); });
  const fold = act(() => { const f = oneArrow(); if (!f) { say('Select one arrow: the algebra to fold into.'); return false; } label(); if (!addFold(model, f.id)) { say('That arrow is drawn already.'); return false; } });

  const identity = act(() => { const [x, ...more] = chosen(); if (!x || more.length || x.kind !== 'object') { say('Select one object.'); return false; } label(); if (addIdentity(model, x.id) === null) { say('Its identity is drawn already.'); return false; } });

  // In a proof there are only the buttons that make what follows from what is there; supposing more is for the theorem.
  const actions = h('div', { className: 'db-actions' });
  let shownActions = '';
  function fillActions() {
    const proof = proving(), initial = (model.properties ?? []).some((P) => P.kind === 'initial'), which = `${proof} ${initial}`;
    if (which === shownActions) return;
    shownActions = which;
    actions.replaceChildren(button('Take functor', functor, 'primary'), button('Compose', compose), ...(proof
      ? [button('Identity', identity), ...(initial ? [button('Fold into it', fold)] : [])]
      : [h('div', { className: 'dropup' }, h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary dropdown-toggle', textContent: 'Suppose', 'aria-expanded': 'false', 'data-bs-toggle': 'dropdown' }),
        h('ul', { className: 'dropdown-menu' }, choice('it is monic', false, suppose('mono')), choice('it is epic', false, suppose('epi')), choice('it is an initial algebra', false, suppose('initial')), choice('fold into it', false, fold)))]));
  }
  main.replaceChildren(h('div', { className: 'db' },
    h('div', { className: 'db-draw' },
      said, frame,
      actions),
    panel));
  show(pathOf(location.pathname) ?? '');
}
