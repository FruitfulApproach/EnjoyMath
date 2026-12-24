// What the letters in a name or a diagram stand for. Shared with the workflow.
// "n : \mathbb{N}; k : a field; m" declares n, k and m. A letter that nothing gives a type is an integer.
export const UNTYPED = '\\mathbb{Z}';
const NAME = /^(?:[A-Za-z]|\\[a-zA-Z]+(?:\{[A-Za-z]+\})?)(?:_(?:[A-Za-z0-9]|\{[^{}]*\}))?'*$/;

/** The declarations in a line of text, as [{name, type?}]. */
export const parseWhere = (text) => String(text ?? '').split(/[;\n]/).map((x) => x.trim()).filter(Boolean).map((x) => { const at = x.indexOf(':'), name = (at < 0 ? x : x.slice(0, at)).trim().replace(/^\$|\$$/g, ''), type = at < 0 ? '' : x.slice(at + 1).trim(); return { name, ...(type && { type }) }; });
export const whereText = (list) => (list ?? []).map((x) => (x.type ? `${x.name} : ${x.type}` : x.name)).join('; ');
/** Throws on anything malformed. Returns undefined when nothing is declared. */
export function validateWhere(list) {
  if (list === undefined || list === null) return undefined;
  if (!Array.isArray(list) || list.length > 12) throw new Error('At most 12 variables can be declared.');
  const seen = new Set(), out = list.map((x) => {
    const name = String(x?.name ?? '').trim(), type = String(x?.type ?? '').trim();
    if (!NAME.test(name) || name.length > 30) throw new Error(`“${name.slice(0, 40)}” is not a variable. Write one letter, then a colon and its type, as in “n : \\mathbb{N}”.`);
    if (seen.has(name)) throw new Error(`The variable ${name} is declared twice.`);
    if (type.length > 80 || /[\n;<>]/.test(type)) throw new Error(`The type of ${name} is one line of at most 80 characters.`);
    seen.add(name);
    return { name, ...(type && { type }) };
  });
  return out.length ? out : undefined;
}

/** Small letters in the subscripts and superscripts of a label: the ones that count or number something. */
export function indices(label) {
  const found = new Set(), s = String(label ?? '');
  for (let i = 0; i < s.length; i++) {
    if (!'_^'.includes(s[i])) continue;
    let end = i + 2;
    if (s[i + 1] === '{') for (let depth = 1; end < s.length && depth; end++) depth += s[end] === '{' ? 1 : s[end] === '}' ? -1 : 0;
    else if (s[i + 1] === '\\') continue;
    for (const [x] of s.slice(i + 1, end).replace(/\\(?:text\w*|operatorname|math\w+)\s*\{[^{}]*\}|\\[a-zA-Z]+/g, ' ').matchAll(/[a-z]'*/g)) found.add(x);
  }
  return found;
}
/** Every variable with its type: the declared ones, then indices nobody declared. known: letters a diagram already explains. */
export function typesOf(labels, where = [], known = new Set()) {
  const said = (where ?? []).map((x) => ({ name: x.name, type: x.type ?? UNTYPED })), have = new Set(said.map((x) => x.name));
  for (const l of labels) for (const x of indices(l)) if (!have.has(x) && !known.has(x)) { have.add(x); said.push({ name: x, type: UNTYPED }); }
  return said;
}
/** Is a type written in words, like "a field", rather than as a set? */
export const inWords = (type) => /^[a-z]+ /.test(type);
