// Shared by the Diagrams page and the tools.
export const PER_PAGE = 24;

/** The page numbers worth offering: the ends and the neighbours, with null for a gap. */
export function pageList(at, last) {
  const near = [...new Set([1, last, at - 2, at - 1, at, at + 1, at + 2])].filter((n) => n >= 1 && n <= last).sort((a, b) => a - b);
  return near.flatMap((n, i) => (i && n - near[i - 1] > 1 ? [null, n] : [n]));
}
