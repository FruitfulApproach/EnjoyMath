// Reading KaTeX labels: which letters they use, and when two of them say the same thing.
const SUB = "'*(?:_(?:\\{[^{}]*\\}|\\\\[a-zA-Z]+|[A-Za-z0-9]))?'*";
const GREEK = '\\\\(?:var)?(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)(?![a-zA-Z])';
const TOKEN = new RegExp([
  `(?<v>\\\\(?:mathcal|mathscr|mathfrak|overline|bar|hat|tilde|widetilde|widehat|vec)\\{[^{}]*\\}${SUB}|${GREEK}${SUB}|[A-Za-z]${SUB})`,
  '\\\\(?:text|operatorname|mathrm|mathbf|mathbb|mathsf)\\{[^{}]*\\}', '\\\\[a-zA-Z]+', '\\\\.', '\\s+', '[^]',
].join('|'), 'g');
// Images under a functor hold their argument in braces: U({X}) is U(X), {X}^{ab} is X^{ab}.
const bare = (s) => { for (let was; was !== s;) { was = s; s = s.replace(/([(\[,]\s*)\{([^{}]*)\}(?=\s*[)\],])/g, '$1$2').replace(/(^|\s|\\(?:otimes|times|circ|oplus|Sigma))\{([A-Za-z]'*)\}/g, (_, a, b) => (a.startsWith('\\') ? `${a} ${b}` : a + b)); } return s; };
export const tidy = (s) => bare(s.replace(/\^\{?\\prime\}?/g, "'").replace(/_\{([A-Za-z0-9])\}/g, '_$1'));
/** [{t: text, v: is it a letter that can stand for something}] */
/** "x, y \\in X" -> {elements: ['x', 'y'], object: 'X'}. Only an \\in outside all brackets counts. */
export function splitElements(label) {
  const s = String(label ?? '');
  if (!s.includes('\\in')) return { elements: [], object: s };
  const elements = [];
  for (let i = 0, from = 0, depth = 0; i < s.length; i++) {
    if ('([{'.includes(s[i]) || s.startsWith('\\langle', i)) depth++; else if (')]}'.includes(s[i]) || s.startsWith('\\rangle', i)) depth--;
    else if (!depth && s[i] === ',') { elements.push(s.slice(from, i).trim()); from = i + 1; } else if (!depth && /^\\in(?![a-zA-Z])/.test(s.slice(i, i + 4))) { elements.push(s.slice(from, i).trim()); const object = s.slice(i + 3).trim(); return elements.every(Boolean) && object ? { elements, object } : { elements: [], object: s }; }
  }
  return { elements: [], object: s };
}
export const joinElements = (elements, object) => (elements.length ? `${elements.join(', ')} \\in ${object}` : object);
/** An object is known by its own name, whatever elements are written in front of it. */
const objectOf = (label) => splitElements(label).object;

const seen = new Map(); // the same few labels are read over and over
export const lex = (s) => {
  let r = seen.get(s);
  if (!r) { r = Object.freeze([...tidy(objectOf(s)).matchAll(TOKEN)].map((m) => Object.freeze({ t: m[0], v: m.groups.v !== undefined }))); if (seen.size > 4000) seen.clear(); seen.set(s, r); }
  return r;
};
export const join = (ts) => ts.reduce((out, { t }) => out + (/\\[a-zA-Z]+$/.test(out) && /^[a-zA-Z]/.test(t) ? ' ' : '') + t, '');
export const blank = (l) => typeof l !== 'string' || !l.trim() || l.trim() === '\\bullet';

/** h \circ (g \circ f) -> its factors [h, g, f], each a list of tokens without spaces. */
export function factors(ts) {
  ts = ts.filter((x) => x.t.trim());
  const parts = [[]];
  let depth = 0, wraps = ts[0]?.t === '(', list = false;
  ts.forEach((x, i) => {
    if ('([{'.includes(x.t) || x.t === '\\langle') depth++; else if (')]}'.includes(x.t) || x.t === '\\rangle') depth--;
    if (!depth && i < ts.length - 1) wraps = false;
    if (depth === 1 && x.t === ',') list = true;
    if (x.t === '\\circ' && !depth) parts.push([]); else parts.at(-1).push(x);
  });
  if (wraps && !list && ts.at(-1).t === ')') return factors(ts.slice(1, -1));
  return parts.length === 1 ? parts : parts.flatMap(factors);
}
export const keyOf = (fs) => fs.map((f) => f.map((x) => x.t).join('\u0001')).join('\u0002');
export const normal = (label) => keyOf(factors(lex(label)));
export const textOf = (fs) => fs.map(join).join(' \\circ ');
