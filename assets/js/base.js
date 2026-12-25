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

const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
export const owner = config.owner || host?.[1] || '';
export const repo = config.owner || !host ? config.repo : (location.pathname.split('/')[1] || `${owner}.github.io`);
export const repoUrl = owner && `https://github.com/${owner}/${repo}`;
