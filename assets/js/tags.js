// Topics: tags on rules, proofs, diagrams, pages and single statements. Shared with the workflow and the index builder.
// A tag is known by its lower-case form; tag_db/<slug>.json keeps how it is written and what it is about.
import { sha256 } from './sha256.js';
import { plainName } from './categories.js';

export const TAG = /^[a-z0-9][a-z0-9 +-]{0,38}[a-z0-9]$/;
export const MOST = 8;
export function validateTags(list) {
  if (list === undefined) return undefined;
  const tags = [...new Set((Array.isArray(list) ? list : [null]).map((t) => String(t ?? '').trim().toLowerCase()))];
  if (tags.length > MOST || !tags.every((t) => TAG.test(t))) throw new Error(`Tags are at most ${MOST} short names in letters, digits, spaces and dashes.`);
  return tags.length ? tags : undefined;
}
export const splitTags = (text) => text.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);

/** "$3\\times 3$ Lemma" -> "3x3 Lemma": the letters a tag is known by when its title has mathematics in it. */
const letters = (title) => title.replace(/\s*\\times(?![a-zA-Z])\s*/g, 'x').replace(/\\(?:math\w+|text\w*|operatorname)\b/g, '').replace(/[^A-Za-z0-9 +-]/g, '').replace(/\s+/g, ' ').trim();
/** A title in plain words, for the browser tab and for screen readers: "3×3 Lemma". */
export const tagWords = (title) => title.replace(/\$([^$]*)\$/g, (_, x) => plainName(x)).replace(/\s*×\s*/g, '×').replace(/\s+/g, ' ').trim();

/**
 * One tag of its own: {name, title?, description?}. The name is what files refer to and never changes.
 * The title is what readers see: it can be edited at any time and may contain $…$.
 */
export function validateTag(t) {
  const line = (x) => String(x ?? '').trim().replace(/\s+/g, ' '), said = line(t?.name), maths = said.includes('$'), name = maths ? letters(said) : said, title = line(t?.title) || (maths ? said : ''), description = String(t?.description ?? '').trim();
  if (title.length > 80) throw new Error('The title of a tag can have 80 characters at most.');
  if ((title.match(/\$/g) ?? []).length % 2 || /\$\s*\$/.test(title)) throw new Error('Put mathematics between two dollar signs, as in “$3\\times 3$ Lemma”.');
  if (!TAG.test(name.toLowerCase())) throw new Error('A tag is 2 to 40 letters, digits, spaces and dashes, such as “group theory”.');
  if (description.length > 300 || /[\n<>]/.test(description)) throw new Error('Describe the tag in one line of at most 300 characters.');
  return { name, ...(title && title !== name && { title }), ...(description && { description }) };
}
export const tagSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/* Statements carry their tags after their name: "::: theorem Pasting {tags: group theory, sheaves}" */
export const TAGGABLE = ['definition', 'theorem', 'lemma', 'proposition', 'corollary', 'example', 'remark', 'exercise', 'proof'];
export function splitLabel(label) {
  const m = label.match(/^(.*?)\s*\{tags:([^{}]*)\}\s*$/);
  if (!m) return { name: label.trim() };
  let tags; try { tags = validateTags(splitTags(m[2])); } catch { /* not tags: leave them out */ }
  return { name: m[1].trim(), ...(tags && { tags }) };
}
/** Names a statement by what it says, so tags find it after other parts of the page have changed. */
export const statementKey = (kind, name, body) => sha256(`${kind}\n${name}\n${body.trim()}`).slice(0, 12);
/** Every tagged or taggable statement of a page, with where its first line sits in the source. */
export function statements(src) {
  const text = src.replace(/^ {0,3}(`{3,}|~{3,})[\s\S]*?\n {0,3}\1[`~]*[ \t]*$/gm, (code) => code.replace(/[^\n]/g, ' ')); // examples in code are not statements
  return [...text.matchAll(/^(:{3,}) *(\w+) *(.*)\n([\s\S]*?)\n\1 *$/gm)].filter((m) => TAGGABLE.includes(m[2])).map((m) => {
    const { name, tags } = splitLabel(m[3]), from = m.index + m[0].indexOf('\n') + 1;
    return { kind: m[2], name, tags, body: src.slice(from, from + m[4].length), key: statementKey(m[2], name, src.slice(from, from + m[4].length)), at: m.index, line: m[0].slice(0, m[0].indexOf('\n')), colons: m[1] };
  });
}
