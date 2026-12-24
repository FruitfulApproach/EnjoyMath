// Editing a diagram where it is: in the database, in a rule, in a proof or on a page.
// A home says where a diagram lives:
//   { db: path }   { rule: slug, step? }   { chase: [rule, slug], step? }   { page: path }
// The file is read afresh when the pencil is pressed, so a proposal is always made against the current version.
import { siteFetch } from './source.js';
import { h, propose, noteField, noteValue } from './propose.js';
import { icon } from './icons.js';
import { getJson, openQuiver, proposeDelete, titleOf } from './quiver.js';
import { blobSha } from './blob.js';
import { badges, category, categoryPicker, commutesSwitch, functor } from './badges.js';
import { DEFAULT, metaOf, named } from './categories.js';
import { CYCLE_NOTE, hasCycle } from './cycles.js';
import { embedCode, fromUrl, pairCode, validate } from './qjson.js';
import { carryExact } from './exact.js';
import { validateRule } from './rule.js';
import { metaPath } from './format.js';
import { roomy } from './draw.js';
import { applies, image, imageMeta } from './functors.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const file = async (path) => { const r = await siteFetch(path, { cache: 'no-cache' }); if (!r.ok) throw new Error('It is no longer on the site.'); return (await r.text()).replace(/\r\n?/g, '\n'); };
const picture = (title, q, meta) => h('div', { className: 'pair-side' }, h('p', { className: 'quiet', textContent: title }), h('div', { className: 'match-pic' }, roomy(q, 430, meta.commutes)), badges(meta, { link: false, q }));

/** The dialog before GitHub: what it was, what it becomes, a note. */
function confirm({ title, was, now, extra = [], build }) {
  propose({
    title,
    body: [h('div', { className: 'pair' }, picture('Now', was.q, was.meta), h('div', { className: 'pair-arrow', textContent: '→' }), picture('After your change', now.q, now.meta)), ...extra.filter(Boolean), noteField()],
    build,
  });
}

const homes = {
  async db({ db: path }) {
    const text = await file(path), q = validate(JSON.parse(text)), m = (await getJson(metaPath(path))) ?? { commutes: true, categories: [DEFAULT.category] };
    const name = m.name ?? titleOf(path), stored = { commutes: m.commutes !== false, categories: m.categories }, base = await blobSha(text);
    return { q, meta: { name, commutes: stored.commutes, category: m.categories[0] }, valid: m.categories, where: 'a diagram in the database', remove: () => proposeDelete(path, q, { ...stored, name }), save(next, meta) {
      const redrawn = !same(q, next), renamed = (meta.name || name) !== name;
      const on = commutesSwitch(meta.commutes), cats = categoryPicker([...new Set([...m.categories, meta.category])]);
      confirm({ title: `Save your changes to “${meta.name || name}”`, was: { q, meta: { ...stored, name } }, now: { q: next, meta: { commutes: meta.commutes, categories: m.categories, name: meta.name || name } }, extra: [on.el, cats.el], build: () => {
        if (!cats.value.length) return 'Tick at least one category.';
        if (on.value && hasCycle(next)) return CYCLE_NOTE;
        if (!redrawn && !renamed && on.value === stored.commutes && same([...cats.value].sort(), [...m.categories].sort())) return 'Nothing has changed yet.';
        return { meta: { action: 'edit-diagram', path, name: meta.name || name, base, commutes: on.value, categories: cats.value }, blocks: redrawn ? { diagram: JSON.stringify(next) } : {}, note: noteValue() };
      } });
    } };
  },

  async rule({ rule: slug, step, q: seen }) {
    const path = `rule_db/${slug}.json`, text = await file(path), rule = validateRule(JSON.parse(text)), base = await blobSha(text);
    const i = step ?? rule.steps.findIndex((s) => same(s.diagram, seen)), s = rule.steps[i];
    if (!s) throw new Error('That diagram has changed since the list was made.');
    const proofs = ((await getJson('chase_db/index.json')) ?? []).filter((c) => c.rule === slug).length;
    return { q: s.diagram, meta: s, where: `diagram ${i + 1} of the rule “${rule.title}”`, save(next, meta) {
      const exact = carryExact(s, next), now = { ...named(meta), diagram: next, commutes: meta.commutes, category: meta.category, ...(exact && { exact }) };
      const lost = (s.exact?.length ?? 0) - (exact?.length ?? 0), redrawn = !same([s.diagram, s.commutes, s.category], [next, now.commutes, now.category]);
      confirm({ title: `Save your changes to “${rule.title}”`, was: { q: s.diagram, meta: s }, now: { q: next, meta: now }, extra: [
        redrawn && proofs ? h('p', { textContent: `This rule has ${proofs} ${proofs === 1 ? 'diagram proof' : 'diagram proofs'}. They are checked against it, so they may need a change too.` }) : null,
        lost > 0 ? h('p', { textContent: `${lost} of its claims of exactness no longer fit the drawing and will be dropped.` }) : null], build: () => {
        if (same(now, s)) return 'Nothing has changed yet.';
        let r;
        try { r = validateRule({ ...rule, steps: rule.steps.map((x, k) => (k === i ? now : x)) }); } catch (e) { return e.message; }
        return { meta: { action: 'edit-rule', path, name: rule.title, base }, blocks: { rule: JSON.stringify(r, null, 1) }, note: noteValue() };
      } });
    } };
  },

  async chase({ chase: [rule, slug], step, q: seen }) {
    const { stepHome } = await import('./chases.js');
    const { text, path, title, i, s, removeOnly, apply } = await stepHome(rule, slug, step, seen), base = await blobSha(text);
    return { q: s.diagram, meta: s, removeOnly, where: `step ${i + 1} of the proof “${title}”`, save(next, meta) {
      const now = apply(next, meta);
      if (typeof now === 'string') return now;
      confirm({ title: `Save your changes to “${title}”`, was: { q: s.diagram, meta: s }, now: { q: next, meta: now.step }, extra: [now.warning ? h('p', { textContent: now.warning }) : null],
        build: () => (same(now.step.diagram, s.diagram) && same(now.step, s) ? 'Nothing has changed yet.' : { meta: { action: 'edit-chase', path, name: title, base }, blocks: { chase: JSON.stringify(now.chase, null, 1) }, note: noteValue() }) });
      return null;
    } };
  },

  async page({ page: path, q: seen, nth = 0 }) {
    const text = await file(path), hit = embeds(text).filter((e) => same(e.q, seen))[nth];
    if (!hit) throw new Error('That diagram has changed since the page was opened.');
    const f = hit.by && functor(hit.by);
    return { q: hit.q, meta: hit.meta, where: `the page “${text.match(/^title: *(.*)$/m)?.[1] ?? path}”`, save(next, meta) {
      const m = { ...named(meta), commutes: meta.commutes, category: meta.category };
      let code = embedCode(next, m);
      if (f && applies(f, category(m.category))) { const c = category(m.category), of = category(f.domain); code = pairCode(next, m, image(next, f, c, of), imageMeta(m, f, c), f.slug); }
      confirm({ title: 'Save your changes to this page', was: { q: hit.q, meta: hit.meta }, now: { q: next, meta: m }, extra: [f ? h('p', { textContent: 'The image beside it is redrawn to match.' }) : null], build: () => {
        if (same([hit.q, hit.meta.commutes, hit.meta.category, hit.meta.name ?? ''], [next, m.commutes, m.category, m.name ?? ''])) return 'Nothing has changed yet.';
        const [original, replacement] = passage(text, hit.at, hit.code, code);
        return { meta: { action: 'edit-block', path }, blocks: { original, replacement }, note: noteValue() };
      } });
    } };
  },
};

/** The diagrams embedded in a page, not counting examples in code: [{ at, code, q, meta, by }]. */
export function embeds(src) {
  const text = src.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?\n {0,3}\1[`~]*[ \t]*$/gm, (c) => c.replace(/[^\n]/g, ' '));
  return [...text.matchAll(/(?:<!-- https:\/\/q\.uiver\.app\/#\S* -->\s*)?<iframe class="quiver-embed"(?! data-functor)[^>]*><\/iframe>(?:<iframe class="quiver-embed" data-functor="([\w-]*)"[^>]*><\/iframe>)?/g)]
    .map((m) => ({ at: m.index, code: m[0], q: fromUrl(m[0]), meta: metaOf(m[0]), by: m[1] ?? null })).filter((e) => e.q);
}
/** [original, replacement]: the code with as many lines around it as it takes to be the only such passage. */
export function passage(text, at, code, next) {
  let from = at, to = at + code.length;
  const once = () => text.indexOf(text.slice(from, to)) === from && text.indexOf(text.slice(from, to), from + 1) < 0;
  while (!once() && (from > 0 || to < text.length)) {
    from = from > 1 ? text.lastIndexOf('\n', from - 2) + 1 : 0;
    if (!once()) { const end = text.indexOf('\n', to + 1); to = end < 0 ? text.length : end; }
  }
  return [text.slice(from, to), text.slice(from, at) + next + text.slice(at + code.length, to)];
}

export async function editInPlace(home) {
  try {
    const found = await homes[Object.keys(homes).find((k) => k in home)](home);
    openQuiver({ diagram: found.q, meta: found.meta, valid: found.valid, removeOnly: found.removeOnly, edit: { where: found.where, save: found.save, remove: found.remove } });
  } catch (e) {
    console.error(e);
    document.getElementById('info-title').textContent = 'This diagram can’t be edited here';
    document.getElementById('info-body').replaceChildren(h('p', { textContent: e.message }));
    bootstrap.Modal.getOrCreateInstance(document.getElementById('info-modal')).show();
  }
}
/** The pencil in the corner of a picture. */
export const pencil = (home) => h('button', { type: 'button', className: 'act-open act-edit', ariaLabel: 'Edit this diagram', title: 'Edit this diagram', innerHTML: icon('edit'), onclick: (e) => { e.stopPropagation(); editInPlace(home); } });
/** Where a link on the Diagrams page leads, as a home. */
export function homeOf(route, q) {
  const [, kind, ...rest] = route.split('@')[0].split('/');
  return kind === 'rules' ? { rule: rest[0], q } : kind === 'chases' ? { chase: rest, q } : kind === 'read' ? { page: `content/${rest.join('/')}.md`, q } : null;
}
