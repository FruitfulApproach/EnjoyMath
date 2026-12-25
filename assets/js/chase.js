// Diagram chases: proofs of a diagram rule, one diagram at a time. No page code here:
// the workflow and the index builder use this too.
//
// A rule J1 => J2 => ... => Jn applies to a diagram D when J1 matches D or a part of D
// once J1's variables are replaced by D's labels. J2 .. J(n-1) are further hypotheses, so
// they still have to be shown; Jn is the conclusion.
import { validateTags } from './tags.js';
import { validate } from './qjson.js';
import { SLUG, named } from './categories.js';
import { hasCycle } from './cycles.js';
import { applies, image, target } from './functors.js';
import { blank, factors, join, joinElements, keyOf, lex, normal as norm, splitElements, textOf, tidy } from './labels.js';
import { includes, mentions, used, weigh } from './elements.js';
import { glue } from './glue.js';
import { validateCitations } from './cite.js';
import { exactAt, validateExact } from './exact.js';
import { derive, knowledge } from './derive.js';
import { Elements, modular, weighStep } from './modules.js';
import { horn, renameTitle } from './blocks.js';

/* ---- labels ---- */
/** The variable a label consists of, or null. */
const single = (label) => { if (blank(label)) return null; const f = factors(lex(label)); return f.length === 1 && f[0].length === 1 && f[0][0].v ? f[0][0].t : null; };
const labels = (steps) => steps.flatMap((s) => s.diagram.slice(2).map((c) => c[2])).filter((l) => !blank(l));
/** The variables of a rule: every letter that names an object, an arrow, or a factor of a composite. */
export const variables = (steps) => new Set(labels(steps).flatMap((l) => factors(lex(l))).filter((f) => f.length === 1 && f[0].v).map((f) => f[0].t));
/** Every letter used in these diagrams. */
export const lettersIn = (steps) => used(labels(steps));

/** Replaces variables, bracketing only where the reading would change. */
export function substitute(label, sub) {
  if (blank(label)) return label ?? '';
  const { elements, object } = splitElements(label);
  if (elements.length) return joinElements(elements.map((x) => substitute(x, sub)), substitute(object, sub));
  const ts = lex(label), solid = ts.map((x, i) => i).filter((i) => ts[i].t.trim());
  return join(ts.map((x, i) => {
    if (!x.v || !sub.has(x.t)) return x;
    const value = sub.get(x.t), at = solid.indexOf(i), before = ts[solid[at - 1]]?.t ?? '', after = ts[solid[at + 1]]?.t ?? '';
    if (before === '_' || before === '^') return { t: `{${value}}` };
    const fs = factors(lex(value)), plain = fs.length === 1 && (fs[0].length === 1 || !fs[0].some((y) => /^[+\-,]$/.test(y.t)) && fs[0][0].t.startsWith('\\'));
    const open = ['', '(', '[', '{', ',', '\\langle'], shut = ['', ')', ']', '}', ',', "'", '\\rangle'];
    const safe = open.includes(before) && shut.includes(after) || (fs.length > 1 && [...open, '\\circ'].includes(before) && [...shut, '\\circ'].includes(after));
    return { t: plain || safe || fs[0].length === 1 && fs.length === 1 ? value : `(${value})` };
  }));
}
const substituteAll = (q, sub) => [q[0], q[1], ...q.slice(2).map((c) => (typeof c[2] === 'string' ? [c[0], c[1], substitute(c[2], sub), ...c.slice(3)] : c))];

/* All ways to read `target` as `pattern` with its variables filled in, extending sub. */
export function* unify(pattern, target, vars, sub) {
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
  function* whole() {
    if (norm(substitute(pattern, sub)) === norm(target)) { yield sub; return; }
    // \ker a against \ker (g \circ f), \mathrm{i}_a against \mathrm{i}_{f'}: one letter is missing, and it fills the gap.
    if (ts.length !== 1) return;
    const p = ps[0], t = ts[0], open = p.flatMap((x, i) => (x.v && vars.has(x.t) && !sub.has(x.t) ? [i] : []));
    if (open.length !== 1 || t.length < p.length) return;
    let gap = t.slice(open[0], t.length - (p.length - 1 - open[0]));
    while (gap.length > 2 && ['()', '{}'].includes(gap[0].t + gap.at(-1).t)) gap = gap.slice(1, -1);
    const next = new Map(sub).set(p[open[0]].t, textOf(factors(gap)));
    if (norm(substitute(pattern, next)) === norm(target)) yield next;
  }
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
export function* placements(p, d, label, start) {
  const n = p[1], N = d[1], P = p.slice(2), D = d.slice(2);
  if (P.length > D.length || n > N) return;
  const has = D.map((c, i) => (i < N ? [] : claims(c))), wants = P.map((c, i) => (i < n ? [] : claims(c))), turn = [P, D].map((l) => l.map((c) => !!corner(c)));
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
      if (used.has(j) || !wants[i].every((w) => has[j].includes(w)) || turn[0][i] !== turn[1][j]) continue;
      if (i >= n && ((P[i][0] < n) !== (D[j][0] < N) || (P[i][1] < n) !== (D[j][1] < N))) continue;
      const pairs = i < n ? [[i, j]] : [[i, j], [P[i][0], D[j][0]], [P[i][1], D[j][1]]];
      if (pairs.some(([a, b]) => (map.has(a) ? map.get(a) !== b : used.has(b)))) continue; // no room: say so before copying anything
      for (const [m, u, s] of place(pairs, map, used, state)) yield* go(k + 1, m, u, s);
    }
  }
  yield* go(0, new Map(), new Set(), start);
}

/** Is diagram step a, names and all, a part of step b? loose: b may leave cells unnamed. */
export function within(a, b, loose = false) {
  if (a.commutes && !b.commutes) return false;
  const same = (x, y, s) => (blank(x) || (blank(y) ? loose : norm(x) === norm(y)) ? [s] : []);
  for (const { map } of placements(a.diagram, b.diagram, same, 0)) if (exactly(a, b, map)) return true;
  return false;
}
/** Is b exact wherever a says so? */
const exactly = (a, b, map) => (a.exact ?? []).every((p) => exactAt(b, p.map((i) => map.get(i))));
export const follows = (a, b) => a.category === b.category && within(a, b);
const cut = (s, whole) => (s.diagram.length === whole.diagram.length ? {} : { trimmed: true });
export const same = (a, b) => a.category === b.category && a.commutes === b.commutes && a.diagram.length === b.diagram.length && a.diagram[1] === b.diagram[1] && within(a, b) && within(b, a);

/** strict: a rule about an adjunction holds in exactly the categories it names. */
const fits = (ruleCategory, ours, cats, strict = false) => ruleCategory === ours || (!strict && applies({ domain: ruleCategory }, cats(ours)));
/** Rules about F ⊣ G as such only help to prove other rules about it. Elsewhere they are used for a given adjunction. */
/** Definitions and rules with blocks are never applied to a step: see flat() in blocks.js. */
export const usable = (r, theorem) => r.definition !== true && !r.blocks?.length && horn(r) && (r.adjunction !== true || theorem.adjunction === true);

function* matchStep(pattern, step, vars, sub, cats, strict) {
  if ((pattern.commutes && !step.commutes) || !fits(pattern.category, step.category, cats, strict)) return;
  const label = (x, y, s) => {
    if (blank(x)) return [s];
    if (blank(y)) return single(x) && vars.has(single(x)) ? [s] : [];
    return unify(x, y, vars, s);
  };
  for (const hit of placements(pattern.diagram, step.diagram, label, sub)) if (exactly(pattern, step, hit.map)) yield hit;
}

/** A name nobody is using: f, f', f'', ... */
export function freshName(v, taken) { while (taken.has(v)) v = /_/.test(v) ? v.replace('_', "'_") : `${v}'`; return v; }

/**
 * Ways to apply a rule to steps[at]: [{sub, cells, whole, choose}]. Hypotheses after the first
 * are looked for among the steps so far. `choose` lists the variables left for a person to name.
 */
export function matches(rule, steps, at, cats, max = 12) {
  if (rule.steps.length < 2) return [];
  const vars = variables(rule.steps), step = steps[at], found = new Map(), taken = lettersIn(steps), strict = !!rule.adjunction;
  const start = new Map([...(rule.fixed ?? [])].map((v) => [v, v])), hyps = rule.steps.slice(1, -1), near = rule.fixed ? steps : steps.slice(0, at + 1); // what a hypothesis of the theorem gives is put at the end of the proof
  // A rule takes the first step that shows each hypothesis. A hypothesis of the theorem (rule.fixed) holds for every arrow of its kind, so there each one counts.
  function* ways(k, sub) {
    if (k === hyps.length) { yield sub; return; }
    const seen = new Set();
    for (const s of near) for (const hit of matchStep(hyps[k], s, vars, sub, cats, strict)) {
      const key = JSON.stringify([...hit.state]);
      if (seen.has(key)) continue;
      seen.add(key);
      yield* ways(k + 1, hit.state);
      if (!rule.fixed) return;
    }
    if (!seen.size) yield* ways(k + 1, sub);
  }
  search: for (const { map, state } of matchStep(rule.steps[0], step, vars, start, cats, strict)) for (const sub of ways(0, state)) {
    const key = JSON.stringify([...sub].map(([k, v]) => [k, norm(v)]).sort());
    if (found.has(key)) continue;
    const full = new Map(sub), used = new Set(taken), choose = [];
    for (const v of vars) if (!full.has(v)) { const name = freshName(v, used); used.add(name); full.set(v, name); choose.push(v); }
    found.set(key, { sub: full, cells: new Set(map.values()), whole: map.size === step.diagram.length - 2, choose });
    if (found.size >= max) break search;
  }
  return [...found.values()].sort((a, b) => b.whole - a.whole);
}

/** Diagrams of the theorem that belong to a hypothesis which is itself a rule, after its first: they speak of every arrow, not of one that is given. */
const bound = (theorem, k) => (theorem.blocks ?? []).some((b) => k > b.from && k <= b.to);
/**
 * A hypothesis of the theorem that is a rule or definition, as a rule a proof may apply: its diagrams in the theorem's letters.
 * What its first diagram names is fixed (this i, this X); its other letters may stand for anything.
 */
export function blockRule(theorem, k, rules) {
  const b = theorem.blocks?.[k], inc = b && rules(b.rule);
  if (!inc || inc.blocks?.length || inc.adjunction) return null;
  const steps = theorem.steps.slice(b.from, b.to + 1);
  return { slug: b.rule, block: k, title: renameTitle(inc.title, b.with), steps, fixed: variables([steps[0]]) };
}
/** May a proof take diagram k of the theorem as given? */
export const givable = (theorem, k) => k < theorem.steps.length - 1 && !bound(theorem, k);

/** The rule's k-th diagram in our variables. */
export function instance(rule, k, sub, ours) {
  const s = rule.steps[k];
  return { diagram: substituteAll(s.diagram, sub), commutes: s.commutes, ...(s.exact && { exact: s.exact }), category: s.category === rule.steps[0].category ? ours : s.category };
}
/** The rest of the rule's chain, ready to insert after steps[at]. */
export const consequences = (slug, rule, sub, at, ours) => rule.steps.slice(1).map((_, k) => ({ ...instance(rule, k + 1, sub, ours), by: { rule: slug, ...(rule.block !== undefined && { block: rule.block }), from: at, at: k + 1, with: Object.fromEntries([...sub].sort(([a], [b]) => (a < b ? -1 : 1))) } }));

/* ---- checking ---- */
/**
 * One verdict per step: {is, uses: [steps it depends on], step?, rule?, why?}, where `is` is
 * given | rule | functor | glue | part | chase | premise | need | hand. "chase" was drawn by hand and
 * checked by following arrows (see derive.js). "need" is a hypothesis nobody has shown
 * yet (hyp marks the diagram itself); "premise" is one the author chose to assume on top of the theorem's own;
 * "hand" is left to the reader as an exercise.
 */
export function check(steps, theorem, rules, cats, functors = () => null, only = null) {
  const carried = (i) => { const by = steps[i].by, f = by?.functor && by.from < i && functors(by.functor), made = f?.forgetful && functorImage(steps[by.from], f, cats); return made ? [made] : []; };
  // Elements of modules: what the steps so far say about them, kept up as the steps go by.
  const logs = new Map(), logOf = (c) => { if (!logs.has(c)) logs.set(c, []); return logs.get(c); };
  const lectured = (i, v) => {
    const s = steps[i], log = logOf(s.category);
    if (!mentions(s)) return v;
    const sound = !v || v.is !== 'hand', near = steps.slice(0, sound ? i + 1 : i), names = new Set(near.concat(s, theorem.steps).flatMap((t) => t.diagram.slice(2).filter((c) => !blank(c[2])).flatMap((c) => { const f = factors(lex(c[2])); return f.length === 1 && f[0].length === 1 ? [f[0][0].t] : []; })));
    const got = weighStep(new Elements(knowledge(near, s.category, true), log), s, names);
    if (got.why) return v && { ...v, is: 'hand', why: got.why };
    log.push(...got.log);
    if (!v) return v;
    const uses = steps.slice(0, i).flatMap((t, k) => (t.category === s.category && mentions(t) ? [k] : []));
    return { ...v, uses: [...new Set([...v.uses, ...(got.says.some((x) => !x.take) ? uses : [])])].sort((a, b) => a - b), ...(got.says.length && { says: got.says }) };
  };
  return weigh(steps.map((s, i) => {
    const told = only && !only.includes(i) ? null : judge(s, i), v = told?.rule && s.by?.block !== undefined ? { ...told, named: blockRule(theorem, s.by.block, rules)?.title } : told;
    return modular(cats(s.category)) ? lectured(i, v) : v;
  }), steps, theorem, cats, carried);

  function judge(s, i) {
    const by = s.by ?? {}, earlier = steps.slice(0, i), from = by.from < i ? steps[by.from] : null;
    if (by.given !== undefined && givable(theorem, by.given) && follows(s, theorem.steps[by.given])) return { is: 'given', uses: [], ...cut(s, theorem.steps[by.given]) };
    if (by.functor && from) {
      const made = functorImage(from, functors(by.functor), cats);
      if (made && s.commutes === made.commutes && follows(s, made)) return { ...cut(s, made), is: 'functor', functor: by.functor, step: by.from, uses: [by.from] };
    }
    if (by.glue?.every((k) => k < i)) {
      const made = glue(...by.glue.map((k) => steps[k]), by.side);
      if (made && follows(s, made)) return { ...cut(s, made), is: 'glue', steps: by.glue, uses: [...by.glue] };
    }
    const inside = earlier.findIndex((e) => e.category === s.category && within(s, e));
    const local = by.block === undefined ? null : blockRule(theorem, by.block, rules);
    const named = by.block === undefined ? by.rule && rules(by.rule) : local?.slug === by.rule ? local : null, r = named && (local || usable(named, theorem)) ? named : null;
    if (r && from && by.at < r.steps.length) {
      const sub = new Map(Object.entries(by.with ?? {})), last = r.steps.length - 1;
      const holds = (k, e) => fits(r.steps[k].category, e.category, cats, !!r.adjunction) && within(instance(r, k, sub, e.category), e, true);
      const kept = !r.fixed || [...r.fixed].every((v) => !sub.has(v) || norm(sub.get(v)) === norm(v)); // this i, not another
      if (kept && holds(0, from) && (by.at < last ? same : follows)(s, instance(r, by.at, sub, from.category))) {
        if (by.at < last) {
          const open = { hyp: true, rule: by.rule, uses: [by.from] };
          if (inside >= 0) return { ...open, is: 'part', step: inside, uses: [inside, by.from] };
          if (by.as !== 'premise') return { ...open, is: 'need' };
          const goal = theorem.steps.at(-1);
          return goal.category === s.category && within(goal, s) ? { ...open, is: 'need', why: 'This contains what is to be proved, so it cannot be assumed.' } : { ...open, is: 'premise' };
        }
        // Names that first appear in the conclusion say "there is a ..." and must be new.
        const old = lettersIn(r.steps.slice(0, last)), news = [...variables([r.steps[last]])].filter((v) => !old.has(v));
        const taken = lettersIn(earlier), clash = news.map((v) => sub.get(v) ?? v).find((v) => taken.has(tidy(v)));
        if (clash) return { is: 'hand', uses: [by.from], why: `The name $${clash}$ was already in use, but this rule introduces a new one.` };
        const shown = r.steps.slice(1, last).map((_, k) => earlier.findIndex((e) => holds(k + 1, e))), missing = shown.indexOf(-1);
        const uses = [...new Set([by.from, ...shown.filter((k) => k >= 0)])];
        return missing < 0 ? { ...cut(s, instance(r, last, sub, from.category)), is: 'rule', rule: by.rule, step: by.from, uses } : { is: 'need', rule: by.rule, uses, why: `Diagram ${missing + 2} of the rule has to be shown first.` };
      }
    }
    if (inside >= 0) return { is: 'part', step: inside, uses: [inside] };
    if (by.as === 'premise' && !by.rule) { // one the author added, not one a rule asked for
      const goal = theorem.steps.at(-1);
      if (theorem.steps.slice(0, -1).some((t, k) => givable(theorem, k) && follows(s, t))) return { is: 'given', uses: [], trimmed: true };
      return follows(goal, s) ? { is: 'need', uses: [], why: 'This contains what is to be proved, so it cannot be assumed.' } : { is: 'premise', uses: [] };
    }
    if (!by.rule && !by.functor && !by.glue) {
      const told = [], log = logs.get(s.category), pointed = applies({ domain: 'additive' }, cats(s.category));
      const chased = derive(s, earlier, pointed) ?? (log?.length ? derive(s, earlier, pointed, new Elements(knowledge(earlier, s.category, pointed), log), told) : null);
      if (chased) return { is: 'chase', uses: [...new Set([...chased.uses, ...(told.length ? earlier.flatMap((e, k) => (mentions(e) ? [k] : [])) : [])])].sort((a, b) => a - b), ...(told.length && { told: told.map(({ kind, letter }) => ({ kind, letter })) }) };
    }
    const claimed = by.rule ? 'The rule named here does' : by.functor ? 'The functor named here does' : by.glue ? 'Gluing the steps named here does' : '';
    return { is: 'hand', uses: from ? [by.from] : [], ...(from && { step: by.from }), ...(claimed && { why: `${claimed} not give this diagram (any more).` }) };
  }
}

/** The image of a step under a functor, or null when the functor does not start from its category. */
export function functorImage(step, f, cats) {
  const c = cats(step.category);
  if (!f || !applies(f, c)) return null;
  return { diagram: image(step.diagram, f, c, cats(f.domain)), commutes: step.commutes, category: target(f, c) };
}

/** Points every reference to an earlier step somewhere new; moved(k) is null when that step is gone. */
export function redirect(s, moved) {
  const by = s.by ?? {}, refs = by.glue ?? (by.from === undefined ? [] : [by.from]);
  if (!refs.length) return s;
  const to = refs.map(moved);
  if (to.includes(null)) return { ...s, by: by.note ? { note: by.note } : {} };
  return { ...s, by: { ...by, ...(by.glue ? { glue: to } : { from: to[0] }) } };
}
/** The same steps in another order: order[k] is the old number of the new step k. */
function reorder(steps, order) {
  const place = []; order.forEach((old, k) => { place[old] = k; });
  return order.map((old, k) => {
    const s = redirect(steps[old], (r) => place[r]), refs = s.by?.glue ?? (s.by?.from === undefined ? [] : [s.by.from]);
    return refs.some((r) => r >= k) ? { ...s, by: s.by.note ? { note: s.by.note } : {} } : s; // it was not needed, or the order would be refused
  });
}
/** Steps i and i+1 the other way round, with every reference following along. */
export const swapped = (steps, i) => reorder(steps, steps.map((_, k) => (k === i ? i + 1 : k === i + 1 ? i : k)));

/**
 * Goals may be proved in any order. When a later step shows an open hypothesis without depending on it,
 * that step and whatever it rests on move in front, so that every step still follows from earlier ones.
 * Returns {steps, order, proved: [new step numbers]}.
 */
export function settle(steps, ...rest) {
  let order = steps.map((_, k) => k);
  const proved = new Set();
  for (let again = true; again;) {
    again = false;
    const v = check(steps, ...rest);
    search: for (let g = 0; g < steps.length; g++) {
      if (!v[g].hyp || !['need', 'premise'].includes(v[g].is)) continue;
      // Judge the later steps as if this hypothesis were not there: put it last and see what still stands.
      const apart = [...steps.keys()].filter((k) => k !== g).concat(g), u = check(reorder(steps, apart), ...rest), alone = (k) => u[apart.indexOf(k)];
      const claim = (k) => steps[k].by?.rule || steps[k].by?.functor || steps[k].by?.glue, refs = (k) => steps[k].by?.glue ?? (steps[k].by?.from === undefined ? [] : [steps[k].by.from]);
      const leans = (k) => refs(k).includes(g) || (alone(k).is !== v[k].is && (claim(k) || v[k].is !== 'part'));
      for (let j = g + 1; j < steps.length; j++) {
        if (steps[j].category !== steps[g].category || v[j].is === 'premise' || v[j].hyp && v[j].is === 'need' || !within(steps[g], steps[j])) continue;
        const rests = new Set([j]);
        for (const k of rests) alone(k).uses.forEach((x) => rests.add(apart[x]));
        if (rests.has(g) || [...rests].some(leans)) continue; // circular
        const first = [...rests].filter((k) => k > g).sort((a, b) => a - b), next = [...Array(g).keys(), ...first, g, ...steps.map((_, k) => k).filter((k) => k > g && !rests.has(k))];
        const out = reorder(steps, next), w = check(out, ...rest), at = next.indexOf(g);
        if (w[at].is !== 'part' || !next.every((old, k) => k === at || w[k].is === v[old].is || (rests.has(old) && w[k].is === alone(old).is) || (v[old].is === 'need' && w[k].is !== 'hand'))) continue;
        proved.add(order[g]); order = next.map((k) => order[k]); steps = out; again = true;
        break search;
      }
    }
  }
  return { steps, order, proved: [...proved].map((old) => order.indexOf(old)) };
}
/** May they be swapped? Only when neither depends on the other and every step still holds as it did. */
export function canSwap(steps, i, theorem, rules, cats, functors) {
  if (i < 0 || i + 1 >= steps.length) return false;
  const two = [i, i + 1], before = check(steps, theorem, rules, cats, functors, two);
  if (before[i + 1].uses.includes(i)) return false;
  // Later steps have the same steps before them either way, so only these two can change.
  const after = check(swapped(steps, i), theorem, rules, cats, functors, two);
  return before[i].is === after[i + 1].is && before[i + 1].is === after[i].is;
}
/** Totals for lists: is it finished, and how big is it? */
/**
 * A rule about any abelian category, read in one of them: chase.in names a category, and the proof is about that one only.
 * Modules have elements, so there a proof can use them.
 */
export function placed(theorem, category, cats) {
  if (!category || theorem.placed === category) return theorem;
  const c = cats(category), into = (x) => (x !== category && c && applies({ domain: x }, c) ? category : x);
  return { ...theorem, placed: category, steps: theorem.steps.map((s) => ({ ...s, category: into(s.category) })) };
}
export function summary(chase, whole, rules, cats, functors) {
  const theorem = placed(whole, chase.in, cats);
  const v = check(chase.steps, theorem, rules, cats, functors), count = (k) => v.filter((x) => x.is === k).length;
  const reached = same(chase.steps.at(-1), theorem.steps.at(-1)) && includes(theorem.steps.at(-1), chase.steps.at(-1)) && v.at(-1).is !== 'given';
  return { finished: reached && !count('need'), reached, needs: count('need'), hand: count('hand'), premises: count('premise'), length: chase.steps.length,
    rules: [...new Set(v.filter((x) => x.is === 'rule').map((x) => x.rule))], largest: Math.max(...chase.steps.map((s) => s.diagram.length - 2)) };
}

export const CHASE_PATH = /^chase_db\/[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;
const RULE = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:@[a-z0-9]+(?:-[a-z0-9]+)*)?$/; // a rule, or a rule for one adjunction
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
      ok(RULE.test(b.rule) && b.from < i && small(b.at) && b.at > 0 && w.length <= 100 && w.every(([k, v]) => k.length <= 60 && typeof v === 'string' && v.length <= 400), `Step ${i + 1} has a malformed reason.`);
      ok(b.block === undefined || (small(b.block) && b.block < 15), `Step ${i + 1} has a malformed reason.`);
      by = { rule: b.rule, ...(b.block !== undefined && { block: b.block }), from: b.from, at: b.at, with: Object.fromEntries(w), ...(['premise', 'goal'].includes(b.as) && { as: b.as }) };
    }
    else if (b.functor !== undefined) { ok(SLUG.test(b.functor) && small(b.from) && b.from < i, `Step ${i + 1} has a malformed reason.`); by = { functor: b.functor, from: b.from }; }
    else if (b.glue !== undefined) { ok(Array.isArray(b.glue) && b.glue.length === 2 && b.glue.every((k) => small(k) && k < i) && ['right', 'bottom'].includes(b.side), `Step ${i + 1} has a malformed reason.`); by = { glue: [...b.glue], side: b.side }; }
    else if (b.from !== undefined) { ok(small(b.from) && b.from < i, `Step ${i + 1} has a malformed reason.`); by = { from: b.from }; }
    else if (b.as === 'premise') by = { as: 'premise' };
    if (note) by.note = note;
    let exact;
    try { exact = validateExact(s.diagram, s.exact); } catch (e) { throw new Error(`Step ${i + 1}: ${e.message}`); }
    return { ...named(s), diagram: s.diagram, commutes: s.commutes, category: s.category, ...(exact && { exact }), by };
  });
  const citations = validateCitations(c.citations), tags = validateTags(c.tags);
  ok(c.in === undefined || SLUG.test(c.in), 'The category of the proof is malformed.');
  return { rule: c.rule, ...(c.in && { in: c.in }), title, ...(description && { description }), ...(tags && { tags }), ...(citations && { citations }), steps };
}
