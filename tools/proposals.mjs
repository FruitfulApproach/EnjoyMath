// Runs in GitHub Actions. Two moments:
//   issue opened or edited -> comment with the exact change and ask the owner
//   owner comments "okay"  -> apply the change, commit, publish, close the issue
// Everything in an issue is untrusted: it is read as data and never reaches a shell.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, mkdtempSync, readdirSync, appendFileSync, lstatSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { parseIssue, frontMatter, missingExercises, slugify, metaPath, RULE_PATH, PAGE_PATH, DIAGRAM_PATH } from '../assets/js/format.js';
import { canonicalKey } from '../assets/js/canon.js';
import { validate } from '../assets/js/qjson.js';
import { validateCategory, plainName, named, SLUG } from '../assets/js/categories.js';
import { hasCycle, CYCLE_NOTE } from '../assets/js/cycles.js';
import { validateFunctor } from '../assets/js/functors.js';
import { validateChase, CHASE_PATH } from '../assets/js/chase.js';
import { validateCitation } from '../assets/js/cite.js';
import { validateTag, validateTags, tagSlug, splitTags, statements, TAGGABLE } from '../assets/js/tags.js';
import { validateRule } from '../assets/js/rule.js';
import { sha256 } from '../assets/js/sha256.js';
import { LOGIN } from '../assets/js/credits.js';
import { parseAbout } from '../assets/js/about.js';
import { mismatch, validateAdjunction } from '../assets/js/adjunctions.js';
import { buildIndex } from './build-index.mjs';

export class Refusal extends Error {}
const refuse = (why) => { throw new Refusal(why); };
const lf = (s) => s.replace(/\r\n?/g, '\n');
const endNL = (s) => lf(s).replace(/\n*$/, '\n');

const gitBlob = (text) => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');

/** What a proposal would do: [{path, before, after}]. Touches nothing. */
export function plan(root, { meta, blocks }) {
  const need = (label) => blocks[label] ?? refuse(`The issue has no "${label}" block.`);
  const page = () => (typeof meta.path === 'string' && PAGE_PATH.test(meta.path) ? meta.path : refuse('That is not a page in content/.'));
  // A remark may only be about things that exist.
  const placed = (text) => {
    const { about } = frontMatter(text).data;
    if (!about) return text;
    let list; try { list = parseAbout(about); } catch (e) { refuse(e.message); }
    for (const { path } of list) if (!existsSync(join(root, path))) refuse(`The remark is about \`${path}\`, which does not exist (any more).`);
    return text;
  };
  const read = (p) => {
    const f = join(root, p);
    if (!existsSync(f) || !lstatSync(f).isFile()) refuse(`\`${p}\` does not exist (any more).`);
    return lf(readFileSync(f, 'utf8'));
  };
  // The badges: does it commute, and in which existing categories is it valid?
  const details = (q, tags, name) => {
    if (typeof meta.commutes !== 'boolean') refuse('The issue does not say whether the diagram commutes.');
    if (meta.commutes && hasCycle(q)) refuse(CYCLE_NOTE);
    const cats = meta.categories;
    if (!Array.isArray(cats) || !cats.length || cats.length > 50) refuse('The diagram needs at least one category.');
    for (const c of cats) if (typeof c !== 'string' || !SLUG.test(c) || !existsSync(join(root, `cat_db/${c}.json`))) refuse(`There is no category “${String(c).replace(/[^\w-]/g, '').slice(0, 40)}” yet. Add it first.`);
    let label = {};
    try { label = named({ name }); } catch (e) { refuse(e.message); }
    return JSON.stringify({ ...label, commutes: meta.commutes, categories: [...new Set(cats)], ...(tags && { tags }) }) + '\n';
  };
  const diagram = () => (DIAGRAM_PATH.test(meta.path ?? '') && !/\/index\.json$/.test(meta.path) ? meta.path : refuse('That is not a diagram in cd_db/.'));
  const known = (list) => { const bib = existsSync(join(root, 'bib_db.json')) ? JSON.parse(readFileSync(join(root, 'bib_db.json'), 'utf8')) : {}; for (const c of list ?? []) if (c.source && !Object.hasOwn(bib, c.source)) refuse(`There is no work “${c.source}” in bib_db.json. Describe it in words instead.`); };
  // Tags that are used for the first time get a file of their own.
  const register = (names) => names.map((n) => validateTag({ name: n })).flatMap((t) => {
    const path = `tag_db/${tagSlug(t.name)}.json`, have = existsSync(join(root, path)) ? JSON.parse(read(path)).name : null;
    if (!tagSlug(t.name) || (have && have.toLowerCase() !== t.name.toLowerCase())) refuse(`The tag “${t.name}” is too close to “${have}”. Use that one, or pick another name.`);
    return have ? [] : [{ path, before: null, after: JSON.stringify(t, null, 1) + '\n' }];
  });
  // Remarks on a file that moves go with it.
  const follow = (from, to) => {
    const dir = join(root, 'content/remarks');
    return (existsSync(dir) ? readdirSync(dir) : []).filter((f) => f.endsWith('.md')).flatMap((f) => {
      const path = `content/remarks/${f}`, before = read(path), after = before.replace(/^about: .*$/m, (l) => l.split(from).join(to));
      return after === before ? [] : [{ path, before, after }];
    });
  };
  const factors = (c) => { for (const s of c.product?.of ?? []) if (!existsSync(join(root, `cat_db/${s}.json`))) refuse(`There is no category “${s}” yet. Add it first.`); };
  switch (meta.action) {
    case 'add-tag': {
      let t;
      try { t = validateTag(JSON.parse(need('tag'))); } catch (e) { refuse(e.message); }
      const [c] = register([t.name]);
      if (!c) refuse(`There is already a tag “${t.name}”.`);
      return [{ ...c, after: JSON.stringify(t, null, 1) + '\n' }];
    }
    case 'edit-tag': { // its remark; the name stays
      if (!/^tag_db\/[a-z0-9-]+\.json$/.test(meta.path ?? '')) refuse('That is not a topic in tag_db/.');
      const before = read(meta.path), was = JSON.parse(before);
      if (meta.base !== gitBlob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let t; try { t = validateTag(JSON.parse(need('tag'))); } catch (e) { refuse(e.message); }
      if (t.name !== was.name) refuse('A topic keeps its name.');
      return [{ path: meta.path, before, after: JSON.stringify(t, null, 1) + '\n' }];
    }
    case 'edit-tags': {
      const p = String(meta.path ?? ''), names = (l) => (l === undefined ? [] : Array.isArray(l) && l.length <= 20 ? l.map(String) : refuse('The list of tags is malformed.'));
      let add, off;
      try { add = names(meta.add).map((n) => validateTag({ name: n }).name); off = validateTags(names(meta.remove)) ?? []; } catch (e) { refuse(e.message); }
      const change = (old = []) => {
        const now = [...old.filter((t) => !off.includes(t)), ...add.map((t) => t.toLowerCase())];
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
        const side = metaPath(p), before = existsSync(join(root, side)) ? read(side) : null, { tags: old, ...rest } = before ? JSON.parse(before) : { commutes: true, categories: ['any'] }, tags = change(old);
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
    case 'add-category': {
      let c;
      try { c = validateCategory(JSON.parse(need('category'))); } catch (e) { refuse(e.message); }
      factors(c);
      const base = slugify(plainName(c.name)) || 'category';
      const slug = [base, `${slugify(c.structure)}-${base}`].find((s) => s !== 'index' && !existsSync(join(root, `cat_db/${s}.json`)));
      if (!slug) refuse('A category with this name and type already exists.');
      return [{ path: `cat_db/${slug}.json`, before: null, after: JSON.stringify(c, null, 1) + '\n' }];
    }
    case 'add-functor': {
      let f;
      try { f = validateFunctor(JSON.parse(need('functor'))); } catch (e) { refuse(e.message); }
      for (const c of [f.domain, f.codomain]) if (!existsSync(join(root, `cat_db/${c}.json`))) refuse(`There is no category “${c}” yet. Add it first.`);
      const slug = slugify(f.name) || refuse('The functor needs a name with letters or digits.');
      if (slug === 'index' || existsSync(join(root, `fct_db/${slug}.json`))) refuse(`There is already a functor called “${slug}”. Pick another name.`);
      return [{ path: `fct_db/${slug}.json`, before: null, after: JSON.stringify(f, null, 1) + '\n' }];
    }
    case 'edit-category': case 'edit-functor': {
      const isCat = meta.action === 'edit-category', slug = String(meta.path ?? '').match(isCat ? /^cat_db\/([a-z0-9-]+)\.json$/ : /^fct_db\/([a-z0-9-]+)\.json$/)?.[1];
      if (!slug || slug === 'index') refuse(isCat ? 'That is not a category in cat_db/.' : 'That is not a functor in fct_db/.');
      const before = read(meta.path);
      if (meta.base !== gitBlob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let next;
      try { next = (isCat ? validateCategory : validateFunctor)(JSON.parse(need(isCat ? 'category' : 'functor'))); } catch (e) { refuse(e.message); }
      if (!isCat) for (const c of [next.domain, next.codomain]) if (!existsSync(join(root, `cat_db/${c}.json`))) refuse(`There is no category “${c}” yet. Add it first.`);
      if (isCat) { factors(next); if (next.product?.of.includes(slug)) refuse('A category is not a factor of itself.'); }
      const { builtin, popular } = JSON.parse(before); // the site's own marks stay
      return [{ path: meta.path, before, after: JSON.stringify({ ...next, ...(builtin && { builtin }), ...(popular && { popular }) }, null, 1) + '\n' }];
    }
    case 'add-adjunction': case 'edit-adjunction': {
      const old = meta.action === 'edit-adjunction';
      if (old && (!/^adj_db\/[a-z0-9-]+\.json$/.test(meta.path ?? '') || meta.path === 'adj_db/index.json')) refuse('That is not an adjunction in adj_db/.');
      const before = old ? read(meta.path) : null;
      if (old && meta.base !== gitBlob(before)) refuse('It has changed since this was written. Please propose it again from the current version.');
      let a; try { a = validateAdjunction(JSON.parse(need('adjunction'))); } catch (e) { refuse(e.message); }
      const functor = (s) => (existsSync(join(root, `fct_db/${s}.json`)) ? JSON.parse(readFileSync(join(root, `fct_db/${s}.json`), 'utf8')) : null), wrong = mismatch(functor(a.left), functor(a.right));
      if (wrong) refuse(wrong);
      known(a.citations);
      const slug = slugify(a.name) || refuse('The adjunction needs a name with letters or digits.'), path = old ? meta.path : `adj_db/${slug}.json`;
      if (!old && (slug === 'index' || existsSync(join(root, path)))) refuse(`There is already an adjunction called “${slug}”. Pick another name.`);
      return [{ path, before, after: JSON.stringify({ ...a, ...(old && JSON.parse(before).builtin && { builtin: true }) }, null, 1) + '\n' }];
    }
    case 'add-rule': case 'edit-rule': case 'delete-rule': {
      const old = meta.action !== 'add-rule';
      if (old && (!RULE_PATH.test(meta.path ?? '') || meta.path === 'rule_db/index.json')) refuse('That is not a rule in rule_db/.');
      const before = old ? read(meta.path) : null;
      if (meta.action === 'delete-rule') { // its diagram chases go with it
        const dir = `chase_db/${meta.path.slice(8, -5)}`;
        const chases = existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => CHASE_PATH.test(`${dir}/${f}`)).sort() : [];
        return [{ path: meta.path, before, after: null }, ...chases.map((f) => ({ path: `${dir}/${f}`, before: read(`${dir}/${f}`), after: null }))];
      }
      let r;
      try { r = validateRule(JSON.parse(need('rule'))); } catch (e) { refuse(e.message); }
      known(r.citations);
      for (const s of r.steps) if (!existsSync(join(root, `cat_db/${s.category}.json`))) refuse(`There is no category “${s.category}” yet. Add it first.`);
      if (old && meta.base !== gitBlob(before)) refuse('The rule has changed since this was written. Please propose it again from the current version.');
      const slug = slugify(r.title);
      if (!old && (!slug || slug === 'index' || existsSync(join(root, `rule_db/${slug}.json`)))) refuse('There is already a rule with that title, or the title has no letters.');
      return [{ path: old ? meta.path : `rule_db/${slug}.json`, before, after: ruleText(r) }];
    }
    case 'add-chase': case 'edit-chase': case 'delete-chase': {
      const old = meta.action !== 'add-chase';
      if (old && !CHASE_PATH.test(meta.path ?? '')) refuse('That is not a diagram chase in chase_db/.');
      const before = old ? read(meta.path) : null;
      if (meta.action === 'delete-chase') return [{ path: meta.path, before, after: null }];
      let c;
      try { c = validateChase(JSON.parse(need('chase'))); } catch (e) { refuse(e.message); }
      if (!existsSync(join(root, `rule_db/${c.rule}.json`)) || c.rule === 'index') refuse(`There is no rule “${c.rule}” to prove.`);
      known(c.citations);
      for (const s of c.steps) if (!existsSync(join(root, `cat_db/${s.category}.json`))) refuse(`There is no category “${s.category}” yet. Add it first.`);
      if (old && meta.path.split('/')[1] !== c.rule) refuse('An edit cannot move a proof to another rule.');
      if (old && meta.base !== gitBlob(before)) refuse('The proof has changed since this was written. Please propose it again from the current version.');
      const base = slugify(c.title) || refuse('The name of the proof has no letters.');
      let slug = base; // a rule may have many proofs, even with the same name
      for (let n = 2; !old && existsSync(join(root, `chase_db/${c.rule}/${slug}.json`)); n++) slug = `${base}-${n}`;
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
      const before = existsSync(join(root, side)) ? read(side) : null;
      const was = read(path), old = before ? JSON.parse(before) : {}, name = meta.name === undefined ? old.name : meta.name;
      let tags = old.tags, fresh = [];
      if (meta.tags !== undefined) try {
        if (!Array.isArray(meta.tags) || meta.tags.length > 20) refuse('The list of tags is malformed.');
        const list = meta.tags.map((n) => validateTag({ name: String(n) }).name);
        tags = validateTags(list.map((t) => t.toLowerCase())); fresh = register(list.filter((t) => !old.tags?.includes(t.toLowerCase())));
      } catch (e) { refuse(e.message); }
      if (!blocks.diagram) return [{ path: side, before, after: details(JSON.parse(was), tags, name) }, ...fresh];
      if (meta.base !== gitBlob(was)) refuse('The diagram has changed since this was written. Please propose it again from the current version.');
      let q;
      try { q = validate(JSON.parse(blocks.diagram)); } catch (e) { refuse(e.message); }
      const after = JSON.stringify(q) + '\n', info = details(q, tags, name), to = `cd_db/${canonicalKey(q)}/${path.split('/').pop()}`;
      if (to === path) return [{ path, before: was, after }, { path: side, before, after: info }].filter((c) => c.before !== c.after);
      // Another shape has another folder, so the files move, and the credit goes with them.
      if (existsSync(join(root, to))) refuse(`\`${to}\` already exists, so the redrawn diagram has no place to go.`);
      return [{ path: to, before: null, after, from: path }, { path: metaPath(to), before: null, after: info }, { path, before: was, after: null }, ...(before === null ? [] : [{ path: side, before, after: null }]), ...follow(path, to)];
    }
    case 'comment': return [];
    case 'new-page': {
      const path = page();
      if (existsSync(join(root, path))) refuse(`\`${path}\` already exists.`);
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
      return [{ path, before, after: placed(merge(root, before, endNL(need('page')), meta.base)) }];
    }
    case 'add-diagram': {
      let q;
      try { q = validate(JSON.parse(need('diagram'))); } catch (e) { refuse(e.message); }
      const slug = slugify(String(meta.name ?? '')) || refuse('The diagram needs a name.');
      if (slug === 'index') refuse('“index” is a reserved name.');
      const path = `cd_db/${canonicalKey(q)}/${slug}.json`; // the shape is recomputed here, never trusted
      if (existsSync(join(root, path))) refuse(`\`${path}\` already exists. Pick another name.`);
      return [{ path, before: null, after: JSON.stringify(q) + '\n' }, { path: metaPath(path), before: null, after: details(q, null, meta.name) }];
    }
    case 'delete-diagram': {
      const path = diagram(), side = metaPath(path);
      return [path, ...(existsSync(join(root, side)) ? [side] : [])].map((p) => ({ path: p, before: read(p), after: null }));
    }
    default: return refuse('Unknown kind of proposal.');
  }
}

// One diagram per line keeps the approval request readable.
const ruleText = (r) => `${JSON.stringify({ ...r, steps: [] }, null, 1).replace(/"steps": \[\]\n\}$/, () => `"steps": [\n${r.steps.map((s) => `  ${JSON.stringify(s)}`).join(',\n')}\n ]\n}`)}\n`;

// If the page moved on since the editor was opened, merge three ways.
function merge(root, current, proposed, base) {
  if (!/^[0-9a-f]{40}$/.test(base ?? '')) refuse('The issue does not say which version it edits.');
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
  const blob = git('cat-file', 'blob', base);
  if (blob.status !== 0) refuse('The version this edits is not in the history.');
  if (lf(blob.stdout) === current) return proposed;
  const dir = mkdtempSync(join(tmpdir(), 'merge-'));
  const f = { a: current, o: lf(blob.stdout), b: proposed };
  for (const [k, v] of Object.entries(f)) writeFileSync(join(dir, k), v);
  const r = git('merge-file', '-p', join(dir, 'a'), join(dir, 'o'), join(dir, 'b'));
  rmSync(dir, { recursive: true });
  if (r.status !== 0) refuse('The page has changed in the same place since this was written. Please propose it again from the current page.');
  return r.stdout;
}

export function apply(root, changes) {
  for (const { path, after } of changes) {
    const f = join(root, path);
    if (after === null) rmSync(f);
    else { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, after); }
  }
  buildIndex(root);
}

/**
 * Records who proposed each change, by GitHub account, in credits.json: {path: [{login, issue, date, edit?}]}.
 * The name comes from GitHub's own record of who opened the issue, never from the issue's text.
 */
export function credit(root, changes, { login, issue, date }) {
  const file = join(root, 'credits.json'), all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const paths = new Set(changes.map((c) => c.path.replace(/\.meta\.json$/, '.json')));
  for (const path of paths) {
    const own = changes.find((c) => c.path === path), entry = { login, issue, date };
    if (own?.after === null) delete all[path];
    else if (LOGIN.test(login)) all[path] = own?.from ? [...(all[own.from] ?? []), { ...entry, edit: true }] : own?.before === null ? [entry] : [...(all[path] ?? []), { ...entry, edit: true }];
  }
  const lines = Object.keys(all).sort().map((p) => ` ${JSON.stringify(p)}: ${JSON.stringify(all[p])}`);
  writeFileSync(file, lines.length ? `{\n${lines.join(',\n')}\n}\n` : '{}\n');
}

export function diff(changes) {
  const dir = mkdtempSync(join(tmpdir(), 'diff-'));
  const out = changes.map(({ path, before, after }) => {
    writeFileSync(join(dir, 'a'), before ?? ''); writeFileSync(join(dir, 'b'), after ?? '');
    const r = spawnSync('git', ['diff', '--no-index', '--no-color', '--word-diff=none', join(dir, 'a'), join(dir, 'b')], { encoding: 'utf8' });
    const hunks = r.stdout.split('\n').slice(r.stdout.split('\n').findIndex((l) => l.startsWith('@@')));
    return [`${before === null ? 'New file' : after === null ? 'Delete' : 'Change'} ${path}`, ...hunks].join('\n').trimEnd();
  }).join('\n\n');
  rmSync(dir, { recursive: true });
  return out;
}

const APPROVE = /^\s*(?:\/?approved?|ok(?:ay)?|yes|go ahead|lgtm)\b[ ,.!:]*([0-9a-f]{8})?[ .!]*$/i;
const DECLINE = /^\s*(?:\/?declined?|no|reject(?:ed)?)[ .!]*$/i;
/** First line decides, so replying "okay" from the email works. */
export function verdict(comment) {
  const line = lf(comment ?? '').trim().split('\n')[0];
  const yes = line.match(APPROVE);
  return yes ? { yes: true, code: yes[1]?.toLowerCase() } : DECLINE.test(line) ? { no: true } : {};
}

export const codeOf = (body) => sha256(lf(body ?? '')).slice(0, 8);
const marker = (code) => `<!-- enjoymath ${code} -->`;

/** The published site. A project lives under its owner's github.io address. */
export function siteUrl(repo) {
  const [owner, name] = repo.split('/'), host = `${owner.toLowerCase()}.github.io`;
  return `https://${host}/${name.toLowerCase() === host ? '' : `${name}/`}`;
}
/** Where the applied content can be read. */
export function liveRoute([first]) {
  const { path, after } = first;
  if (after === null) return '';
  const [dir] = path.split('/'), rest = path.slice(dir.length + 1).replace(/\.(md|json)$/, '');
  if (dir === 'content') return `#/read/${rest}`;
  return { rule_db: `#/rules/${rest}`, chase_db: `#/chases/${rest}`, fct_db: `#/functors/${rest}`, adj_db: `#/adjunctions/${rest}`, cat_db: `#/categories/${rest}`, cd_db: '#/diagrams', tag_db: dir === 'tag_db' && `#/tags/${rest}` }[dir] ?? '';
}

export function requestText(owner, body, changes, proposal, edited, view = '') {
  const code = codeOf(body);
  const say = edited ? `okay ${code}` : 'okay';
  const lines = [marker(code)];
  if (view) lines.push(`### [View it rendered](${view})`, '');
  if (edited) lines.push('**This issue was edited after it was opened.** This is the change as it stands now.', '');
  if (changes.length) {
    let d = diff(changes);
    if (d.length > 50000) d = d.slice(0, 50000) + '\n… cut here; the full text is in the issue above.';
    const run = '`'.repeat(Math.max(2, ...[...d.matchAll(/`+/g)].map((m) => m[0].length)) + 1);
    lines.push(`@${owner}, this would change the site.`, '', '<details><summary>Exact file changes</summary>', '', `${run}diff`, d, run, '', '</details>', '');
    const gaps = changes.flatMap((c) => (c.path.endsWith('.md') && c.after ? missingExercises(c.after) : []));
    if (gaps.length) lines.push(`Statements without a proof exercise: ${gaps.join(', ').replaceAll('@', '')}. The site will add “Prove this” for each.`, '');
    lines.push(`Reply **${say}** to publish it, or **no** to close it. Replying to the email works too.`);
  } else lines.push(`@${owner}, this is a comment on \`${String(proposal.meta.path).replace(/[^\w./-]/g, '')}\` with no edit attached. Reply **${say}** to mark it accepted, or **no** to close it.`);
  return lines.join('\n');
}

async function main() {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const repo = process.env.GITHUB_REPOSITORY, owner = process.env.GITHUB_REPOSITORY_OWNER;
  const root = process.env.GITHUB_WORKSPACE, issue = event.issue, body = issue.body ?? '';
  const api = async (method, path, data) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      method, body: data && JSON.stringify(data),
      headers: { authorization: `Bearer ${process.env.GH_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
    });
    if (!r.ok) throw new Error(`${method} ${path}: ${r.status} ${await r.text()}`);
    return r.status === 204 ? null : r.json();
  };
  const site = siteUrl(repo), view = `${site}#/proposal/${issue.number}`;
  const say = (text) => api('POST', `/issues/${issue.number}/comments`, { body: text });
  const close = (reason) => api('PATCH', `/issues/${issue.number}`, { state: 'closed', state_reason: reason });
  const label = (name) => api('POST', `/issues/${issue.number}/labels`, { labels: [name] });
  const codesShown = async () => {
    const all = [];
    for (let p = 1; ; p++) {
      const page = await api('GET', `/issues/${issue.number}/comments?per_page=100&page=${p}`);
      all.push(...page);
      if (page.length < 100) break;
    }
    return all.filter((c) => c.user.login === 'github-actions[bot]').map((c) => c.body.match(/^<!-- enjoymath ([0-9a-f]{8}) -->/)?.[1]).filter(Boolean);
  };

  const proposal = parseIssue(body);
  if (!proposal || issue.pull_request || issue.state !== 'open') return;

  if (process.env.GITHUB_EVENT_NAME === 'issues') {
    const shown = await codesShown();
    if (shown.at(-1) === codeOf(body)) return;
    try {
      const text = requestText(owner, body, plan(root, proposal), proposal, event.action === 'edited', view);
      await say(text);
      await label(proposal.meta.action === 'comment' ? 'comment' : 'proposal');
      if (proposal.meta.action === 'add-chase') await label('chase'); // votes are counted on these issues
    } catch (e) {
      if (!(e instanceof Refusal)) throw e;
      await say(`This can’t be applied: ${e.message}\n\n[View it rendered](${view})`);
    }
    return;
  }

  // A comment. Only the owner's counts.
  if (event.comment.user.login !== owner) return;
  const v = verdict(event.comment.body);
  if (v.no) { await say('Closed without changes.'); return close('not_planned'); }
  if (!v.yes) return;

  // A plain "okay" covers only what the first request showed. If the text was
  // edited afterwards, the owner has to name the version they mean.
  const code = codeOf(body), shown = await codesShown();
  if (!(v.code ? v.code === code && shown.includes(code) : shown[0] === code)) {
    return say(`Nothing was published, because this issue changed after the first request. If the latest version is right, reply **okay ${code}**.`);
  }
  try {
    const changes = plan(root, proposal);
    if (!changes.length) { await label('accepted'); return close('completed'); }
    const { login, id } = issue.user;
    apply(root, changes);
    credit(root, changes, { login, issue: issue.number, date: new Date().toISOString().slice(0, 10) });
    const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
    git('add', '-A', 'content', 'cd_db', 'cat_db', 'fct_db', 'adj_db', 'rule_db', 'chase_db', 'tag_db', 'credits.json', 'tags.json');
    git('-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
      'commit', '-m', `Apply proposal #${issue.number}`, '-m', `Proposed by ${issue.user.login}, approved by ${owner}.`,
      // GitHub reads this line and credits the person on the commit and in the contributors list.
      ...(LOGIN.test(login) && Number.isInteger(id) ? ['-m', `Co-authored-by: ${login} <${id}+${login}@users.noreply.github.com>`] : []));
    git('push');
    const sha = git('rev-parse', 'HEAD').trim();
    appendFileSync(process.env.GITHUB_OUTPUT, 'applied=true\n');
    await say(`Done in ${sha}. The site updates in a minute or two.\n\n**[View it on the site](${site}${liveRoute(changes) || (changes[0].after === null ? '' : `#/proposal/${issue.number}`)})** · [this proposal, rendered](${view})`);
    await label('accepted');
    await close('completed');
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    await say(`Nothing was published: ${e.message}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
