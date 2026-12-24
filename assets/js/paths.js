// The equalities a commuting diagram states: for every two objects, all ways from one to the other are equal.
// No page code here.
import { blank, factors, lex, normal, splitElements } from './labels.js';

const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const LIMIT = 4000, PER_LINE = 40;

const order = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** Longest compositions first; of equal length, alphabetical as written, factor by factor. */
function compare(a, b) {
  if (a.arrows.length !== b.arrows.length) return b.arrows.length - a.arrows.length;
  for (let i = 0; i < a.key.length; i++) if (a.key[i] !== b.key[i]) return order(a.key[i], b.key[i]);
  for (let i = 0; i < a.arrows.length; i++) if (a.arrows[i] !== b.arrows[i]) return a.arrows[i] - b.arrows[i];
  return 0;
}

/**
 * {lines: [{from, to, paths: [{arrows, tex}], tex}], cut}. Arrows are cell numbers in the order one follows them;
 * tex is written as usual, last arrow first. Lines with short compositions come first. cut: there were too many.
 */
export function equalPaths(q) {
  const n = q[1], cells = q.slice(2), out = Array.from({ length: n }, () => []);
  cells.forEach((c, i) => { if (i >= n && c[0] < n && c[1] < n && !/^corner/.test(optsOf(c).style?.name ?? '')) out[c[0]].push(i); });
  const object = (v) => (blank(cells[v][2]) ? '\\bullet' : splitElements(cells[v][2]).object);
  const isSum = (l) => factors(lex(l)).length > 1 || (() => { let d = 0; return lex(l).some(({ t }) => { if ('([{'.includes(t)) d++; else if (')]}'.includes(t)) d--; return !d && /^[+\-]$/.test(t); }); })();
  const name = (i, alone) => { const l = cells[i][2]; return blank(l) ? `(${object(cells[i][0])} \\to ${object(cells[i][1])})` : !alone && isSum(l) ? `(${l})` : l; };
  const key = (i) => (blank(cells[i][2]) ? `~${cells[i][0]}` : normal(cells[i][2]));
  const lines = [];
  let count = 0, cut = false;
  for (let from = 0; from < n; from++) {
    const found = new Map();
    const walk = (v, arrows, seen) => {
      for (const i of out[v]) {
        const to = cells[i][1];
        if (seen.has(to)) continue; // a commuting diagram has no cycles, but be safe
        if (++count > LIMIT) { cut = true; return; }
        const path = [...arrows, i];
        found.set(to, [...(found.get(to) ?? []), path]);
        walk(to, path, new Set(seen).add(to));
      }
    };
    walk(from, [], new Set([from]));
    for (const [to, ways] of found) {
      if (ways.length < 2) continue;
      let paths = ways.map((arrows) => { const written = [...arrows].reverse(); return { arrows, key: written.map(key), tex: written.map((i) => name(i, arrows.length === 1)).join(' \\circ ') }; }).sort(compare);
      if (paths.length > PER_LINE) { paths = paths.slice(0, PER_LINE); cut = true; }
      // An arrow that is itself called g \circ f is bracketed, so that "g \circ f = (g \circ f)" says something.
      const plain = new Set(paths.filter((p) => p.arrows.length > 1).map((p) => normal(p.tex)));
      for (const p of paths) if (p.arrows.length === 1 && isSum(p.tex) && plain.has(normal(p.tex))) p.tex = `(${p.tex})`;
      lines.push({ from, to, paths });
    }
  }
  lines.sort((a, b) => a.paths[0].arrows.length - b.paths[0].arrows.length || compare(a.paths[0], b.paths[0]) || a.from - b.from || a.to - b.to);
  return { cut, lines: lines.map(({ from, to, paths }) => ({ from, to, paths: paths.map(({ arrows, tex }) => ({ arrows, tex })), tex: paths.map((p) => p.tex).join(' = ') })) };
}
/** Ready to paste into a page. */
export const texBlock = (lines) => `$$\n${lines.length === 1 ? lines[0].tex : `\\begin{aligned}\n${lines.map((l) => `& ${l.tex}`).join(' \\\\\n')}\n\\end{aligned}`}\n$$\n`;
