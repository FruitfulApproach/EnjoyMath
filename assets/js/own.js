// The prose that belongs to a thing itself: what a rule says, the idea of a proof, what a category, a functor or a topic is.
// It is kept in the file of that thing, shown as its first remark, and written in the same editor as every other remark.
import { siteFetch } from './source.js';
import { h } from './propose.js';
import { frontMatter } from './format.js';
import { renderInto } from './render.js';
import { validateRule } from './rule.js';
import { validateChase } from './chase.js';
import { plainName, validateCategory } from './categories.js';
import { validateFunctor } from './functors.js';
import { tagSlug, validateTag } from './tags.js';
import { topics } from './badges.js';
import { validateAdjunction } from './adjunctions.js';
import { blobSha } from './blob.js';

const KINDS = {
  rule_db: { title: 'What it says', check: validateRule, block: 'rule', action: 'edit-rule', name: (x) => x.title },
  chase_db: { title: 'The idea of the proof', check: validateChase, block: 'chase', action: 'edit-chase', name: (x) => x.title },
  cat_db: { title: 'What it is', check: validateCategory, block: 'category', action: 'edit-category', name: (x) => x.name },
  fct_db: { title: 'What it does', check: validateFunctor, block: 'functor', action: 'edit-functor', name: (x) => x.name },
  adj_db: { title: 'What it says', check: validateAdjunction, block: 'adjunction', action: 'edit-adjunction', name: (x) => x.name },
  tag_db: { title: 'What it is about', check: validateTag, block: 'tag', action: 'edit-tag', name: (x) => x.name },
};
const PATH = /^(?:(?:rule|cat|fct|adj|tag)_db\/[a-z0-9-]+|chase_db\/[a-z0-9-]+\/[a-z0-9-]+)\.json$/;

/** The remark of a thing, always unfolded. opts go to renderInto. */
export function ownRemark(path, text, opts = {}) {
  if (!text) return null;
  const body = h('div', { className: 'prose' });
  renderInto(body, text, opts);
  return h('section', { className: 'remark is-own' }, h('div', { className: 'remark-head' }, h('span', { className: 'remark-kind', textContent: 'Remark' }), h('span', { className: 'remark-title', textContent: KINDS[path.split('/')[0]].title }),
    h('a', { className: 'remark-edit', href: `#/edit/remark/${path}`, textContent: 'Edit', ariaLabel: 'Edit this remark' })), body);
}

/** For the editor: what is there now, and the change a new text makes. */
export async function loadOwn(path) {
  const kind = KINDS[path.split('/')[0]];
  if (!kind || !PATH.test(path) || path.endsWith('/index.json')) throw new Error('404');
  const r = await siteFetch(path, { cache: 'no-cache' });
  // A topic that is in use but has no file yet gets one when it is described.
  const unnamed = !r.ok && path.startsWith('tag_db/') && topics().find((t) => `tag_db/${tagSlug(t.tag)}.json` === path);
  if (unnamed) return { path, title: kind.title, text: '', base: null, name: unnamed.tag, build(text) {
    let next; try { next = validateTag({ name: unnamed.tag, description: text.trim() }); } catch (e) { return e.message; }
    return next.description ? { meta: { action: 'add-tag', name: next.name }, blocks: { tag: JSON.stringify(next, null, 1) } } : 'Nothing has changed yet.';
  } };
  if (!r.ok) throw new Error('404');
  const source = (await r.text()).replace(/\r\n?/g, '\n'), old = kind.check(JSON.parse(source)), name = kind.name(old);
  return {
    path, title: kind.title, text: old.description ?? '', base: await blobSha(source), name: path.startsWith('cat_db') ? plainName(name) : name,
    build(text, base) {
      let next;
      try { next = kind.check({ ...old, description: text.trim() }); } catch (e) { return e.message; }
      if (JSON.stringify(next) === JSON.stringify(old)) return 'Nothing has changed yet.';
      return { meta: { action: kind.action, path, name, base }, blocks: { [kind.block]: JSON.stringify(next, null, 1) } };
    },
  };
}
