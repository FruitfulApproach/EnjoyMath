// The logic, and writing it for the MM0 verifier: the .mm0 statement file and the .mmb proof file.
// An expression is {v: name} or {t: term, a: [expressions]}. A proof is {ax: axiom, with: {variable: expression}, of: [proofs]}
// or {hyp: i}, the i-th hypothesis of the theorem.
export const v = (name) => ({ v: name });
export const t = (term, ...a) => ({ t: term, a });
export const show = (e, top = true) => e.v ?? (top || !e.a.length ? [e.t, ...e.a.map((x) => show(x, false))].join(' ') : `(${show(e)})`);
export const same = (a, b) => show(a) === show(b);

const SORTS = [['wff', 4], ['set', 0]]; // 4: provable

// name, sorts of the arguments, sort of the result. 0 is wff, 1 is set.
export const TERMS = [
  ['an', [0, 0], 0],
  ['cat', [1], 0], ['obj', [1, 1], 0], ['hom', [1, 1, 1, 1], 0], ['eq', [1, 1], 0], ['fun', [1, 1, 1], 0],
  // cof F C D: a functor that reverses arrows, from the opposite of C to D.
  ['cof', [1, 1, 1], 0],
  ['comp', [1, 1, 1], 1], ['idm', [1, 1], 1], ['fob', [1, 1], 1], ['fmap', [1, 1], 1],
  // Properties said with “for every”: mono f C, epi f C, init a F C; fold F a b is the arrow out of an initial algebra a.
  ['mono', [1, 1], 0], ['epi', [1, 1], 0], ['init', [1, 1, 1], 0], ['fold', [1, 1, 1], 1],
  // conc C: the objects of C are sets with structure and its arrows are maps. incl f C: f is the inclusion of a subset.
  ['conc', [1], 0], ['incl', [1, 1], 0],
  // “There is”: im p q is p implies q; ex x p binds x, and p may mention it.
  ['im', [0, 0], 0], ['ex', [{ s: 1, bound: true }, { s: 0, deps: [0] }], 0], ['al', [{ s: 1, bound: true }, { s: 0, deps: [0] }], 0],
];
const argSort = (a) => (typeof a === 'number' ? a : a.s);

const [C, D, F, f, g, h, f2, g2, X, Y, Z, W] = ['C', 'D', 'F', 'f', 'g', 'h', 'f2', 'g2', 'X', 'Y', 'Z', 'W'].map(v);
const cat = (c) => t('cat', c), obj = (x, c) => t('obj', x, c), hom = (m, x, y, c) => t('hom', m, x, y, c), eq = (a, b) => t('eq', a, b);
const comp = (c, after, before) => t('comp', c, after, before), idm = (c, x) => t('idm', c, x);
const fob = (fn, x) => t('fob', fn, x), fmap = (fn, m) => t('fmap', fn, m), fun = (fn, c, d) => t('fun', fn, c, d), cof = (fn, c, d) => t('cof', fn, c, d);
const P = v('p'), Q = v('q');
const [x, y, a, b, A, B] = ['x', 'y', 'a', 'b', 'A', 'B'].map(v);
const fold = (fn, from, to) => t('fold', fn, from, to), algebras = [t('init', a, F, C), fun(F, C, C), hom(a, fob(F, A), A, C), hom(b, fob(F, B), B, C)];

/** Everything that is assumed about categories and functors: [name, variables, hypotheses, conclusion]. */
export const AXIOMS = [
  ['and_intro', ['p', 'q'], [P, Q], t('an', P, Q)],
  ['eq_refl', ['f'], [], eq(f, f)],
  ['eq_sym', ['f', 'g'], [eq(f, g)], eq(g, f)],
  ['eq_trans', ['f', 'g', 'h'], [eq(f, g), eq(g, h)], eq(f, h)],
  ['id_hom', ['C', 'X'], [cat(C), obj(X, C)], hom(idm(C, X), X, X, C)],
  ['comp_hom', ['C', 'f', 'g', 'X', 'Y', 'Z'], [cat(C), hom(f, X, Y, C), hom(g, Y, Z, C)], hom(comp(C, g, f), X, Z, C)],
  ['comp_cong', ['C', 'f', 'g', 'f2', 'g2'], [eq(g, g2), eq(f, f2)], eq(comp(C, g, f), comp(C, g2, f2))],
  ['comp_assoc', ['C', 'f', 'g', 'h', 'W', 'X', 'Y', 'Z'], [cat(C), hom(f, W, X, C), hom(g, X, Y, C), hom(h, Y, Z, C)], eq(comp(C, comp(C, h, g), f), comp(C, h, comp(C, g, f)))],
  ['id_left', ['C', 'f', 'X', 'Y'], [cat(C), hom(f, X, Y, C)], eq(comp(C, idm(C, Y), f), f)],
  ['id_right', ['C', 'f', 'X', 'Y'], [cat(C), hom(f, X, Y, C)], eq(comp(C, f, idm(C, X)), f)],
  ['fun_obj', ['F', 'C', 'D', 'X'], [fun(F, C, D), obj(X, C)], obj(fob(F, X), D)],
  ['fun_hom', ['F', 'C', 'D', 'f', 'X', 'Y'], [fun(F, C, D), hom(f, X, Y, C)], hom(fmap(F, f), fob(F, X), fob(F, Y), D)],
  ['fun_comp', ['F', 'C', 'D', 'f', 'g', 'X', 'Y', 'Z'], [fun(F, C, D), hom(f, X, Y, C), hom(g, Y, Z, C)], eq(fmap(F, comp(C, g, f)), comp(D, fmap(F, g), fmap(F, f)))],
  ['fun_id', ['F', 'C', 'D', 'X'], [fun(F, C, D), obj(X, C)], eq(fmap(F, idm(C, X)), idm(D, fob(F, X)))],
  ['cof_obj', ['F', 'C', 'D', 'X'], [cof(F, C, D), obj(X, C)], obj(fob(F, X), D)],
  ['cof_hom', ['F', 'C', 'D', 'f', 'X', 'Y'], [cof(F, C, D), hom(f, X, Y, C)], hom(fmap(F, f), fob(F, Y), fob(F, X), D)],
  ['cof_comp', ['F', 'C', 'D', 'f', 'g', 'X', 'Y', 'Z'], [cof(F, C, D), hom(f, X, Y, C), hom(g, Y, Z, C)], eq(fmap(F, comp(C, g, f)), comp(D, fmap(F, f), fmap(F, g)))],
  ['cof_id', ['F', 'C', 'D', 'X'], [cof(F, C, D), obj(X, C)], eq(fmap(F, idm(C, X)), idm(D, fob(F, X)))],
  ['fun_cong', ['F', 'f', 'g'], [eq(f, g)], eq(fmap(F, f), fmap(F, g))],
  // “For every” is said by the variables an axiom leaves unbound: it holds whatever is put for them.
  // f is monic: for every x and y into its source, f ∘ x = f ∘ y gives x = y. Epic: the same on the other side.
  ['mono_cancel', ['C', 'f', 'x', 'y', 'W', 'X', 'Y'], [cat(C), t('mono', f, C), hom(f, X, Y, C), hom(x, W, X, C), hom(y, W, X, C), eq(comp(C, f, x), comp(C, f, y))], eq(x, y)],
  ['epi_cancel', ['C', 'f', 'x', 'y', 'X', 'Y', 'Z'], [cat(C), t('epi', f, C), hom(f, X, Y, C), hom(x, Y, Z, C), hom(y, Y, Z, C), eq(comp(C, x, f), comp(C, y, f))], eq(x, y)],
  // a : F(A) → A is an initial algebra: for every algebra b there is a homomorphism fold F a b from a to b, and for every
  // homomorphism h from a to b, h is that one.
  ['fold_hom', ['C', 'F', 'a', 'b', 'A', 'B'], algebras, hom(fold(F, a, b), A, B, C)],
  ['fold_square', ['C', 'F', 'a', 'b', 'A', 'B'], algebras, eq(comp(C, fold(F, a, b), a), comp(C, b, fmap(F, fold(F, a, b))))],
  // In a concrete category an inclusion is the map x ↦ x of a subset. So it is injective, which makes it monic, and
  // between two given objects there is at most one.
  ['incl_cancel', ['C', 'f', 'x', 'y', 'W', 'X', 'Y'], [cat(C), t('conc', C), t('incl', f, C), hom(f, X, Y, C), hom(x, W, X, C), hom(y, W, X, C), eq(comp(C, f, x), comp(C, f, y))], eq(x, y)],
  ['incl_unique', ['C', 'f', 'g', 'X', 'Y'], [t('conc', C), t('incl', f, C), t('incl', g, C), hom(f, X, Y, C), hom(g, X, Y, C)], eq(f, g)],
  ['fold_unique', ['C', 'F', 'a', 'b', 'A', 'B', 'h'], [...algebras, hom(h, A, B, C), eq(comp(C, h, a), comp(C, b, fmap(F, h)))], eq(h, fold(F, a, b))],
  ['hom_cong', ['f', 'g', 'X', 'Y', 'C'], [eq(f, g), hom(g, X, Y, C)], hom(f, X, Y, C)],
];
// Reasoning under a supposition (“given u = w”, “given p(v) and p(v')”, “given there is such a d”): implication, with
// the two axioms of propositional logic, modus ponens, and each axiom above also written as one implication (name_c).
// From these any proof can be carried out under a supposition (deduce.js).
const E = v('e'), R = v('r'), im = (p, q) => t('im', p, q);
AXIOMS.push(
  ['and_l', ['p', 'q'], [t('an', P, Q)], P],
  ['and_r', ['p', 'q'], [t('an', P, Q)], Q],
  ['ax_mp', ['p', 'q'], [P, im(P, Q)], Q],
  ['ax_1', ['p', 'q'], [], im(P, im(Q, P))],
  ['ax_2', ['p', 'q', 'r'], [], im(im(P, im(Q, R)), im(im(P, Q), im(P, R)))],
  ['im_id', ['p'], [], im(P, P)],
  ['imp_curry', ['p', 'q', 'r'], [im(t('an', P, Q), R)], im(P, im(Q, R))],
);
for (const [name, vars, hyps, concl] of [...AXIOMS]) if (hyps.length) AXIOMS.push([`${name}_c`, vars, [], hyps.reduceRight((acc, h) => im(h, acc), concl)]);
// “There is” and “for every”. x is bound: the other variables cannot mention it unless they say so (p: wff x).
const bx = { n: 'x', s: 1, bound: true }, px = { n: 'p', s: 0, deps: ['x'] };
AXIOMS.push(
  // Here is one (a), so there is one: if every x equal to a has p, then some x has p.
  ['ex_intro', [bx, 'a', px], [im(eq(x, a), P)], t('ex', x, P)],
  ['ctx_ex_intro', [bx, 'e', 'a', px], [im(E, im(eq(x, a), P))], im(E, t('ex', x, P))],
  // What holds of an x nothing else is said of holds of every x.
  ['al_gen', [bx, px], [P], t('al', x, P)],
  ['ctx_al_gen', [bx, 'e', px], [im(E, P)], im(E, t('al', x, P))],
  // If some x has p, and q follows from p for any x, then q (which cannot mention x).
  ['ex_elim', [bx, px, 'q'], [t('ex', x, P), im(P, Q)], Q],
);
const isWff = (name) => ['p', 'q', 'r', 'e'].includes(name);
/** A variable: {n: name, s: 0 wff | 1 set, bound, deps: [names of bound variables it may mention]}. */
const spec = (x) => (typeof x === 'string' ? { n: x, s: isWff(x) ? 0 : 1, bound: false, deps: [] } : { bound: false, deps: [], ...x });
const names = (vars) => vars.map((x) => spec(x).n);
const axiomIndex = new Map(AXIOMS.map((x, i) => [x[0], i])), termIndex = new Map(TERMS.map((x, i) => [x[0], i]));

/** e with the variables replaced. */
export const subst = (e, by) => (e.v !== undefined ? (by[e.v] ?? (() => { throw new Error(`nothing given for ${e.v}`); })()) : t(e.t, ...e.a.map((x) => subst(x, by))));

/** A step by an axiom: checks that the proofs given are exactly what it asks for. */
export function by(axiom, withWhat, of = []) {
  if (!axiomIndex.has(axiom)) throw new Error(`no axiom ${axiom}`);
  const [, , hyps, concl] = AXIOMS[axiomIndex.get(axiom)];
  hyps.forEach((hp, i) => { const want = subst(hp, withWhat); if (!of[i] || !same(of[i].says, want)) throw new Error(`${axiom}: needs ${show(want)}`); });
  if (of.length !== hyps.length) throw new Error(`${axiom}: wrong number of premises`);
  return { ax: axiom, with: withWhat, of, says: subst(concl, withWhat) };
}

const math = (e) => `$ ${show(e)} $`;
const SORT = ['wff', 'set'];
/** Variables as MM0 writes them: {z: set} for a bound one, (e: wff z) for one that may mention it, (C X: set) for the rest. */
const binders = (vars) => {
  const vs = vars.map(spec), sig = (x) => `${x.bound ? '{' : '('}${SORT[x.s]}${x.deps.length ? ' ' + x.deps.join(' ') : ''}`;
  if (vs.every((x) => !x.bound && !x.deps.length)) return [...new Set(vs.map((x) => x.s))].map((s) => ` (${vs.filter((x) => x.s === s).map((x) => x.n).join(' ')}: ${SORT[s]})`).join('');
  const groups = [];
  for (const x of vs) { const last = groups.at(-1); if (last && sig(last[0]) === sig(x)) last.push(x); else groups.push([x]); }
  return groups.map((g) => { const x = g[0], [o, c] = x.bound ? ['{', '}'] : ['(', ')']; return ` ${o}${g.map((y) => y.n).join(' ')}: ${SORT[x.s]}${x.deps.length ? ' ' + x.deps.join(' ') : ''}${c}`; }).join('');
};
const statement = (kind, name, vars, hyps, concl) => `${kind} ${name}${binders(vars)}:\n  ${[...hyps, concl].map(math).join(' >\n  ')};`;
const termDecl = ([name, args, ret]) => (args.every((a) => typeof a === 'number')
  ? `term ${name}: ${[...args, ret].map((s) => SORT[s]).join(' > ')};`
  : `term ${name}${binders(args.map((a, i) => ({ n: `v${i}`, s: a.s, bound: !!a.bound, deps: (a.deps ?? []).map((j) => `v${j}`) })))}: ${SORT[ret]};`);
/** The theorem's variables: its bound ones (one for each “there is”) first. */
const thmVars = (thm) => [...(thm.bound ?? []).map((n) => ({ n, s: 1, bound: true })), ...thm.vars.map((n) => ({ n, s: 1 }))]; // all sets, also one named p or e

export function foundations() {
  const sorts = 'delimiter $ ( ) $;\nprovable sort wff;\nsort set;\n';
  const terms = TERMS.map(termDecl).join('\n');
  const axioms = AXIOMS.map(([name, vars, hyps, concl]) => statement('axiom', name, vars, hyps, concl)).join('\n');
  return `${sorts}\n${terms}\n\n${axioms}\n`;
}

/** theorem = {name, vars: [names, all sets], hyps: [expressions], concl, proof}. */
export const specification = (thm) => `${foundations()}\n${statement('theorem', thm.name, thmVars(thm), thm.hyps, thm.concl)}\n`;

/** The same theorem with its proof, written as MM1 (the authoring language of MM0). */
export function mm1(thm) {
  const term = (p) => (p.hyp !== undefined ? `h${p.hyp + 1}` : p.of.length ? `(${p.ax} ${p.of.map(term).join(' ')})` : p.ax);
  return `pub theorem ${thm.name}${binders(thmVars(thm))}\n${thm.hyps.map((x, i) => `  (h${i + 1}: ${math(x)})`).join('\n')}:\n  ${math(thm.concl)} =\n'${term(thm.proof)};\n`;
}

// ---- the binary proof file (mm0-c/mmb.md) ----
const UNIFY = { term: 0x30, ref: 0x32, hyp: 0x36 }, PROOF = { term: 0x10, termSave: 0x11, ref: 0x12, hyp: 0x16, thm: 0x14 }, STMT = { axiom: 0x02, sort: 0x04, term: 0x05, thm: 0x06 };
class Bytes {
  constructor() { this.b = []; }
  get length() { return this.b.length; }
  u8(x) { this.b.push(x & 255); }
  le(x, n) { for (let i = 0; i < n; i++) { this.u8(x % 256); x = Math.floor(x / 256); } }
  cmd(op, data = 0) { if (!data) this.u8(op); else if (data < 256) { this.u8(op | 0x40); this.u8(data); } else if (data < 65536) { this.u8(op | 0x80); this.le(data, 2); } else { this.u8(op | 0xc0); this.le(data, 4); } }
  align() { while (this.b.length % 8) this.u8(0); }
  set(at, x, n) { for (let i = 0; i < n; i++) { this.b[at + i] = x % 256; x = Math.floor(x / 256); } }
  /** A variable's type: the bound variables it depends on (bit i for the i-th), its sort, and whether it is bound. */
  type(sort, deps = 0, bound = false) { this.le(deps, 7); this.u8(sort | (bound ? 0x80 : 0)); }
}

export function mmb(thm) {
  const rules = [...AXIOMS.map(([name, vars, hyps, concl]) => ({ name, vars: vars.map(spec), hyps, concl, stmt: STMT.axiom })),
    { name: thm.name, vars: thmVars(thm).map(spec), hyps: thm.hyps, concl: thm.concl, proof: thm.proof, stmt: STMT.thm }];
  /** [sort, deps bits, bound] for each variable, with bound variables numbered in order. */
  const types = (vars) => { const bv = vars.filter((x) => x.bound).map((x) => x.n); return vars.map((x) => [x.s, x.bound ? 1 << bv.indexOf(x.n) : x.deps.reduce((m, d) => m | (1 << bv.indexOf(d)), 0), x.bound]); };
  const out = new Bytes();
  out.le(0x42304d4d, 4); out.u8(1); out.u8(SORTS.length); out.le(0, 2); out.le(TERMS.length, 4); out.le(rules.length, 4);
  const at = out.length; out.le(0, 24); // p_terms, p_thms, p_proof, reserved, p_index
  for (const [, mods] of SORTS) out.u8(mods);
  out.align();
  const termTable = out.length; out.set(at, termTable, 4); out.le(0, TERMS.length * 8);
  const thmTable = out.length; out.set(at + 4, thmTable, 4); out.le(0, rules.length * 8);
  TERMS.forEach(([, args, ret], i) => {
    out.align();
    out.set(termTable + i * 8, args.length, 2); out.set(termTable + i * 8 + 2, ret, 1); out.set(termTable + i * 8 + 4, out.length, 4);
    const bv = args.filter((a) => a.bound).length;
    args.forEach((a, k) => { if (typeof a === 'number') out.type(a); else if (a.bound) out.type(a.s, 1 << args.slice(0, k).filter((y) => y.bound).length, true); else out.type(a.s, (a.deps ?? []).reduce((m, j) => m | (1 << args.slice(0, j).filter((y) => y.bound).length), 0)); });
    out.type(ret); void bv;
  });
  const index = (rule) => new Map(rule.vars.map((x, i) => [x.n, i]));
  const variable = (slot, name) => { if (!slot.has(name)) throw new Error(`${name} is not a variable of the theorem`); return slot.get(name); };
  rules.forEach((rule, i) => {
    const slot = index(rule);
    out.align();
    out.set(thmTable + i * 8, rule.vars.length, 2); out.set(thmTable + i * 8 + 4, out.length, 4);
    for (const [s, deps, bound] of types(rule.vars)) out.type(s, deps, bound);
    const unify = (e) => { if (e.v !== undefined) out.cmd(UNIFY.ref, variable(slot, e.v)); else { out.cmd(UNIFY.term, termIndex.get(e.t)); e.a.forEach(unify); } };
    unify(rule.concl);
    for (const hp of [...rule.hyps].reverse()) { out.cmd(UNIFY.hyp); unify(hp); }
    out.u8(0);
  });
  out.align(); out.set(at + 8, out.length, 4);
  const whole = (op) => { out.u8(op | 0xc0); out.le(5, 4); };
  SORTS.forEach(() => whole(STMT.sort));
  TERMS.forEach(() => whole(STMT.term));
  for (const rule of rules) {
    const slot = index(rule), body = new Bytes();
    // The verifier compares expressions by identity, so each one is built once, saved, and referred to after that.
    const saved = new Map(), hypAt = [];
    let heap = rule.vars.length;
    const build = (e) => {
      if (e.v !== undefined) return body.cmd(PROOF.ref, variable(slot, e.v));
      const key = show(e);
      if (saved.has(key)) return body.cmd(PROOF.ref, saved.get(key));
      e.a.forEach(build);
      body.cmd(PROOF.termSave, termIndex.get(e.t));
      saved.set(key, heap++);
    };
    rule.hyps.forEach((hp) => { build(hp); body.cmd(PROOF.hyp); hypAt.push(heap++); });
    if (rule.proof) {
      // The verifier's stack: the proofs of the premises, then what is put for each variable, then the statement, then the axiom.
      const prove = (p) => {
        if (p.hyp !== undefined) return body.cmd(PROOF.ref, hypAt[p.hyp]);
        const [, vars] = AXIOMS[axiomIndex.get(p.ax)];
        p.of.forEach(prove);
        names(vars).forEach((n) => build(p.with[n]));
        build(p.says);
        body.cmd(PROOF.thm, axiomIndex.get(p.ax));
      };
      prove(rule.proof);
    } else build(rule.concl);
    body.u8(0);
    out.u8(rule.stmt | 0xc0); out.le(5 + body.length, 4);
    for (const x of body.b) out.u8(x);
  }
  out.u8(0); out.le(0, 8);
  return Uint8Array.from(out.b);
}
