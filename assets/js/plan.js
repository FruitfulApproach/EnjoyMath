// What a proposal does to the files of the site. Used by the workflow, which then does it, and by the browser, which shows it at once.
import { frontMatter, slugify, metaPath, RULE_PATH, PAGE_PATH, DIAGRAM_PATH } from './format.js';
import { canonicalKey } from './canon.js';
import { validate } from './qjson.js';
import { validateCategory, plainName, named, SLUG } from './categories.js';
import { hasCycle, CYCLE_NOTE } from './cycles.js';
import { validateFunctor } from './functors.js';
import { validateChase, CHASE_PATH } from './chase.js';
import { validateCitation } from './cite.js';
import { validateTag, validateTags, tagSlug, splitTags, statements, TAGGABLE } from './tags.js';
import { validateRule } from './rule.js';
import { parseAbout } from './about.js';
import { mismatch, validateAdjunction } from './adjunctions.js';
import { folders } from './site.js';
import { proofFiles } from './proof/saved.js';

export class Refusal extends Error {}
const refuse = (why) => { throw new Refusal(why); };
const lf = (s) => s.replace(/\r\n?/g, '\n');
const endNL = (s) => lf(s).replace(/\n*$/, '\n');

/**
 * What a proposal would do: [{path, before, after}]. Touches nothing.
 * files: Map of path -> text. blob(text): the name git gives a file. merge(current, proposed, base): for a page that has moved on.
 */
export function plan(files, { meta, blocks }, { blob, merge }) {
  const { has, list: listed } = folders(files), names = (dir) => listed(dir).filter((e) => !e.dir).map((e) => e.name);
  const need = (label) => blocks[label] ?? refuse(`The issue has no "${label}" block.`);
  const page = () => (typeof meta.path === 'string' && PAGE_PATH.test(meta.path) ? meta.path : refuse('That is not a page in content/.'));
  // A remark may only be about things that exist.
  const placed = (text) => {
    const { about } = frontMatter(text).data;
    if (!about) return text;
    let list; try { list = parseAbout(about); } catch (e) { refuse(e.message); }
    for (const { path } of list) if (!has(path)) refuse(`The remark is about \`${path}\`, which does not exist (any more).`);
    return text;
  };
  const read = (p) => {
    if (!has(p)) refuse(`\`${p}\` does not exist (any more).`);
    return lf(files.get(p));
  };
  // The badges: does it commute, and in which existing categories is it valid?
  const details = (q, tags, name) => {
    if (typeof meta.commutes !== 'boolean') refuse('The issue does not say whether the diagram commutes.');
    if (meta.commutes && hasCycle(q)) refuse(CYCLE_NOTE);
    const cats = meta.categories;
    if (!Array.isArray(cats) || !cats.length || cats.length > 50) refuse('The diagram needs at least one category.');
    for (const c of cats) if (typeof c !== 'string' || !SLUG.test(c) || !has(`cat_db/${c}.json`)) refuse(`There is no category “${String(c).replace(/[^\w-]/g, '').slice(0, 40)}” yet. Add it first.`);
    let label = {};
    try { label = named({ name }); } catch (e) { refuse(e.message); }
    return JSON.stringify({ ...label, commutes: meta.commutes, categories: [...new Set(cats)], ...(tags && { tags }) }) + '\n';
  };
  const diagram = () => (DIAGRAM_PATH.test(meta.path ?? '') && !/\/index\.json$/.test(meta.path) ? meta.path : refuse('That is not a diagram in cd_db/.'));
  const known = (list) => { const bib = has('bib_db.json') ? JSON.parse(files.get('bib_db.json')) : {}; for (const c of list ?? []) if (c.source && !Object.hasOwn(bib, c.source)) refuse(`There is no work “${c.source}” in bib_db.json. Describe it in words instead.`); };
  // Tags that are used for the first time get a file of their own.
  const register = (list) => list.flatMap((t) => {
    const path = `tag_db/${tagSlug(t.name)}.json`, have = has(path) ? JSON.parse(read(path)).name : null;
    if (!tagSlug(t.name) || (have && have.toLowerCase() !== t.name.toLowerCase())) refuse(`The tag “${t.name}” is too close to “${have}”. Use that one, or pick another name.`);
    return have ? [] : [{ path, before: null, after: JSON.stringify(t, null, 1) + '\n' }];
  });
  // Remarks on a file that moves go with it.
  const follow = (from, to) => {
    return names('content/remarks').filter((f) => f.endsWith('.md')).flatMap((f) => {
      const path = `content/remarks/${f}`, before = read(path), after = before.replace(/^about: .*$/m, (l) => l.split(from).join(to));
      return after === before ? [] : [{ path, before, after }];
    });
  };
  const factors = (c) => { for (const s of c.product?.of ?? []) if (!has(`cat_db/${s}.json`)) refuse(`There is no category “${s}” yet. Add it first.`); };
  switch (meta.action) {
    case 'add-tag': {
      let t;
      try { t = validateTag(JSON.parse(need('tag'))); } catch (e) { refuse(e.message); }
      const [c] = register([t]);
      if (!c) refuse(`There is already a tag “${t.name}”.`);
      return [{ ...c, after: JSON.stringify(t, null, 1) + '\n' }];
    }
    case 'edit-tag': { // its title or its remark; the name stays
      if (!/^tag_db\/[a-z0-9-]+\.json$/.test(meta.path ?? '')) refuse('That is not a topic in tag_db/.');
      const before = read(meta.path), was = JSON.parse(before);
      if (meta.base !== blob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let t; try { t = validateTag(JSON.parse(need('tag'))); } catch (e) { refuse(e.message); }
      if (t.name !== was.name) refuse('A topic keeps its name.');
      return [{ path: meta.path, before, after: JSON.stringify(t, null, 1) + '\n' }];
    }
    case 'edit-tags': {
      const p = String(meta.path ?? ''), names = (l) => (l === undefined ? [] : Array.isArray(l) && l.length <= 20 ? l.map(String) : refuse('The list of tags is malformed.'));
      let add, off;
      try { add = names(meta.add).map((n) => validateTag({ name: n })); off = validateTags(names(meta.remove)) ?? []; } catch (e) { refuse(e.message); }
      const change = (old = []) => {
        const now = [...old.filter((t) => !off.includes(t)), ...add.map((t) => t.name.toLowerCase())];
        let next; try { next = validateTags(now) ?? []; } catch (e) { refuse(e.message); }
        if (next.join() === old.join()) refuse('It has exactly these tags already.');
        return next;
      };
      const done = (path, before, after) => [{ path, before, after }, ...register(add)];
      if ((RULE_PATH.test(p) && p !== 'rule_db/index.json') || CHASE_PATH.test(p)) {
        const before = read(p), old = JSON.parse(before);
        return done(p, before, ruleText((RULE_PATH.test(p) ? validateRule : validateChase)({ ...old, tags: change(old.tags) })));
      }
      if (DIAGRAM_PATH.test(p) && !/\/index\.json$/.test(p)) {
        read(p);
        const side = metaPath(p), before = has(side) ? read(side) : null, { tags: old, ...rest } = before ? JSON.parse(before) : { commutes: true, categories: ['any'] }, tags = change(old);
        return done(side, before, JSON.stringify({ ...rest, ...(tags.length && { tags }) }) + '\n');
      }
      if (!PAGE_PATH.test(p)) refuse('Tags go on rules, proofs, diagrams, pages and the statements on pages.');
      const before = read(p);
      if (meta.key !== undefined || meta.statement !== undefined) {
        if (!TAGGABLE.includes(meta.statement)) refuse('That is not a statement that can have tags.');
        const hits = statements(before).filter((s) => s.kind === meta.statement && s.key === meta.key);
        if (hits.length !== 1) refuse(hits.length ? 'The page has this statement twice.' : 'That statement has changed since the proposal was written.');
        const [s] = hits, tags = change(s.tags), line = [s.colons, s.kind, s.name, tags.length ? `{tags: ${tags.join(', ')}}` : ''].filter(Boolean).join(' ');
        return done(p, before, before.slice(0, s.at) + line + before.slice(s.at + s.line.length));
      }
      const { data, body } = frontMatter(before), tags = change(data.tags ? splitTags(data.tags) : []), row = tags.length ? `tags: ${tags.join(', ')}\n` : '';
      const head = before.slice(0, before.length - body.length);
      return done(p, before, !head ? `---\n${row}---\n\n${body}` : (data.tags === undefined ? head.replace(/\n---\n?$/, (end) => `\n${row}${end.slice(1)}`) : head.replace(/^tags:.*\n/m, () => row)) + body);
    }
    case 'add-proof': {
      let model, files;
      try { model = JSON.parse(need('proof')); files = proofFiles(model); } catch (e) { refuse(e.message); }
      const slug = slugify(String(meta.name ?? model.title)) || refuse('The proof needs a name with letters or digits.');
      if (slug === 'index' || has(`proof_db/${slug}.json`)) refuse(`There is already a proof called “${slug}”. Pick another name.`);
      return [{ path: `proof_db/${slug}.json`, before: null, after: files.json }, { path: `proof_db/${slug}.mm0`, before: null, after: files.mm0 }, { path: `proof_db/${slug}.mm1`, before: null, after: files.mm1 }];
    }
    case 'add-category': {
      let c;
      try { c = validateCategory(JSON.parse(need('category'))); } catch (e) { refuse(e.message); }
      factors(c);
      const base = slugify(plainName(c.name)) || 'category';
      const slug = [base, `${slugify(c.structure)}-${base}`].find((s) => s !== 'index' && !has(`cat_db/${s}.json`));
      if (!slug) refuse('A category with this name and type already exists.');
      return [{ path: `cat_db/${slug}.json`, before: null, after: JSON.stringify(c, null, 1) + '\n' }];
    }
    case 'add-functor': {
      let f;
      try { f = validateFunctor(JSON.parse(need('functor'))); } catch (e) { refuse(e.message); }
      for (const c of [f.domain, f.codomain]) if (!has(`cat_db/${c}.json`)) refuse(`There is no category “${c}” yet. Add it first.`);
      const slug = slugify(f.name) || refuse('The functor needs a name with letters or digits.');
      if (slug === 'index' || has(`fct_db/${slug}.json`)) refuse(`There is already a functor called “${slug}”. Pick another name.`);
      return [{ path: `fct_db/${slug}.json`, before: null, after: JSON.stringify(f, null, 1) + '\n' }];
    }
    case 'edit-category': case 'edit-functor': {
      const isCat = meta.action === 'edit-category', slug = String(meta.path ?? '').match(isCat ? /^cat_db\/([a-z0-9-]+)\.json$/ : /^fct_db\/([a-z0-9-]+)\.json$/)?.[1];
      if (!slug || slug === 'index') refuse(isCat ? 'That is not a category in cat_db/.' : 'That is not a functor in fct_db/.');
      const before = read(meta.path);
      if (meta.base !== blob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let next;
      try { next = (isCat ? validateCategory : validateFunctor)(JSON.parse(need(isCat ? 'category' : 'functor'))); } catch (e) { refuse(e.message); }
      if (!isCat) for (const c of [next.domain, next.codomain]) if (!has(`cat_db/${c}.json`)) refuse(`There is no category “${c}” yet. Add it first.`);
      if (isCat) { factors(next); if (next.product?.of.includes(slug)) refuse('A category is not a factor of itself.'); }
      const { builtin, popular } = JSON.parse(before); // the site's own marks stay
      return [{ path: meta.path, before, after: JSON.stringify({ ...next, ...(builtin && { builtin }), ...(popular && { popular }) }, null, 1) + '\n' }];
    }
    case 'add-adjunction': case 'edit-adjunction': {
      const old = meta.action === 'edit-adjunction';
      if (old && (!/^adj_db\/[a-z0-9-]+\.json$/.test(meta.path ?? '') || meta.path === 'adj_db/index.json')) refuse('That is not an adjunction in adj_db/.');
      const before = old ? read(meta.path) : null;
      if (old && meta.base !== blob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let a; try { a = validateAdjunction(JSON.parse(need('adjunction'))); } catch (e) { refuse(e.message); }
      const functor = (s) => (has(`fct_db/${s}.json`) ? JSON.parse(files.get(`fct_db/${s}.json`)) : null), wrong = mismatch(functor(a.left), functor(a.right));
      if (wrong) refuse(wrong);
      known(a.citations);
      const slug = slugify(a.name) || refuse('The adjunction needs a name with letters or digits.'), path = old ? meta.path : `adj_db/${slug}.json`;
      if (!old && (slug === 'index' || has(path))) refuse(`There is already an adjunction called “${slug}”. Pick another name.`);
      return [{ path, before, after: JSON.stringify({ ...a, ...(old && JSON.parse(before).builtin && { builtin: true }) }, null, 1) + '\n' }];
    }
    case 'add-rule': case 'edit-rule': case 'delete-rule': {
      const old = meta.action !== 'add-rule';
      if (old && (!RULE_PATH.test(meta.path ?? '') || meta.path === 'rule_db/index.json')) refuse('That is not a rule in rule_db/.');
      const before = old ? read(meta.path) : null;
      if (meta.action === 'delete-rule') { // its diagram chases go with it
        const dir = `chase_db/${meta.path.slice(8, -5)}`;
        const chases = names(dir).filter((f) => CHASE_PATH.test(`${dir}/${f}`)).sort();
        return [{ path: meta.path, before, after: null }, ...chases.map((f) => ({ path: `${dir}/${f}`, before: read(`${dir}/${f}`), after: null }))];
      }
      let r;
      try { r = validateRule(JSON.parse(need('rule'))); } catch (e) { refuse(e.message); }
      known(r.citations);
      for (const s of r.steps) if (!has(`cat_db/${s.category}.json`)) refuse(`There is no category “${s.category}” yet. Add it first.`);
      if (old && meta.base !== blob(before)) refuse('The rule has changed since this was written. Please propose it again from the current version.');
      const slug = slugify(r.title);
      if (!old && (!slug || slug === 'index' || has(`rule_db/${slug}.json`))) refuse('There is already a rule with that title, or the title has no letters.');
      return [{ path: old ? meta.path : `rule_db/${slug}.json`, before, after: ruleText(r) }];
    }
    case 'add-chase': case 'edit-chase': case 'delete-chase': {
      const old = meta.action !== 'add-chase';
      if (old && !CHASE_PATH.test(meta.path ?? '')) refuse('That is not a diagram chase in chase_db/.');
      const before = old ? read(meta.path) : null;
      if (meta.action === 'delete-chase') return [{ path: meta.path, before, after: null }];
      let c;
      try { c = validateChase(JSON.parse(need('chase'))); } catch (e) { refuse(e.message); }
      if (!has(`rule_db/${c.rule}.json`) || c.rule === 'index') refuse(`There is no rule “${c.rule}” to prove.`);
      known(c.citations);
      for (const s of c.steps) if (!has(`cat_db/${s.category}.json`)) refuse(`There is no category “${s.category}” yet. Add it first.`);
      if (old && meta.path.split('/')[1] !== c.rule) refuse('An edit cannot move a proof to another rule.');
      if (old && meta.base !== blob(before)) refuse('The proof has changed since this was written. Please propose it again from the current version.');
      const base = slugify(c.title) || refuse('The name of the proof has no letters.');
      let slug = base; // a rule may have many proofs, even with the same name
      for (let n = 2; !old && has(`chase_db/${c.rule}/${slug}.json`); n++) slug = `${base}-${n}`;
      return [{ path: old ? meta.path : `chase_db/${c.rule}/${slug}.json`, before, after: ruleText(c) }];
    }
    case 'add-citation': {
      const isRule = RULE_PATH.test(meta.path ?? '') && meta.path !== 'rule_db/index.json';
      if (!isRule && !CHASE_PATH.test(meta.path ?? '')) refuse('Citations can be added to rules and to diagram chases.');
      const before = read(meta.path);
      let r;
      try { const c = validateCitation(JSON.parse(need('citation'))), old = JSON.parse(before); r = (isRule ? validateRule : validateChase)({ ...old, citations: [...(old.citations ?? []), c] }); } catch (e) { refuse(e.message); }
      known(r.citations);
      const after = ruleText(r);
      if (after === before) refuse('It has this citation already.');
      return [{ path: meta.path, before, after }];
    }
    case 'edit-diagram': {
      const path = diagram(), side = metaPath(path);
      const before = has(side) ? read(side) : null;
      const was = read(path), old = before ? JSON.parse(before) : {}, name = meta.name === undefined ? old.name : meta.name;
      let tags = old.tags, fresh = [];
      if (meta.tags !== undefined) try {
        if (!Array.isArray(meta.tags) || meta.tags.length > 20) refuse('The list of tags is malformed.');
        const list = meta.tags.map((n) => validateTag({ name: String(n) }));
        tags = validateTags(list.map((t) => t.name.toLowerCase())); fresh = register(list.filter((t) => !old.tags?.includes(t.name.toLowerCase())));
      } catch (e) { refuse(e.message); }
      if (!blocks.diagram) return [{ path: side, before, after: details(JSON.parse(was), tags, name) }, ...fresh];
      if (meta.base !== blob(was)) refuse('The diagram has changed since this was written. Please propose it again from the current version.');
      let q;
      try { q = validate(JSON.parse(blocks.diagram)); } catch (e) { refuse(e.message); }
      const after = JSON.stringify(q) + '\n', info = details(q, tags, name), to = `cd_db/${canonicalKey(q)}/${path.split('/').pop()}`;
      if (to === path) return [{ path, before: was, after }, { path: side, before, after: info }].filter((c) => c.before !== c.after);
      // Another shape has another folder, so the files move, and the credit goes with them.
      if (has(to)) refuse(`\`${to}\` already exists, so the redrawn diagram has no place to go.`);
      return [{ path: to, before: null, after, from: path }, { path: metaPath(to), before: null, after: info }, { path, before: was, after: null }, ...(before === null ? [] : [{ path: side, before, after: null }]), ...follow(path, to)];
    }
    case 'comment': return [];
    case 'new-page': {
      const path = page();
      if (has(path)) refuse(`\`${path}\` already exists.`);
      return [{ path, before: null, after: placed(endNL(need('page'))) }];
    }
    case 'delete-page': { const path = page(); return [{ path, before: read(path), after: null }]; }
    case 'edit-block': {
      const path = page(), before = read(path), original = need('original');
      if (!original.trim()) refuse('The original passage is empty.');
      const hits = before.split(original).length - 1;
      if (hits !== 1) refuse(hits ? 'That passage occurs more than once in the page.' : 'That passage has changed since the proposal was written.');
      return [{ path, before, after: endNL(before.replace(original, () => need('replacement'))) }];
    }
    case 'edit-page': {
      const path = page(), before = read(path);
      return [{ path, before, after: placed(merge(before, endNL(need('page')), meta.base)) }];
    }
    case 'add-diagram': {
      let q;
      try { q = validate(JSON.parse(need('diagram'))); } catch (e) { refuse(e.message); }
      const slug = slugify(String(meta.name ?? '')) || refuse('The diagram needs a name.');
      if (slug === 'index') refuse('“index” is a reserved name.');
      const path = `cd_db/${canonicalKey(q)}/${slug}.json`; // the shape is recomputed here, never trusted
      if (has(path)) refuse(`\`${path}\` already exists. Pick another name.`);
      return [{ path, before: null, after: JSON.stringify(q) + '\n' }, { path: metaPath(path), before: null, after: details(q, null, meta.name) }];
    }
    case 'delete-diagram': {
      const path = diagram(), side = metaPath(path);
      return [path, ...(has(side) ? [side] : [])].map((p) => ({ path: p, before: read(p), after: null }));
    }
    default: return refuse('Unknown kind of proposal.');
  }
}

// One diagram per line keeps the approval request readable.
const ruleText = (r) => `${JSON.stringify({ ...r, steps: [] }, null, 1).replace(/"steps": \[\]\n\}$/, () => `"steps": [\n${r.steps.map((s) => `  ${JSON.stringify(s)}`).join(',\n')}\n ]\n}`)}\n`;

/** Where the applied content can be read. */
export function liveRoute([first]) {
  return first.after === null ? '' : routeOf(first.path);
}
/** The page that shows a file. */
export function routeOf(path) {
  const [dir] = path.split('/'), rest = path.slice(dir.length + 1).replace(/\.(md|json)$/, '');
  if (dir === 'content') return `#/read/${rest}`;
  return { rule_db: `#/rules/${rest}`, chase_db: `#/chases/${rest}`, fct_db: `#/functors/${rest}`, adj_db: `#/adjunctions/${rest}`, cat_db: `#/categories/${rest}`, cd_db: '#/diagrams', tag_db: dir === 'tag_db' && `#/tags/${rest}` }[dir] ?? '';
}
