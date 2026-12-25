// Where the site lives, and small things every page part uses.
import config from '../../config.js';
export const BASE = new URL('../../', import.meta.url).pathname;

export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k in e && !['list', 'form'].includes(k)) e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat().filter((k) => k !== null && k !== undefined && k !== false));
  return e;
};
/** Text with mathematics between $ signs, typeset. */
export const withMath = (text) => h('span', { className: 'with-math' }, ...String(text).split('$').flatMap((x, i, all) => {
  if (!x) return [];
  if (!(i % 2) || i === all.length - 1) return [i % 2 ? `$${x}` : x];
  const s = h('span'); katex.render(x, s, { throwOnError: false, macros: { ...config.macros } }); return [s];
}));

/** Debug mode, from the settings menu: internal names of steps and folders are shown. */
export const debug = () => 'debug' in document.documentElement.dataset;
export function initSettings() {
  const menu = document.getElementById('settings'), box = document.getElementById('set-debug');
  box.checked = debug();
  box.onchange = () => {
    if (box.checked) document.documentElement.dataset.debug = ''; else delete document.documentElement.dataset.debug;
    try { localStorage.setItem('quiverdb.debug', box.checked ? 'on' : 'off'); } catch { /* lasts for this visit */ }
    window.dispatchEvent(new Event('quiverdb:debug'));
  };
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
}

const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
export const owner = config.owner || host?.[1] || '';
export const repo = config.owner || !host ? config.repo : (location.pathname.split('/')[1] || `${owner}.github.io`);
export const repoUrl = owner && `https://github.com/${owner}/${repo}`;
