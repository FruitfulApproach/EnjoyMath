// Citations: which book or paper a statement or proof can be found in. bib_db.json lists the works;
// a citation names one of them, or describes another work in words. Shared with the workflow.
export const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LINK = /^https?:\/\/[^\s<>"'()]+$/;

/** {source: 'weibel', where?, url?} or {text: 'Author, Title', where?, url?} */
export function validateCitation(c) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(c && typeof c === 'object', 'A citation is malformed.');
  const line = (k, max, name) => { const v = String(c[k] ?? '').trim(); ok(v.length <= max && !/[\n<>]/.test(v), `The ${name} of a citation is too long, or has a line break or angle bracket in it.`); return v; };
  const where = line('where', 160, 'place'), url = line('url', 500, 'link'), text = line('text', 300, 'text');
  ok(!url || LINK.test(url), 'The link of a citation has to start with http:// or https://.');
  if (c.source) { ok(KEY.test(c.source) && c.source.length <= 60, 'A citation names an unknown work.'); return { source: c.source, ...(where && { where }), ...(url && { url }) }; }
  ok(text, 'Say which work is cited.');
  return { text, ...(where && { where }), ...(url && { url }) };
}
export function validateCitations(list) {
  if (list === undefined) return undefined;
  if (!Array.isArray(list) || list.length > 20) throw new Error('There can be at most 20 citations.');
  const out = [...new Map(list.map(validateCitation).map((c) => [JSON.stringify(c), c])).values()];
  return out.length ? out : undefined;
}
