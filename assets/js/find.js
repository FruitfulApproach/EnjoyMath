// Filtering the Diagrams page. Pure, so the tests can use it.
import { describeKey } from './canon.js';
import { phrase, plainName } from './categories.js';
import { exactPhrase } from './exact.js';

const fold = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’′]/g, "'").replace(/×/g, 'x');

/** Everything a visitor might look for a diagram by. category: slug -> category or undefined. */
export function wordsOf(x, category = () => undefined) {
  const cells = x.diagram.slice(2), labels = cells.map((c) => c.find((v, i) => i > 1 && typeof v === 'string') ?? '').filter(Boolean), style = JSON.stringify(cells);
  const cats = (x.categories ?? [x.category]).map((slug) => { const c = category(slug); return c ? `${slug} ${phrase(c)} ${plainName(c.name)}` : slug; });
  return fold([describeKey(x.key), x.name ?? '', (x.file ?? '').replace(/\.json$/, '').replaceAll('-', ' '), x.commutes ? 'commutes' : 'non-commutative', exactPhrase(x)?.text ?? '',
    /"mono"/.test(style) ? 'mono monomorphism' : '', /"epi"/.test(style) ? 'epi epimorphism' : '', /"dashed"/.test(style) ? 'dashed' : '',
    ...cats, ...labels, ...labels.map(plainName), ...(x.tags ?? []), ...(x.topics ?? []), ...x.from.map(([, text]) => text)].join(' | '));
}

/** A test for the text of wordsOf: every word has to be there. Short words and counts have to match whole. */
export function matcher(filter) {
  const parts = fold(filter).match(/\d+ (?:objects?|arrows?)\b|\S+/g) ?? [];
  const tests = parts.map((p) => {
    const count = p.match(/^(\d+) (object|arrow)/);
    if (count) return new RegExp(`(?<!\\d)${count[1]} ${count[2]}`);
    const safe = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(p.length > 2 ? safe : `(?<![\\p{L}\\p{N}'])${safe}(?![\\p{L}\\p{N}'])`, 'u');
  });
  return (text) => tests.every((t) => t.test(text));
}
