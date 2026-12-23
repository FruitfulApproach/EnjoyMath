// Diagram chases: proofs of a diagram rule, one diagram at a time. No page code here:
// the workflow and the index builder use this too.
//
// A rule J1 => J2 => ... => Jn applies to a diagram D when J1 matches D or a part of D
// once J1's variables are replaced by D's labels. J2 .. J(n-1) are further hypotheses, so
// they still have to be shown; Jn is the conclusion.
import { validate } from './qjson.js';
import { SLUG } from './categories.js';
import { hasCycle } from './cycles.js';
import { applies } from './functors.js';

/* ---- labels ---- */
const SUB = "'*(?:_(?:\\{[^{}]*\\}|\\\\[a-zA-Z]+|[A-Za-z0-9]))?'*";
const GREEK = '\\\\(?:var)?(?:alpha|beta|gamma|delta|epsilon|zeta|eta|theta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Upsilon|Phi|Psi|Omega)(?![a-zA-Z])';
const TOKEN = new RegExp([
  `(?<v>\\\\(?:mathcal|mathscr|mathfrak|overline|bar|hat|tilde|widetilde|widehat|vec)\\{[^{}]*\\}${SUB}|${GREEK}${SUB}|[A-Za-z]${SUB})`,
  '\\\\(?:text|operatorname|mathrm|mathbf|mathbb|mathsf)\\{[^{}]*\\}', '\\\\[a-zA-Z]+', '\\\\.', '\\s+', '[^]',
].join('|'), 'g');
const tidy = (s) => s.replace(/\^\{?\\prime\}?/g, "'").replace(/_\{([A-Za-z0-9])\}/g, '_$1');
/** [{t: text, v: is it a letter that can stand for something}] */
const lex = (s) => [...tidy(s).matchAll(TOKEN)].map((m) => ({ t: m[0], v: m.groups.v !== undefined }));
const join = (ts) => ts.reduce((out, { t }) => out + (/\\[a-zA-Z]+$/.test(out) && /^[a-zA-Z]/.test(t) ? ' ' : '') + t, '');
const blank = (l) => typeof l !== 'string' || !l.trim() || l.trim() === '\\bullet';

/** h \circ (g \circ f) -> its factors [h, g, f], each a list of tokens without spaces. */
function factors(ts) {
  ts = ts.filter((x) => x.t.trim());
  const parts = [[]];
  let depth = 0, wraps = ts[0]?.t === '(';
  ts.forEach((x, i) => {
    if ('([{'.includes(x.t)) depth++; else if (')]}'.includes(x.t)) depth--;
    if (!depth && i < ts.length - 1) wraps = false;
    if (x.t === '\\circ' && !depth) parts.push([]); else parts.at(-1).push(x);
  });
  if (wraps && ts.at(-1).t === ')') return factors(ts.slice(1, -1));
  return parts.length === 1 ? parts : parts.flatMap(factors);
}
const keyOf = (fs) => fs.map((f) => f.map((x) => x.t).join('\u0001')).join('\u0002');
const norm = (label) => keyOf(factors(lex(label)));
const textOf = (fs) => fs.map(join).join(' \\circ ');
/** The variable a label consists of, or null. */
const single = (label) => { if (blank(label)) return null; const f = factors(lex(label)); return f.length === 1 && f[0].length === 1 && f[0][0].v ? f[0][0].t : null; };
const labels = (steps) => steps.flatMap((s) => s.diagram.slice(2).map((c) => c[2])).filter((l) => !blank(l));
/** The variables of a rule: every letter that names an object, an arrow, or a factor of a composite. */
export const variables = (steps) => new Set(labels(steps).flatMap((l) => factors(lex(l))).filter((f) => f.length === 1 && f[0].v).map((f) => f[0].t));
/** Every letter used in these diagrams. */
export const lettersIn = (steps) => new Set(labels(steps).flatMap((l) => lex(l).filter((x) => x.v).map((x) => x.t)));

/** Replaces variables, bracketing only where the reading would change. */
export function substitute(label, sub) {
  if (blank(label)) return label ?? '';
  const ts = lex(label), solid = ts.map((x, i) => i).filter((i) => ts[i].t.trim());
  return join(ts.map((x, i) => {
    if (!x.v || !sub.has(x.t)) return x;
    const value = sub.get(x.t), at = solid.indexOf(i), before = ts[solid[at - 1]]?.t ?? '', after = ts[solid[at + 1]]?.t ?? '';
    if (before === '_' || before === '^') return { t: `{${value}}` };
    const fs = factors(lex(value)), plain = fs.length === 1 && (fs[0].length === 1 || !fs[0].some((y) => /^[+\-,]$/.test(y.t)) && fs[0][0].t.startsWith('\\'));
    const open = ['', '(', '[', '{', ','], shut = ['', ')', ']', '}', ',', "'"];
    const safe = open.includes(before) && shut.includes(after) || (fs.length > 1 && [...open, '\\circ'].includes(before) && [...shut, '\\circ'].includes(after));
    return { t: plain || safe || fs[0].length === 1 && fs.length === 1 ? value : `(${value})` };
  }));
}
const substituteAll = (q, sub) => [q[0], q[1], ...q.slice(2).map((c) => (typeof c[2] === 'string' ? [c[0], c[1], substitute(c[2], sub), ...c.slice(3)] : c))];

/* All ways to read `target` as `pattern` with its variables filled in, extending sub. */
function* unify(pattern, target, vars, sub) {
  const ps = factors(lex(pattern)), ts = factors(lex(target));
  if (ps.length === 1 && ps[0].length > 1 && ts.length === 1 && ts[0].length === ps[0].length) { // F(f) against F(g)
    const next = new Map(sub);
    for (const [i, p] of ps[0].entries()) {
      const t = ts[0][i];
      if (p.v && vars.has(p.t) && t.v) { if (next.has(p.t) && norm(next.get(p.t)) !== norm(t.t)) return; next.set(p.t, t.t); } else if (p.t !== t.t) { yield* whole(); return; }
    }
    yield next;
    return;
  }
  function* whole() { if (norm(substitute(pattern, sub)) === norm(target)) yield sub; }
  function* go(i, j, s) {
    if (i === ps.length) { if (j === ts.length) yield s; return; }
    const p = ps[i], name = p.length === 1 && p[0].v && vars.has(p[0].t) ? p[0].t : null;
    if (name && !s.has(name)) {
      for (let k = j + 1; k <= ts.length - (ps.length - i - 1); k++) yield* go(i + 1, k, new Map(s).set(name, textOf(ts.slice(j, k))));
      return;
    }
    const want = factors(lex(substitute(join(p), s)));
    if (keyOf(want) === keyOf(ts.slice(j, j + want.length))) yield* go(i + 1, j + want.length, s);
  }
  if (ps.length === 1 && ps[0].length > 1) yield* whole(); else yield* go(0, 0, sub);
}

/* ---- diagrams ---- */
const optsOf = (c) => c.find((o) => o && typeof o === 'object' && !Array.isArray(o)) ?? {};
const corner = (c) => { const n = optsOf(c).style?.name ?? ''; return /^corner/.test(n) ? n : ''; };
/** What an arrow's style claims about it. */
const claims = (c) => {
  const o = optsOf(c), s = o.style ?? {};
  return [corner(c) && `corner:${corner(c)}`, ['mono', 'hook'].includes(s.tail?.name) && 'mono', s.head?.name === 'epi' && 'epi', s.head?.name === 'none' && (o.level ?? 1) > 1 && 'equal'].filter(Boolean);
};
const LIMIT = 40000; // enough for any diagram a person draws; stops hostile input

/** Every one-to-one placement of pattern p inside d. label(i, j, state) returns the new states. */
function* placements(p, d, label, start) {
  const n = p[1], N = d[1], P = p.slice(2), D = d.slice(2);
  if (P.length > D.length || n > N) return;
  const has = D.map((c, i) => (i < N ? [] : claims(c))), wants = P.map((c, i) => (i < n ? [] : claims(c)));
  // Arrows that touch what is already placed come first.
  const order = [], seen = new Set(), rest = new Set(P.keys());
  for (const i of [...rest]) if (i < n) rest.delete(i);
  while (rest.size) {
    const ready = [...rest].filter((i) => [P[i][0], P[i][1]].every((e) => e < n || seen.has(e)));
    if (!ready.length) return; // an arrow pointing at itself
    const pick = ready.find((i) => seen.has(P[i][0]) || seen.has(P[i][1])) ?? ready[0];
    order.push(pick); rest.delete(pick); [pick, P[pick][0], P[pick][1]].forEach((e) => seen.add(e));
  }
  for (let i = 0; i < n; i++) if (!seen.has(i)) order.push(i);
  let steps = 0;
  function* place(pairs, map, used, state) {
    // Places several cells at once: an arrow and whichever of its ends are new.
    if (!pairs.length) { yield [map, used, state]; return; }
    const [[i, j], ...more] = pairs;
    if (map.has(i)) { if (map.get(i) === j) yield* place(more, map, used, state); return; }
    if (used.has(j)) return;
    for (const s of label(P[i][2], D[j][2], state)) yield* place(more, new Map(map).set(i, j), new Set(used).add(j), s);
  }
  function* go(k, map, used, state) {
    if (++steps > LIMIT) return;
    if (k === order.length) { yield { map, state }; return; }
    const i = order[k];
    for (let j = i < n ? 0 : N; j < (i < n ? N : D.length); j++) {
      if (used.has(j) || !wants[i].every((w) => has[j].includes(w)) || !!corner(P[i]) !== !!corner(D[j])) continue;
      if (i >= n && ((P[i][0] < n) !== (D[j][0] < N) || (P[i][1] < n) !== (D[j][1] < N))) continue;
      const pairs = i < n ? [[i, j]] : [[i, j], [P[i][0], D[j][0]], [P[i][1], D[j][1]]];
      for (const [m, u, s] of place(pairs, map, used, state)) yield* go(k + 1, m, u, s);
    }
  }
  yield* go(0, new Map(), new Set(), start);
}

/** Is diagram step a, names and all, a part of step b? loose: b may leave cells unnamed. */
export function within(a, b, loose = false) {
  if (a.commutes && !b.commutes) return false;
  const same = (x, y, s) => (blank(x) || (blank(y) ? loose : norm(x) === norm(y)) ? [s] : []);
  return !placements(a.diagram, b.diagram, same, 0).next().done;
}
export const same = (a, b) => a.category === b.category && a.commutes === b.commutes && a.diagram.length === b.diagram.length && a.diagram[1] === b.diagram[1] && within(a, b) && within(b, a);

const fits = (ruleCategory, ours, cats) => ruleCategory === ours || applies({ domain: ruleCategory }, cats(ours));

function* matchStep(pattern, step, vars, sub, cats) {
  if ((pattern.commutes && !step.commutes) || !fits(pattern.category, step.category, cats)) return;
  const label = (x, y, s) => {
    if (blank(x)) return [s];
    if (blank(y)) return single(x) && vars.has(single(x)) ? [s] : [];
    return unify(x, y, vars, s);
  };
  yield* placements(pattern.diagram, step.diagram, label, sub);
}

/** A name nobody is using: f, f', f'', ... */
export function freshName(v, taken) { while (taken.has(v)) v = /_/.test(v) ? v.replace('_', "'_") : `${v}'`; return v; }

/**
 * Ways to apply a rule to steps[at]: [{sub, cells, whole, choose}]. Hypotheses after the first
 * are looked for among the steps so far. `choose` lists the variables left for a person to name.
 */
export function matches(rule, steps, at, cats, max = 12) {
  if (rule.steps.length < 2) return [];
  const vars = variables(rule.steps), step = steps[at], found = new Map(), taken = lettersIn(steps);
  for (const { map, state } of matchStep(rule.steps[0], step, vars, new Map(), cats)) {
    let sub = state;
    for (const hyp of rule.steps.slice(1, -1)) for (const s of steps.slice(0, at + 1)) {
      const hit = matchStep(hyp, s, vars, sub, cats).next();
      if (!hit.done) { sub = hit.value.state; break; }
    }
    const key = JSON.stringify([...sub].map(([k, v]) => [k, norm(v)]).sort());
    if (found.has(key)) continue;
    const full = new Map(sub), used = new Set(taken), choose = [];
    for (const v of vars) if (!full.has(v)) { const name = freshName(v, used); used.add(name); full.set(v, name); choose.push(v); }
    found.set(key, { sub: full, cells: new Set(map.values()), whole: map.size === step.diagram.length - 2, choose });
    if (found.size >= max) break;
  }
  return [...found.values()].sort((a, b) => b.whole - a.whole);
}

/** The rule's k-th diagram in our variables. */
export function instance(rule, k, sub, ours) {
  const s = rule.steps[k];
  return { diagram: substituteAll(s.diagram, sub), commutes: s.commutes, category: s.category === rule.steps[0].category ? ours : s.category };
}
/** The rest of the rule's chain, ready to insert after steps[at]. */
export const consequences = (slug, rule, sub, at, ours) => rule.steps.slice(1).map((_, k) => ({ ...instance(rule, k + 1, sub, ours), by: { rule: slug, from: at, at: k + 1, with: Object.fromEntries([...sub].sort(([a], [b]) => (a < b ? -1 : 1))) } }));

/* ---- checking ---- */
/**
 * One verdict per step: {is: given | rule | part | need | hand, step?, rule?, why?}.
 * "need" is a hypothesis nobody has shown yet; "hand" is left to the reader as an exercise.
 */
export function check(steps, theorem, rules, cats) {
  return steps.map((s, i) => {
    const by = s.by ?? {}, earlier = steps.slice(0, i);
    if (by.given !== undefined && by.given < theorem.steps.length - 1 && same(s, theorem.steps[by.given])) return { is: 'given' };
    const inside = earlier.findIndex((e) => e.category === s.category && within(s, e));
    const r = by.rule && rules(by.rule), from = steps[by.from];
    if (r && from && by.from < i && by.at < r.steps.length) {
      const sub = new Map(Object.entries(by.with ?? {})), last = r.steps.length - 1;
      const holds = (k, e) => fits(r.steps[k].category, e.category, cats) && within(instance(r, k, sub, e.category), e, true);
      if (holds(0, from) && same(s, instance(r, by.at, sub, from.category))) {
        if (by.at < last) return inside >= 0 ? { is: 'part', step: inside } : { is: 'need', rule: by.rule };
        // Names that first appear in the conclusion say "there is a ..." and must be new.
        const old = variables(r.steps.slice(0, last)), news = [...variables([r.steps[last]])].filter((v) => !old.has(v));
        const taken = lettersIn(earlier), clash = news.map((v) => sub.get(v) ?? v).find((v) => taken.has(tidy(v)));
        if (clash) return { is: 'hand', why: `The name $${clash}$ was already in use, but this rule introduces a new one.` };
        const missing = r.steps.slice(1, last).findIndex((_, k) => !earlier.some((e) => holds(k + 1, e)));
        return missing < 0 ? { is: 'rule', rule: by.rule, step: by.from } : { is: 'need', rule: by.rule, why: `Diagram ${missing + 2} of the rule has to be shown first.` };
      }
    }
    if (inside >= 0) return { is: 'part', step: inside };
    return { is: 'hand', ...(by.rule && { why: 'The rule named here does not give this diagram (any more).' }) };
  });
}
/** Totals for lists: is it finished, and how big is it? */
export function summary(chase, theorem, rules, cats) {
  const v = check(chase.steps, theorem, rules, cats), count = (k) => v.filter((x) => x.is === k).length;
  const reached = same(chase.steps.at(-1), theorem.steps.at(-1)) && v.at(-1).is !== 'given';
  return { finished: reached && !count('need'), reached, needs: count('need'), hand: count('hand'), length: chase.steps.length,
    rules: [...new Set(v.filter((x) => x.is === 'rule').map((x) => x.rule))], largest: Math.max(...chase.steps.map((s) => s.diagram.length - 2)) };
}

export const CHASE_PATH = /^chase_db\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;
export function validateChase(c) {
  const ok = (cond, why) => { if (!cond) throw new Error(why); };
  ok(c && typeof c === 'object', 'Not a diagram chase.');
  const title = String(c.title ?? '').trim(), description = String(c.description ?? '').trim();
  ok(SLUG.test(c.rule ?? ''), 'The chase does not say which rule it proves.');
  ok(title && title.length <= 120 && !/\n/.test(title), 'The proof needs a name.');
  ok(description.length <= 8000, 'The introduction is too long.');
  ok(Array.isArray(c.steps) && c.steps.length >= 1 && c.steps.length <= 60, 'A diagram chase needs between 1 and 60 steps.');
  const small = (x) => Number.isInteger(x) && x >= 0 && x < 60;
  const steps = c.steps.map((s, i) => {
    try { validate(s.diagram); } catch { throw new Error(`Step ${i + 1} is not a Quiver diagram.`); }
    ok(typeof s.commutes === 'boolean' && SLUG.test(s.category ?? ''), `Step ${i + 1} is missing its badges.`);
    ok(!s.commutes || !hasCycle(s.diagram), `Step ${i + 1} is marked as commuting but contains a cycle.`);
    const b = s.by ?? {}, note = String(b.note ?? '').trim();
    ok(note.length <= 2000, `The hint for step ${i + 1} is too long.`);
    let by = {};
    if (b.given !== undefined) { ok(small(b.given), `Step ${i + 1} has a malformed reason.`); by = { given: b.given }; }
    else if (b.rule !== undefined && small(b.from)) {
      const w = Object.entries(b.with ?? {});
      ok(b.rule !== c.rule, `Step ${i + 1} uses the rule that is being proved.`);
      ok(SLUG.test(b.rule) && b.from < i && small(b.at) && b.at > 0 && w.length <= 100 && w.every(([k, v]) => k.length <= 60 && typeof v === 'string' && v.length <= 400), `Step ${i + 1} has a malformed reason.`);
      by = { rule: b.rule, from: b.from, at: b.at, with: Object.fromEntries(w) };
    }
    if (note) by.note = note;
    return { diagram: s.diagram, commutes: s.commutes, category: s.category, by };
  });
  return { rule: c.rule, title, ...(description && { description }), steps };
}
