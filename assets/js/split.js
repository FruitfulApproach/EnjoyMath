// Every prose editor: source on the left, preview on the right, across the whole window.

/** Stretch el to the full width of the window, wherever it sits. */
export function bleed(el) {
  const fit = () => {
    const parent = el.parentElement;
    if (!parent?.clientWidth) return;
    const left = parent.getBoundingClientRect().left + parent.clientLeft + parseFloat(getComputedStyle(parent).paddingLeft);
    el.style.marginLeft = `${-left}px`;
    // The prover's side panel takes its own share of the window.
    const panel = innerWidth >= 1200 && document.body.classList.contains('has-panel') && el.closest('main') ? document.getElementById('rules-panel')?.offsetWidth ?? 0 : 0;
    el.style.width = `${document.documentElement.clientWidth - panel}px`;
  };
  // Also runs when el first gets a size, and again when a hidden box around it is shown.
  const watch = new ResizeObserver(() => {
    if (!el.isConnected) return;
    if (!el.dataset.watched) { el.dataset.watched = '1'; watch.observe(el.parentElement); watch.observe(document.documentElement); }
    fit();
  });
  watch.observe(el);
  return el;
}

/** area: a textarea. render(view, source) draws the preview. */
export function split(area, render) {
  const view = document.createElement('div');
  view.className = 'split-view prose';
  view.setAttribute('aria-label', 'Preview');
  const box = document.createElement('div');
  box.className = 'split';
  const source = document.createElement('div');
  source.className = 'split-src';
  source.append(area);
  box.append(source, view);
  let timer;
  box.redraw = () => render(view, area.value);
  area.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(box.redraw, 150); });
  box.redraw();
  return bleed(box);
}
