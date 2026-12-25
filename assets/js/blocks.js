// Blocks: a run of a rule's diagrams that is another rule or definition, written in this rule's letters.
// J1 => [J2 => J3 => J4] => J5: the bracket is one hypothesis, itself an implication, and not three in a row.
// No page code here: the workflow, the index builder and the tests use this too.
import { SLUG } from './categories.js';
import { blank, lex, normal, tidy } from './labels.js';
import { substitute, variables } from './chase.js';
import { equalPaths } from './paths.js';

const solid = (label) => lex(label).filter((x) => x.t.trim());
const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};

/** [{from, to, rule, with}], in order and apart, or undefined. from and to count diagrams from 0. */
export function validateBlocks(blocks, n) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  if (blocks === undefined || blocks === null || (Array.isArray(blocks) && !blocks.length)) return undefined;
  ok(Array.isArray(blocks) && blocks.length <= 15, 'The included rules are not a list.');
  let free = 0;
  return blocks.map((b) => {
    ok(b && Number.isInteger(b.from) && Number.isInteger(b.to) && b.from >= free && b.to >= b.from && b.to < n, 'An included rule has to cover diagrams of this rule, after the one before it.');
    ok(SLUG.test(b.rule ?? ''), 'An included rule is named by its address, such as “left-identity”.');
    const pairs = Object.entries(b.with ?? {});
    ok(typeof (b.with ?? {}) === 'object' && !Array.isArray(b.with) && pairs.length <= 40 && pairs.every(([k, v]) => typeof v === 'string' && k.trim() && v.trim() && k.length <= 80 && v.length <= 80), 'The letters of an included rule are given as pairs: its letter, and ours.');
    free = b.to + 1;
    return { from: b.from, to: b.to, rule: b.rule, with: Object.fromEntries(pairs.map(([k, v]) => [k.trim(), v.trim()]).sort(([a], [c]) => (a < c ? -1 : a > c ? 1 : 0))) };
  });
}

const mapOf = (w) => (w instanceof Map ? w : new Map(Object.entries(w ?? {})));

/** A label of the included rule in our letters. A whole name such as 1_X can be replaced, not only a letter. */
export function rename(label, w) {
  const map = mapOf(w);
  if (blank(label) || !map.size) return label ?? '';
  for (const [k, v] of map) if (normal(k) === normal(label)) return v;
  let s = tidy(label);
  const letters = new Map();
  for (const [k, v] of map) { if (solid(k).length > 1) s = s.split(tidy(k)).join(solid(v).length > 1 ? `(${v})` : v); else letters.set(solid(k)[0]?.t ?? k, v); }
  return letters.size ? substitute(s, letters) : s;
}
/** The same for a title: only what stands between dollar signs is mathematics. */
export const renameTitle = (title, w) => String(title).split('$').map((x, i, all) => (i % 2 && i < all.length - 1 ? rename(x, w) : x)).join('$');
/** A title without its dollar signs, for places that cannot typeset. */
export const plainTitle = (title) => String(title).replace(/\$/g, '');

const renamed = (q, w) => [q[0], q[1], ...q.slice(2).map((c) => (typeof c[2] === 'string' ? [c[0], c[1], rename(c[2], w), ...c.slice(3)] : c))];
/** The included rule's diagrams in our letters. */
export const expand = (rule, w) => rule.steps.map((s) => ({ ...s, diagram: renamed(s.diagram, w) }));

/** Why a rule's blocks are not what they claim to be, or null. lookup: slug -> rule. */
export function mismatch(rule, lookup, self = null) {
  for (const b of rule.blocks ?? []) {
    const inc = b.rule === self ? null : lookup(b.rule), at = `Diagrams ${b.from + 1} to ${b.to + 1}`;
    if (!inc) return b.rule === self ? 'A rule cannot include itself.' : `There is no rule “${b.rule}” to include.`;
    if (inc.steps.length !== b.to - b.from + 1) return `${at}: “${plainTitle(inc.title)}” has ${inc.steps.length} diagrams.`;
    const want = expand(inc, b.with);
    for (const [k, w] of want.entries()) {
      const s = rule.steps[b.from + k], a = s.diagram, c = w.diagram;
      const alike = a.length === c.length && a[1] === c[1] && s.commutes === w.commutes && a.slice(2).every((x, i) => (i < a[1] || (x[0] === c[2 + i][0] && x[1] === c[2 + i][1])) && (blank(x[2]) ? blank(c[2 + i][2]) : !blank(c[2 + i][2]) && normal(x[2]) === normal(c[2 + i][2])));
      if (!alike) return `Diagram ${b.from + k + 1} is not diagram ${k + 1} of “${plainTitle(inc.title)}” in these letters.`;
    }
  }
  return null;
}

/** The chain with its blocks as single links: [{from, to, block?}]. */
export function links(rule) {
  const out = [];
  let i = 0;
  for (const b of rule.blocks ?? []) { for (; i < b.from; i++) out.push({ from: i, to: i }); out.push({ from: b.from, to: b.to, block: b }); i = b.to + 1; }
  for (; i < rule.steps.length; i++) out.push({ from: i, to: i });
  return out;
}

/**
 * Can the checker apply this rule to a step? A definition is a property, not a fact. A rule with blocks has
 * hypotheses that are implications, and the checker reads every chain flat, which would say something else.
 */
export const flat = (rule) => rule.definition !== true && !rule.blocks?.length && horn(rule);

/* ---- connectives ---- */
/**
 * A statement's links are joined by connectives, and a link may be negated:
 *   "joins": ["or", "implies"]   one per gap, each "and", "or" or "implies"
 *   "not": [0]                   the links (counted from 0) that are negated
 * Without "joins" the hypotheses are joined by "and" and one "implies" stands before the conclusion.
 * Read "not" first, then "and", then "or", then "implies", which brackets to the right.
 */
export const JOINS = ['and', 'or', 'implies'];
const usual = (n) => Array.from({ length: Math.max(n - 1, 0) }, (_, k) => (k === n - 2 ? 'implies' : 'and'));
export const joinsOf = (rule, n = links(rule).length) => (rule.joins?.length === Math.max(n - 1, 0) ? rule.joins : usual(n));
/** {joins?, not?} as they are stored, or an error. The usual joins are not stored. */
export function validateLogic(r, n) {
  const out = {};
  if (r.joins !== undefined && r.joins !== null) {
    if (!Array.isArray(r.joins) || r.joins.length !== Math.max(n - 1, 0) || !r.joins.every((j) => JOINS.includes(j))) throw new Error('The connectives do not fit the statement: one of “and”, “or”, “implies” between each two cards.');
    if (r.joins.join() !== usual(n).join()) out.joins = [...r.joins];
  }
  if (r.not !== undefined && r.not !== null) {
    if (!Array.isArray(r.not) || !r.not.every((k) => Number.isInteger(k) && k >= 0 && k < n) || new Set(r.not).size !== r.not.length) throw new Error('A negated card is not in the statement.');
    if (r.not.length) out.not = [...r.not].sort((a, b) => a - b);
  }
  return out;
}
/** Hypotheses, then one conclusion: the only shape the checker and the prover read. */
export const horn = (rule) => !rule.not?.length && (!rule.joins?.length || (!rule.joins.includes('or') && rule.joins.at(-1) === 'implies'));

/* ---- in words ---- */
/** A name that is a letter of its own, as f or X, and not built from others, as g \circ f or p_a. */
const letter = (l) => { const v = [...variables([{ diagram: [0, 0, [0, 0, l]] }])]; return v.length === 1 && normal(v[0]) === normal(l); };

/**
 * What one diagram says, given the names used before it: {every: [...], there: [...], with: [...]}.
 * A new solid arrow or object is "for every" one, a new dashed arrow "there is" one. A solid arrow
 * whose name is built from earlier ones, such as g \circ f or p_a, is no choice, so "there is" it.
 * given: this diagram is a hypothesis, where whatever it brings in is for every one.
 */
export function saying(step, known = new Set(), given = false) {
  const q = step.diagram, n = q[1], cells = q.slice(2), name = (v) => (blank(cells[v][2]) ? '\\bullet' : cells[v][2]);
  const every = [], there = [], claims = [], fresh = (l) => !blank(l) && !known.has(normal(l));
  const dashed = (c) => optsOf(c).style?.body?.name === 'dashed';
  const newObjects = new Set();
  // Solid arrows first: a dashed arrow with the same name as a solid one only says that they agree.
  const arrows = cells.map((c, i) => [c, i]).filter(([c, i]) => i >= n && c[0] < n && c[1] < n);
  for (const [c] of [...arrows.filter(([c]) => !dashed(c)), ...arrows.filter(([c]) => dashed(c))]) {
    const st = optsOf(c).style ?? {}, kind = ['mono', 'hook'].includes(st.tail?.name) ? 'a monomorphism' : st.head?.name === 'epi' ? 'an epimorphism' : '';
    if (/^corner/.test(st.name ?? '') || blank(c[2])) continue;
    if (fresh(c[2])) {
      const any = given || (!dashed(c) && letter(c[2]));
      (any ? every : there).push(`${kind ? kind.replace(/^an? /, '') : 'arrow'} $${c[2]}\\colon ${name(c[0])} \\to ${name(c[1])}$`);
      known.add(normal(c[2]));
      if (any) for (const v of [c[0], c[1]]) if (fresh(cells[v][2]) && letter(cells[v][2])) newObjects.add(cells[v][2]);
    } else if (kind && !known.has(`${normal(c[2])}\u0003${kind}`)) claims.push(`$${c[2]}$ is ${kind}`);
    if (kind) known.add(`${normal(c[2])}\u0003${kind}`);
  }
  const alone = cells.slice(0, n).filter((c, v) => fresh(c[2]) && !cells.some((a, i) => i >= n && (a[0] === v || a[1] === v)));
  for (const c of alone) (given || letter(c[2]) ? every : there).push(`object $${c[2]}$`);
  every.unshift(...[...newObjects].map((x) => `object $${x}$`));
  cells.slice(0, n).forEach((c) => { if (!blank(c[2])) known.add(normal(c[2])); });
  if (step.commutes) for (const l of equalPaths(q).lines) claims.push(`$${l.tex}$`);
  for (const [a, b] of step.exact ?? []) claims.push(`the row is exact at $${name(cells[a][1])}$, between $${cells[a][2] || '0'}$ and $${cells[b][2] || '0'}$`);
  return { every, there, with: claims };
}
const list = (xs) => (xs.length < 3 ? xs.join(' and ') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const article = (x) => `${/^[aeio]/.test(x) ? 'an' : 'a'} ${x}`;
/** lead: what the line starts with when the heading has already said "for every". */
const sentence = ({ every, there, with: claims }, k, lead = null) => {
  const parts = [];
  if (every.length) parts.push(`${lead === '' ? '' : 'for every '}${list(every)}`);
  if (there.length) parts.push(`there is ${list(there.map(article))}`);
  const named = parts.join(', ');
  if (!claims.length) return named || `diagram $J_{${k + 1}}$ holds`;
  if (!named) return `${lead === '' ? 'such that ' : ''}${list(claims)}`;
  return `${named} ${there.length ? 'with' : lead === '' ? 'with' : 'we have'} ${list(claims)}`;
};

/**
 * The rule as a proposition in Markdown: hypotheses, then the conclusion, each with a link.
 * A block is said by its title; a diagram by its arrows and the equalities it states.
 * Links to diagrams are "#diagram-3"; the page turns them into a jump to that diagram.
 */
export function inWords(rule, lookup) {
  const known = new Set(), chain = links(rule);
  const plain = !rule.joins?.length && !rule.not?.length;
  const text = chain.map((l, k) => {
    // In the usual shape, what the hypotheses bring in is for every one, said once above them.
    const given = plain && !rule.definition && k < chain.length - 1;
    if (!l.block) return `${sentence(saying(rule.steps[l.from], known, given), l.from, given || (rule.definition && !k) ? '' : null)} [→](#diagram-${l.from + 1} "Show diagram ${l.from + 1}")`;
    saying(rule.steps[l.from], known); // what the block is about is known from here on; the rest of its letters are its own
    const inc = lookup(l.block.rule), title = inc ? renameTitle(inc.title, l.block.with) : l.block.rule;
    return `${title} [→](#/rules/${l.block.rule} "Open: ${plainTitle(title).replace(/"/g, '')}")`;
  });
  const bullets = (xs) => xs.map((x) => `* ${x}`).join('\n'), lead = rule.definition ? `**Definition.** ${rule.title} means:` : '**Proposition.**';
  if (rule.joins?.length || rule.not?.length) {
    const js = joinsOf(rule, text.length), no = new Set(rule.not ?? []), line = (x, k) => `${k ? `**${js[k - 1]}** ` : ''}${no.has(k) ? '**not:** ' : ''}${x}`;
    return `${lead}\n\n${bullets(text.map(line))}\n\n*Read “not” first, then “and”, then “or”, then “implies”.*\n`;
  }
  if (text.length === 1) return `${lead}\n\n${bullets(text)}\n`;
  return `${lead} ${rule.definition ? 'if' : chain.slice(0, -1).some((l) => l.block) ? 'Whenever' : 'For every'}\n\n${bullets(text.slice(0, -1))}\n\n${rule.definition ? 'then' : 'Then'}\n\n${bullets(text.slice(-1))}\n`;
}
