// Who proposed what, by GitHub account. credits.json is written by the workflow when a proposal is applied.
export const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;

let all = {};
export const setCredits = (c) => { all = c; };
export const creditsOf = (path) => (Array.isArray(all[path]) ? all[path] : []).filter((c) => LOGIN.test(c.login ?? ''));

/** A person: picture and name, linked to their GitHub page. */
export function person(login) {
  if (!LOGIN.test(login)) return document.createTextNode(login);
  const a = document.createElement('a'), img = document.createElement('img');
  Object.assign(a, { className: 'person', href: `https://github.com/${login}`, target: '_blank', rel: 'noopener', title: `${login} on GitHub` });
  Object.assign(img, { src: `https://github.com/${login}.png?size=48`, alt: '', width: 20, height: 20, loading: 'lazy', onerror: () => img.remove() });
  a.append(img, login);
  return a;
}

/** "By @a, with edits by @b, @c", or null where nothing is recorded. */
export function credit(path) {
  const list = creditsOf(path), by = list.find((c) => !c.edit)?.login;
  const editors = [...new Set(list.filter((c) => c.edit).map((c) => c.login))].filter((l) => l !== by);
  if (!by && !editors.length) return null;
  const p = document.createElement('p');
  p.className = 'credit';
  if (by) p.append('By ', person(by));
  editors.forEach((l, i) => p.append(i ? ', ' : by ? ' with edits by ' : 'Edited by ', person(l)));
  return p;
}
