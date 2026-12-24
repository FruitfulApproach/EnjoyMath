// The address of everything. Inside the app a route is written "#/rules/snake-lemma". What a reader can link to
// has a page of its own at rules/snake-lemma/, because search engines see one page where addresses differ only after "#".
// Forms and editors keep their "#". Shared with tools/prerender.mjs.
const PAGES = new Set(['read', /* JOURNAL OFF: 'journal', */ 'rules', 'chases', 'tags', 'categories', 'functors', 'graph', 'diagrams']);

/** "#/rules/x" -> "rules/x/", "#/" -> "", and null for a route without a page. */
export function toPath(route) {
  const m = route.match(/^#\/(.*)$/);
  if (!m) return null;
  if (m[1] === '') return '';
  const [path, spot] = m[1].replace(/\/+$/, '').split('@');
  if (!PAGES.has(path.split('/')[0]) || (path.startsWith('graph/')) || !/^[a-z0-9/_-]+$/i.test(path)) return null;
  return `${path}/${spot ? `#s-${spot}` : ''}`;
}
/** The other way round: what comes after the site's own address, and the part after "#". */
export function toRoute(path, hash = '') {
  if (hash.startsWith('#/')) return hash;
  const clean = path.replace(/(?:^|\/)index\.html$/, '').replace(/^\/+|\/+$/g, ''), spot = hash.match(/^#s-([0-9a-f]{12})$/)?.[1];
  return `#/${clean}${spot ? `@${spot}` : ''}`;
}
export const isPage = (route) => toPath(route) !== null;
