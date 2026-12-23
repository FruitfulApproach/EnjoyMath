// Moves between pages without reloading, and keeps the address in its best form.
// Any code may still set location.hash = '#/…'; listeners wait for "routechange" on window.
import { toPath, toRoute, isPage } from './routes.js';

export const BASE = new URL('../../', import.meta.url).pathname;
if (!document.querySelector('base')) document.head.prepend(Object.assign(document.createElement('base'), { href: BASE }));

/** The route on screen, always as "#/…". */
export const here = () => toRoute(decodeURIComponent(location.pathname).slice(BASE.length), decodeURIComponent(location.hash));
/** The address to put in a link for a route. Other links pass through. */
export const url = (href) => (typeof href === 'string' && href.startsWith('#/') ? BASE + (toPath(href) ?? href) : href);
/** For HTML written elsewhere. */
export function cleanLinks(root) { for (const a of root.querySelectorAll('a[href^="#/"]')) a.setAttribute('href', url(a.getAttribute('href'))); return root; }

let last = null, show = () => {};
async function go(force = false) {
  const best = url(here());
  if (location.pathname + location.hash !== best) history.replaceState(null, '', best);
  if (!force && last === location.href) return;
  last = location.href;
  const canonical = document.querySelector('link[rel=canonical]');
  if (canonical) canonical.href = isPage(here()) ? new URL(best.split('#')[0], location.origin).href : new URL(BASE, location.origin).href;
  window.dispatchEvent(new Event('routechange'));
  await show();
}
/** Shows the current page again. */
export const reroute = () => go(true);

export function initNav(route) {
  show = route;
  cleanLinks(document);
  window.addEventListener('hashchange', () => go());
  window.addEventListener('popstate', () => go());
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const u = new URL(a.href, document.baseURI);
    if (u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
    const r = toRoute(decodeURIComponent(u.pathname).slice(BASE.length), decodeURIComponent(u.hash));
    if (!u.hash.startsWith('#/') && !isPage(r)) return; // a file
    e.preventDefault();
    if (u.href !== location.href) history.pushState(null, '', u.href);
    go();
  });
  return go(true);
}
