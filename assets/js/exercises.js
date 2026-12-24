// Exercises are worked on in a panel over the lower half of the window, one at a time like slides,
// so that the diagrams above stay in view. You go forward once you have written an answer and marked it finished.
import { h } from './propose.js';
import { split } from './split.js';
import { progress } from './progress.js';

let open = null; // the panel on screen
export function closeExercises() { open?.close(); }
window.addEventListener('routechange', closeExercises);

/** sections: the .stmt elements of a page's exercises, in order. keys: where each answer is kept. preview(view, source) draws an answer. */
export function exercises(sections, keys, preview) {
  const state = progress(keys), refresh = [];
  const items = sections.map((s) => ({ label: s.querySelector('.stmt-tag').textContent, name: s.querySelector('.stmt-name')?.textContent ?? '', blk: s.closest('.blk') ?? s, prompt: [...s.querySelector('.stmt-body').childNodes].filter((n) => !n.classList?.contains('working-slot')) }));

  // Exercises in a row share one line on the page.
  const runs = [];
  items.forEach((x, i) => { const last = runs.at(-1); let before = x.blk.previousElementSibling; while (before?.hidden) before = before.previousElementSibling; if (last && items[last.to - 1].blk === before) last.to = i + 1; else runs.push({ from: i, to: i + 1 }); });
  for (const run of runs) {
    const { from, to } = run, n = to - from, first = items[from];
    const status = h('span', { className: 'quiet' }), go = h('button', { type: 'button', className: 'btn', onclick: () => openAt(state.next(from, to)) });
    run.el = h('div', { className: 'ex-line' }, h('div', {}, h('b', { textContent: n > 1 ? `${n} exercises` : first.label }), n === 1 && first.name ? h('span', { textContent: first.name }) : null, status), go);
    refresh.push(() => {
      const k = state.count(from, to);
      status.textContent = k === n ? 'Finished' : n > 1 ? `${k} of ${n} finished` : state.text(from).trim() ? 'Started' : 'Not started';
      go.textContent = k === n ? 'Look again' : k || state.text(state.next(from, to)).trim() ? 'Continue' : n > 1 ? 'Start the exercises' : 'Open the exercise';
      go.className = `btn ${k === n ? 'btn-outline-primary' : 'btn-success'}`;
      run.el.classList.toggle('is-done', k === n);
    });
    // The comment button of a passage lives in its block, so blocks stay and only the text moves to the panel.
    sections[from].replaceWith(run.el);
    for (let i = from + 1; i < to; i++) { sections[i].remove(); items[i].blk.hidden = true; }
  }
  const update = () => refresh.forEach((f) => f());
  update();

  function openAt(start) {
    closeExercises();
    const back = document.activeElement;
    let at = start;
    const title = h('h2', { id: 'ex-title' }), count = h('span', { className: 'quiet' }), bar = h('div', { className: 'ex-bar', ariaHidden: 'true' }, ...items.map(() => h('i')));
    const slide = h('div', { className: 'ex-slide' });
    const prev = h('button', { type: 'button', className: 'btn btn-outline-primary', textContent: '← Back', onclick: () => show(at - 1) });
    const next = h('button', { type: 'button', className: 'btn btn-success', onclick: () => (at === items.length - 1 ? close() : show(at + 1)) });
    const tick = h('input', { type: 'checkbox', className: 'form-check-input', id: 'ex-done', onchange: () => { state.finish(at, tick.checked); sync(); } });
    const hint = h('span', { className: 'quiet', role: 'status' });
    const panel = h('section', { className: 'ex-panel', role: 'dialog', tabIndex: -1 },
      h('header', { className: 'ex-head' }, title, count, h('button', { type: 'button', className: 'btn-close', ariaLabel: 'Close the exercises', onclick: () => close() })), bar, slide,
      h('footer', { className: 'ex-foot' }, prev, h('div', { className: 'form-check' }, tick, h('label', { className: 'form-check-label', htmlFor: 'ex-done', textContent: 'I have finished this exercise' })), hint, next));
    panel.setAttribute('aria-labelledby', 'ex-title');

    function sync() {
      const written = state.text(at).trim() !== '', done = state.done(at);
      tick.disabled = !written; tick.checked = done;
      prev.disabled = at === 0; next.disabled = !done;
      next.textContent = at === items.length - 1 ? 'Finish' : 'Forward →';
      hint.textContent = done ? 'Saved in this browser only.' : written ? 'Tick the box to go forward.' : 'Write your answer to go forward.';
      [...bar.children].forEach((x, i) => { x.className = i === at ? 'is-on' : state.done(i) ? 'is-done' : ''; });
      update();
    }
    function show(i) {
      at = i;
      const x = items[i], area = h('textarea', { placeholder: 'Your proof goes here. Markdown and $…$ work.', value: state.text(i) });
      area.setAttribute('aria-label', 'Your answer');
      area.addEventListener('input', () => { const ok = state.write(at, area.value); sync(); if (!ok) hint.textContent = 'This browser won’t save your answer.'; });
      title.textContent = x.name ? `${x.label}: ${x.name}` : x.label;
      count.textContent = `${i + 1} of ${items.length}`;
      slide.replaceChildren(h('div', { className: 'ex-prompt prose' }, ...x.prompt), split(area, preview));
      slide.scrollTop = 0;
      sync(); reveal(i);
      area.focus({ preventScroll: true });
    }
    /** Brings what the exercise is about into the half above the panel. */
    function reveal(i) {
      const chain = document.querySelector('main > .chain'), top = document.querySelector('.site-bar').offsetHeight + 12;
      const line = runs.find((r) => i >= r.from && i < r.to).el, by = chain ? chain.getBoundingClientRect().top - top : line.getBoundingClientRect().bottom - (panel.getBoundingClientRect().top - 12);
      window.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function close() {
      if (open !== me) return;
      open = null; panel.remove(); document.body.classList.remove('has-exercises');
      if (back?.isConnected) back.focus({ preventScroll: true });
    }
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    const me = { close };
    open = me;
    document.body.append(panel);
    document.body.classList.add('has-exercises');
    show(start);
  }
}
