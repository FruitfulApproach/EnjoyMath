// Reading KaTeX labels: which letters they use, and when two of them say the same thing.
const SUB = "'*(?:_(?:\\{[^{}]*\\}|\\\\[a-zA-Z]+|[A-Za-z0-9]))?'*";
const GREEK = '\\\\(?:var)?(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)(?![a-zA-Z])';
const TOKEN = new RegExp([
  `(?<v>\\\\(?:mathcal|mathscr|mathfrak|overline|bar|hat|tilde|widetilde|widehat|vec)\\{[^{}]*\\}${SUB}|${GREEK}${SUB}|[A-Za-z]${SUB})`,
  '\\\\(?:text|operatorname|mathrm|mathbf|mathbb|mathsf)\\{[^{}]*\\}', '\\\\[a-zA-Z]+', '\\\\.', '\\s+', '[^]',
].join('|'), 'g');
export const tidy = (s) => s.replace(/\^\{?\\prime\}?/g, "'").replace(/_\{([A-Za-z0-9])\}/g, '_$1');
/** [{t: text, v: is it a letter that can stand for something}] */
export const lex = (s) => [...tidy(s).matchAll(TOKEN)].map((m) => ({ t: m[0], v: m.groups.v !== undefined }));
export const join = (ts) => ts.reduce((out, { t }) => out + (/\\[a-zA-Z]+$/.test(out) && /^[a-zA-Z]/.test(t) ? ' ' : '') + t, '');
export const blank = (l) => typeof l !== 'string' || !l.trim() || l.trim() === '\\bullet';

/** h \circ (g \circ f) -> its factors [h, g, f], each a list of tokens without spaces. */
export function factors(ts) {
  ts = ts.filter((x) => x.t.trim());
  const parts = [[]];
  let depth = 0, wraps = ts[0]?.t === '(';
  ts.forEach((x, i) => {
    if ('([{'.includes(x.t) || x.t === '\\langle') depth++; else if (')]}'.includes(x.t) || x.t === '\\rangle') depth--;
    if (!depth && i < ts.length - 1) wraps = false;
    if (x.t === '\\circ' && !depth) parts.push([]); else parts.at(-1).push(x);
  });
  if (wraps && ts.at(-1).t === ')') return factors(ts.slice(1, -1));
  return parts.length === 1 ? parts : parts.flatMap(factors);
}
export const keyOf = (fs) => fs.map((f) => f.map((x) => x.t).join('\u0001')).join('\u0002');
export const normal = (label) => keyOf(factors(lex(label)));
export const textOf = (fs) => fs.map(join).join(' \\circ ');
