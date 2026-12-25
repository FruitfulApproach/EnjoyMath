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
  ['comp', [1, 1, 1], 1], ['idm', [1, 1], 1], ['fob', [1, 1], 1], ['fmap', [1, 1], 1],
  // Properties said with “for every”: mono f C, epi f C, init a F C; fold F a b is the arrow out of an initial algebra a.
  ['mono', [1, 1], 0], ['epi', [1, 1], 0], ['init', [1, 1, 1], 0], ['fold', [1, 1, 1], 1],
  // conc C: the objects of C are sets with structure and its arrows are maps. incl f C: f is the inclusion of a subset.
  ['conc', [1], 0], ['incl', [1, 1], 0],
];

const [C, D, F, f, g, h, f2, g2, X, Y, Z, W] = ['C', 'D', 'F', 'f', 'g', 'h', 'f2', 'g2', 'X', 'Y', 'Z', 'W'].map(v);
const cat = (c) => t('cat', c), obj = (x, c) => t('obj', x, c), hom = (m, x, y, c) => t('hom', m, x, y, c), eq = (a, b) => t('eq', a, b);
const comp = (c, after, before) => t('comp', c, after, before), idm = (c, x) => t('idm', c, x);
const fob = (fn, x) => t('fob', fn, x), fmap = (fn, m) => t('fmap', fn, m), fun = (fn, c, d) => t('fun', fn, c, d);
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
];
const isWff = (name) => name === 'p' || name === 'q';
const axiomIndex = new Map(AXIOMS.map((x, i) => [x[0], i])), termIndex = new Map(TERMS.map((x, i) => [x[0], i]));

/** e with the variables replaced. */
export const subst = (e, by) => (e.v !== undefined ? (by[e.v] ?? (() => { throw new Error(`nothing given for ${e.v}`); })()) : t(e.t, ...e.a.map((x) => subst(x, by))));

/** A step by an axiom: checks that the proofs given are exactly what it asks for. */
export function by(axiom, withWhat, of = []) {
  const [, , hyps, concl] = AXIOMS[axiomIndex.get(axiom)];
  hyps.forEach((hp, i) => { const want = subst(hp, withWhat); if (!of[i] || !same(of[i].says, want)) throw new Error(`${axiom}: needs ${show(want)}`); });
  if (of.length !== hyps.length) throw new Error(`${axiom}: wrong number of premises`);
  return { ax: axiom, with: withWhat, of, says: subst(concl, withWhat) };
}

const math = (e) => `$ ${show(e)} $`;
const binders = (vars) => [...new Set(vars.map(([, s]) => s))].map((s) => ` (${vars.filter((x) => x[1] === s).map(([n]) => n).join(' ')}: ${s})`).join('');
const statement = (kind, name, vars, hyps, concl) => `${kind} ${name}${binders(vars)}:\n  ${[...hyps, concl].map(math).join(' >\n  ')};`;

export function foundations() {
  const sorts = 'delimiter $ ( ) $;\nprovable sort wff;\nsort set;\n';
  const sortName = (s) => SORTS[s][0];
  const terms = TERMS.map(([name, args, ret]) => `term ${name}: ${[...args, ret].map(sortName).join(' > ')};`).join('\n');
  const axioms = AXIOMS.map(([name, vars, hyps, concl]) => statement('axiom', name, vars.map((n) => [n, isWff(n) ? 'wff' : 'set']), hyps, concl)).join('\n');
  return `${sorts}\n${terms}\n\n${axioms}\n`;
}

/** theorem = {name, vars: [names, all sets], hyps: [expressions], concl, proof}. */
export const specification = (thm) => `${foundations()}\n${statement('theorem', thm.name, thm.vars.map((n) => [n, 'set']), thm.hyps, thm.concl)}\n`;

/** The same theorem with its proof, written as MM1 (the authoring language of MM0). */
export function mm1(thm) {
  const term = (p) => (p.hyp !== undefined ? `h${p.hyp + 1}` : p.of.length ? `(${p.ax} ${p.of.map(term).join(' ')})` : p.ax);
  return `pub theorem ${thm.name}${binders(thm.vars.map((n) => [n, 'set']))}\n${thm.hyps.map((x, i) => `  (h${i + 1}: ${math(x)})`).join('\n')}:\n  ${math(thm.concl)} =\n'${term(thm.proof)};\n`;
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
  type(sort) { this.le(0, 7); this.u8(sort); } // a regular variable that depends on nothing
}

export function mmb(thm) {
  const rules = [...AXIOMS.map(([name, vars, hyps, concl]) => ({ name, vars: vars.map((n) => [n, isWff(n) ? 0 : 1]), hyps, concl, stmt: STMT.axiom })),
    { name: thm.name, vars: thm.vars.map((n) => [n, 1]), hyps: thm.hyps, concl: thm.concl, proof: thm.proof, stmt: STMT.thm }];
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
    for (const s of [...args, ret]) out.type(s);
  });
  const index = (rule) => new Map(rule.vars.map(([n], i) => [n, i]));
  const variable = (slot, name) => { if (!slot.has(name)) throw new Error(`${name} is not a variable of the theorem`); return slot.get(name); };
  rules.forEach((rule, i) => {
    const slot = index(rule);
    out.align();
    out.set(thmTable + i * 8, rule.vars.length, 2); out.set(thmTable + i * 8 + 4, out.length, 4);
    for (const [, s] of rule.vars) out.type(s);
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
        vars.forEach((n) => build(p.with[n]));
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
