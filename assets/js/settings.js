// Per-browser preferences, behind the gear in the header.
const KEY = 'enjoymath.grid';

export function initSettings() {
  const box = document.getElementById('set-grid');
  try { box.checked = localStorage.getItem(KEY) === 'on'; } catch { /* off */ }
  box.onchange = () => {
    try { localStorage.setItem(KEY, box.checked ? 'on' : 'off'); } catch { /* lasts for this visit */ }
    document.getElementById('quiver-frame').contentWindow?.enjoymathGrid?.(box.checked);
  };
}
