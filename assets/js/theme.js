// Light and dark. The choice is remembered; until one is made, the system decides.
export const theme = () => document.documentElement.dataset.bsTheme;
const listeners = [];
export const onTheme = (fn) => listeners.push(fn);

/** Quiver embeds carry their theme in the address. */
export const themed = (src) => src.replace(/&theme=\w+/, '') + (theme() === 'dark' ? '&theme=dark' : '');

function set(t) {
  if (t === theme()) return;
  document.documentElement.dataset.bsTheme = t;
  sync();
  for (const f of document.querySelectorAll('iframe.quiver-embed')) {
    if (!f.src) continue;
    const next = f.cloneNode(); // changing only the part after # would not reload it
    next.src = themed(f.src);
    f.replaceWith(next);
  }
  listeners.forEach((fn) => fn(t));
}
const sync = () => document.getElementById('theme-toggle').setAttribute('aria-checked', String(theme() === 'dark'));

export function initTheme() {
  sync();
  document.getElementById('theme-toggle').onclick = () => {
    const t = theme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('enjoymath.theme', t); } catch { /* lasts for this visit */ }
    set(t);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    try { if (localStorage.getItem('enjoymath.theme')) return; } catch { /* follow the system */ }
    set(e.matches ? 'dark' : 'light');
  });
}
