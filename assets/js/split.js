// Every prose editor: source on the left, preview on the right.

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
  return box;
}
