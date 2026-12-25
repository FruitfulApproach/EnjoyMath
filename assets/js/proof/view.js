// "#/proofs": the saved proofs, and the workspace where drawing in Quiver builds one.
import { getJson } from '../quiver.js';
import { withMath } from '../badges.js';
import { h, propose, noteField, noteValue } from '../propose.js';
import { theme, onTheme } from '../theme.js';
import { encode, fromUrl } from '../qjson.js';
import { slugify } from '../format.js';
import { newModel, sync, derive, names, assumeCommutes, applyFunctor, assumeProperty, addFold } from './session.js';
import { validateModel, proofFiles } from './saved.js';
import { specification, mmb, mm1 } from './mm0.js';
import { check } from './verify.js';
import { sentence, steps, story, assumptions } from './words.js';
import { lesson, stage, reached } from './lesson.js';

const KEPT = 'quiverdc.proving';
let current = null; // the workspace on screen
onTheme(() => current?.reload());

export async function proofsView(main, slug, mode) {
  current?.stop();
  current = null;
  if (!slug) return list(main);
  let model = null;
  if (slug !== 'new') model = validateModel(await getJson(`proof_db/${slug}.json`) ?? {});
  else { try { model = validateModel(JSON.parse(localStorage.getItem(KEPT))); } catch { model = null; } }
  if (mode === 'teach' && model) {
    // The saved proof is the answer; the reader starts from its hypotheses.
    const plan = lesson(model);
    current = workspace(main, stage(model, plan[0]?.at ?? model.log.length), slug, { answer: model, plan });
    return;
  }
  current = workspace(main, model ?? newModel(), slug);
}

async function list(main) {
  document.title = 'Proofs · QuiverDC';
  const all = (await getJson('proof_db/index.json')) ?? [];
  main.replaceChildren(h('div', { className: 'lede' },
    h('h1', { textContent: 'Proofs' }),
    h('p', { textContent: 'Draw a diagram. Each thing you draw is an assumption or a construction, and what follows is proved in Metamath Zero and checked by its verifier.' }),
    h('p', {}, h('a', { className: 'btn btn-success btn-lg', href: '#/proofs/new', textContent: 'Draw a proof', onclick: () => { try { localStorage.removeItem(KEPT); } catch { /* blocked */ } } })),
    h('ul', { className: 'proof-list' }, ...all.map((p) => h('li', {}, h('a', { href: `#/proofs/${p.slug}`, textContent: p.title || p.slug }), ' ', h('a', { className: 'quiet', href: `#/proofs/${p.slug}/teach`, textContent: 'Teach me this proof' }))))));
}

function workspace(main, model, slug, teach = null) {
  document.title = `${model.title || 'Draw a proof'} · QuiverDC`;
  const frame = h('iframe', { title: 'Quiver diagram editor', className: 'proof-frame' });
  const status = h('p', { className: 'proof-status', role: 'status' });
  const words = h('div', { className: 'proof-words' }), code = h('div', { className: 'proof-code', hidden: true });
  const said = h('p', { className: 'quiet', role: 'status' });
  // ---- teaching ----
  let lessonAt = 0;
  const card = teach && h('div', { className: 'teach-step', role: 'status' });
  /** Draws the answer as it stands before step k, and says what to do. */
  function lessonShow() {
    const { plan, answer } = teach, s = plan[lessonAt];
    if (!s) {
      card.replaceChildren(h('b', { textContent: plan.length ? 'Done. ' : 'Nothing to construct. ' }), withMath(plan.length ? 'You have rebuilt the proof.' : 'Everything follows once the hypotheses are drawn.'), ' ', h('a', { className: 'btn btn-sm btn-outline-primary', href: `#/proofs/${slug}`, textContent: 'See the saved proof' }));
      return;
    }
    card.replaceChildren(h('b', { textContent: `Step ${lessonAt + 1} of ${plan.length}. ` }), withMath(s.hint), ' ',
      h('button', { type: 'button', className: 'btn btn-sm btn-outline-primary', textContent: 'Show me', onclick: () => lessonNext(true) }));
  }
  function lessonNext(shown = false) {
    const { plan, answer } = teach;
    lessonAt++;
    const next = stage(answer, plan[lessonAt]?.at ?? answer.log.length);
    for (const k of Object.keys(model)) delete model[k];
    Object.assign(model, next);
    say(shown ? 'This is how it is done.' : 'Right.');
    lessonShow(); reload(); update();
  }
  /** After every change: has the reader done the step? */
  const lessonCheck = () => { if (teach && teach.plan[lessonAt] && reached(model, teach.answer, teach.plan[lessonAt].at)) lessonNext(); };
  const say = (text) => said.replaceChildren(withMath(text));
  const button = (text, act, kind = 'outline-primary') => h('button', { type: 'button', className: `btn btn-sm btn-${kind}`, textContent: text, onclick: act });

  // ---- the drawing and the model ----
  let expecting = model.cells && Object.values(model.cells).some((c) => !c.gone), order = [], shown = '', timer = 0, run = 0;
  const win = () => frame.contentWindow;
  const ready = () => !!win()?.quiverdcCells && !!win().quiverdcDiagram && win().document.querySelector('.loading-screen')?.classList.contains('hidden') !== false;
  /** Draws the model afresh. The cells get their new keys when the editor has them. */
  function reload() {
    const cells = Object.values(model.cells).filter((c) => !c.gone && c.kind !== 'other');
    const objects = cells.filter((c) => c.kind === 'object'), arrows = cells.filter((c) => c.kind === 'arrow' && !model.cells[c.src].gone && !model.cells[c.tgt].gone);
    const x0 = Math.min(0, ...objects.map((c) => c.x)), y0 = Math.min(0, ...objects.map((c) => c.y));
    const at = new Map(objects.map((c, i) => [c.id, i]));
    const q = objects.length ? [0, objects.length, ...objects.map((c) => [c.x - x0, c.y - y0, c.label, ...(c.options ?? [])]), ...arrows.map((c) => [at.get(c.src), at.get(c.tgt), c.label, ...(c.options ?? [])])] : null;
    order = [...objects, ...arrows].map((c) => c.id);
    expecting = !!order.length;
    frame.src = `quiver/index.html?t=${Date.now()}#theme=${theme()}${q ? `&q=${encode(q)}` : ''}`;
  }
  function drawnNow() {
    const q = fromUrl(win().quiverdcDiagram());
    return win().quiverdcCells().map((c, i) => ({ ...c, options: q?.[2 + i]?.slice(3).length ? q[2 + i].slice(3) : undefined }));
  }
  function poll() {
    if (!frame.isConnected) return stop();
    if (!ready()) return;
    if (expecting) {
      const cells = win().quiverdcCells();
      if (cells.length !== order.length) return;
      order.forEach((id, i) => { model.cells[id].key = cells[i].key; });
      expecting = false;
      win().quiverdcCentre?.();
    }
    const changed = sync(model, drawnNow()), named = nameUnnamed();
    if (changed || named || !shown) update();
  }
  const stop = () => { clearInterval(timer); document.body.classList.remove('is-proving'); document.removeEventListener('keydown', onKey); };
  /** Whatever has no name and is no longer selected gets the one the proof calls it by, so the two agree. */
  function nameUnnamed() {
    const picked = new Set(win().quiverdcSelection()), cells = win().quiverdcCells(), byKey = new Map(Object.values(model.cells).map((c) => [c.key, c])), n = names(model), labels = {};
    cells.forEach((d, i) => { const c = byKey.get(d.key); if (c && !c.label && c.kind !== 'other' && !picked.has(i)) { c.label = n.get(c.id); labels[i] = c.label; } });
    if (!Object.keys(labels).length) return false;
    win().quiverdcRelabel(labels);
    return true;
  }

  // ---- what it says ----
  function keep() { if (slug === 'new') { try { localStorage.setItem(KEPT, JSON.stringify(model)); } catch { /* full or blocked */ } } }
  async function update() {
    setTimeout(lessonCheck);
    keep();
    const d = derive(model), mine = ++run;
    shown = 'yes';
    const line = (text) => h('li', {}, withMath(text));
    const th = d.theorem;
    const assumed = assumptions(d.hyps, d.latex).map((x) => line(`${x}.`));
    words.replaceChildren(
      ...d.problems.map((p) => h('p', { className: 'alert alert-warning' }, withMath(p))),
      ...(th ? [
        h('h3', { textContent: 'Theorem' }), h('p', { textContent: 'Assume:' }), h('ul', {}, ...assumed),
        h('p', { textContent: 'Then:' }), h('ul', {}, ...d.goals.map((g) => line(`${sentence(g, d.latex)}.`))),
        h('h3', { textContent: 'Proof' }), h('ol', { className: 'proof-steps' }, ...steps(th, d.latex).map((s) => h('li', {}, withMath(`${s.text}`), h('span', { className: 'quiet', textContent: ` — ${s.why}${s.from.length ? ` (${s.from.join(', ')})` : ''}` })))),
      ] : [
        h('p', { textContent: assumed.length ? 'Nothing is proven yet: everything drawn is an assumption. Compose two arrows, or apply a functor.' : 'Double-click the grid to add an object. Drag from one object to another to draw an arrow.' }),
        assumed.length ? h('ul', {}, ...assumed) : '',
      ]),
      model.log.length ? h('details', {}, h('summary', { textContent: 'What you did' }), h('ol', {}, ...story(model, d).map(line))) : '');
    if (!th) { status.textContent = ''; status.className = 'proof-status'; code.replaceChildren(h('p', { textContent: 'There is no proof to show yet.' })); return; }
    const spec = specification(th), proof = mmb(th);
    const file = (name, body, type) => h('a', { className: 'btn btn-sm btn-outline-primary', textContent: name, download: name, href: URL.createObjectURL(new Blob([body], { type })) });
    code.querySelectorAll('a[download]').forEach((a) => URL.revokeObjectURL(a.href));
    code.replaceChildren(
      h('p', { className: 'proof-files' }, file(`${th.name}.mm0`, spec, 'text/plain'), file(`${th.name}.mm1`, mm1(th), 'text/plain'), file(`${th.name}.mmb`, proof, 'application/octet-stream')),
      h('h3', { textContent: 'Proof (MM1)' }), h('pre', { textContent: mm1(th) }),
      h('details', {}, h('summary', { textContent: 'Statement file (.mm0), with the axioms' }), h('pre', { textContent: spec })));
    status.textContent = 'Checking…';
    let ok = false;
    try { ok = await check(spec, proof); } catch (e) { console.error(e); if (mine === run) status.textContent = 'The verifier could not be loaded.'; return; }
    if (mine !== run) return;
    status.textContent = ok ? '✓ Checked by the MM0 verifier' : '✗ The MM0 verifier does not accept this. Please report it.';
    status.className = `proof-status ${ok ? 'is-ok' : 'is-bad'}`;
  }

  // ---- the buttons ----
  /** Arrows without a label get the stand-in the proof calls them by, before anything is built on them. */
  const label = () => { const n = names(model); for (const c of Object.values(model.cells)) if (!c.gone && !c.label) c.label = n.get(c.id); };
  const chosen = () => {
    const cells = win().quiverdcCells(), byKey = new Map(Object.values(model.cells).map((c) => [c.key, c]));
    return win().quiverdcSelection().map((i) => byKey.get(cells[i].key)).filter(Boolean);
  };
  const act = (fn) => () => {
    if (!ready() || expecting) return say('The editor is still loading.');
    sync(model, drawnNow());
    try { if (fn() !== false) { reload(); update(); } } catch (e) { say(e.message); }
  };
  const compose = act(() => {
    const [a, b, ...more] = chosen().filter((c) => c.kind === 'arrow');
    const [f, g] = a && b && a.tgt === b.src ? [a, b] : [b, a];
    if (!f || !g || more.length || f.tgt !== g.src) { say('Select two arrows, one ending where the other starts. Shift-click selects a second one.'); return false; }
    label();
    const id = model.next++;
    model.cells[id] = { id, key: null, kind: 'arrow', cat: f.cat, src: f.src, tgt: g.tgt, label: `${g.label} \\circ ${f.label}`, ...(f.src === g.tgt ? {} : { options: [0, { curve: 3 }] }) };
    model.log.push({ add: id });
    say(`Composed: $${model.cells[id].label}$.`);
  });
  const commute = act(() => {
    label();
    const n = assumeCommutes(model);
    say(n ? `Assumed ${n} ${n === 1 ? 'equation' : 'equations'} between paths.` : 'There are no new parallel paths to make equal.');
  });
  const fName = h('input', { className: 'form-control form-control-sm', value: 'F', maxLength: 20, ariaLabel: 'Name of the functor' });
  const fTo = h('input', { className: 'form-control form-control-sm', value: 'D', maxLength: 20, ariaLabel: 'Category it goes to' });
  const functor = act(() => {
    const picked = chosen(), from = picked[0]?.cat ?? model.current, name = fName.value.trim(), to = fTo.value.trim();
    if (!name || !to) { say('Name the functor and the category it goes to.'); return false; }
    label();
    const made = applyFunctor(model, { name, from, to, chosen: picked.map((c) => c.id) });
    if (!made.length) { say('There is nothing new to apply it to.'); return false; }
    say(`Applied $${name}$.`);
  });
  const oneArrow = () => { const [f, ...more] = chosen().filter((c) => c.kind === 'arrow'); return f && !more.length ? f : null; };
  const suppose = (kind, word) => act(() => {
    const f = oneArrow();
    if (!f) { say('Select one arrow.'); return false; }
    label();
    say(assumeProperty(model, kind, f.id) ? `Supposed: $${f.label}$ is ${word}.` : `$${f.label}$ is no longer supposed to be ${word}.`);
  });
  const fold = act(() => {
    const f = oneArrow();
    if (!f) { say('Select one arrow: the algebra to fold into.'); return false; }
    label();
    const made = addFold(model, f.id);
    if (!made) { say('That arrow is drawn already.'); return false; }
    say(`Drawn: $${made.label}$, the one homomorphism into $${f.label}$. Apply the functor to it to see its square.`);
  });
  const category = h('input', { className: 'form-control form-control-sm', value: model.current, maxLength: 20, ariaLabel: 'Category new objects belong to', onchange: (e) => { model.current = e.target.value.trim() || 'C'; if (!model.categories.includes(model.current)) model.categories.push(model.current); keep(); } });
  const title = h('input', { className: 'form-control proof-title', value: model.title, maxLength: 60, placeholder: 'Name of this proof', ariaLabel: 'Name of this proof', oninput: (e) => { model.title = e.target.value; keep(); }, onchange: () => update() });
  const clear = () => { if (Object.keys(model.cells).length && !confirm('Start again with an empty diagram?')) return; Object.assign(model, newModel()); title.value = ''; category.value = model.current; say(''); reload(); update(); };
  const save = () => {
    sync(model, drawnNow());
    let files;
    try { files = proofFiles(model); } catch { return say('Prove something first: compose two arrows, or apply a functor.'); }
    if (!slugify(model.title)) { title.focus(); return say('Give the proof a name first.'); }
    propose({
      title: 'Add this proof to the database',
      body: [h('pre', { className: 'proof-pre', textContent: files.mm1 }), noteField()],
      build: () => ({ meta: { action: 'add-proof', name: model.title.trim() }, blocks: { proof: JSON.stringify(model, (k, x) => (k === 'key' ? null : x)) }, note: noteValue() }),
    });
  };

  const tab = (text, panel, other, on) => {
    const b = h('button', { type: 'button', className: `nav-link${on ? ' active' : ''}`, textContent: text, onclick: () => { panel.hidden = false; other.hidden = true; b.parentNode.parentNode.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); } });
    return h('li', { className: 'nav-item' }, b);
  };
  // The editor has the whole window: the site's bar is folded to its menu button, and the proof is a panel over the drawing.
  const panel = h('aside', { className: 'proving-proof', hidden: true, ariaLabel: 'The proof' });
  const opener = button('Proof', () => show(panel.hidden), 'primary');
  opener.ariaExpanded = 'false';
  const show = (yes) => { panel.hidden = !yes; opener.ariaExpanded = String(yes); opener.classList.toggle('active', yes); if (yes) panel.querySelector('button').focus(); else opener.focus(); };
  const onKey = (e) => { if (e.key === 'Escape' && !panel.hidden) show(false); };
  document.addEventListener('keydown', onKey);
  document.body.classList.add('is-proving');
  window.addEventListener('routechange', () => { if (!frame.isConnected) stop(); }, { once: true });
  main.replaceChildren(h('div', { className: 'proving' },
    h('div', { className: 'proving-draw' },
      h('div', { className: 'proving-bar' }, title, h('label', {}, 'New objects in ', category), button('Start again', clear, 'link')),
      h('div', { className: 'proving-bar' },
        button('Compose', compose), button('Make it commute', commute),
        h('span', { className: 'proving-functor' }, button('Apply functor', functor), fName, ' to ', fTo)),
      h('div', { className: 'proving-bar' }, h('span', { textContent: 'Suppose the selected arrow is' }),
        button('monic', suppose('mono', 'monic')), button('epic', suppose('epi', 'epic')), button('an initial algebra', suppose('initial', 'an initial algebra')),
        button('Fold into the selected algebra', fold),
        slug !== 'new' && !teach ? h('a', { className: 'btn btn-sm btn-outline-primary', href: `#/proofs/${slug}/teach`, textContent: 'Teach me this proof' }) : '',
        h('span', { className: 'proving-right' }, status, opener)),
      card || '',
      said, frame),
    Object.assign(panel, {}),
  ));
  panel.append(
      h('div', { className: 'proving-top' }, button('Close', () => show(false)), button('Save to the database…', save, 'success')),
      h('ul', { className: 'nav nav-tabs' }, tab('In words', words, code, true), tab('MM0', code, words, false)),
      words, code);
  // One strip of tools, as few rows as the window allows.
  const draw = main.querySelector('.proving-draw'), tools = h('div', { className: 'proving-tools' });
  draw.prepend(tools);
  tools.append(...draw.querySelectorAll(':scope > .proving-bar'));
  if (teach) { document.title = `Learn: ${teach.answer.title} · QuiverDC`; lessonShow(); }
  reload();
  timer = setInterval(poll, 300);
  return { stop, reload: () => { if (ready() && !expecting) sync(model, drawnNow()); reload(); } };
}
