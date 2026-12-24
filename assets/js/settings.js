// Per-browser preferences, behind the gear in the header.
const KEY = 'enjoymath.grid';

/** How many consecutive steps of a proof are on screen at once, so earlier ones need not be remembered. */
const SHOWN = 'enjoymath.shown', USUAL = 3;
export const MOST = 8;
let shown = null;
export function stepsShown() {
  if (shown === null) {
    let n = 0;
    try { n = Number(localStorage.getItem(SHOWN)); } catch { /* the usual */ }
    shown = Number.isInteger(n) && n >= 1 && n <= MOST ? n : USUAL;
  }
  return shown;
}
export function setStepsShown(n) {
  shown = n;
  try { localStorage.setItem(SHOWN, n); } catch { /* lasts for this visit */ }
  dispatchEvent(new Event('stepsshown'));
}

export function initSettings() {
  const steps = document.getElementById('set-steps');
  steps.append(...Array.from({ length: MOST }, (_, k) => new Option(k + 1, k + 1)));
  steps.value = stepsShown();
  steps.onchange = () => setStepsShown(Number(steps.value));
  addEventListener('stepsshown', () => { steps.value = stepsShown(); });
  const box = document.getElementById('set-grid');
  try { box.checked = localStorage.getItem(KEY) === 'on'; } catch { /* off */ }
  box.onchange = () => {
    try { localStorage.setItem(KEY, box.checked ? 'on' : 'off'); } catch { /* lasts for this visit */ }
    document.getElementById('quiver-frame').contentWindow?.enjoymathGrid?.(box.checked);
  };
}
