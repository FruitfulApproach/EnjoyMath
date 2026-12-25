// Carrying a proof out under a supposition e: from a proof of q that uses e (the leaf CTX(e)), a proof of e → q.
// The deduction theorem, done step by step with ax_1, ax_2, modus ponens and each axiom written as one implication.
import { by, t, show } from './mm0.js';

/** A leaf that stands for the supposition itself. */
export const CTX = (e) => ({ hyp: 'ctx', says: e });
const im = (a, b) => t('im', a, b);
const mp = (p, pq) => by('ax_mp', { p: p.says, q: pq.says.a[1] }, [p, pq]);

/** Whether a proof uses the supposition. */
const uses = (p, seen = new Map()) => {
  if (p.hyp === 'ctx') return true;
  if (p.hyp !== undefined) return false;
  if (!seen.has(p)) seen.set(p, p.of.some((q) => uses(q, seen)));
  return seen.get(p);
};

/** A proof of e → (what p says). */
export function lift(p, e) {
  const done = new Map(), seen = new Map();
  const go = (p) => {
    if (done.has(p)) return done.get(p);
    let out;
    if (p.hyp === 'ctx') out = by('im_id', { p: e });
    else if (!uses(p, seen)) out = mp(p, by('ax_1', { p: p.says, q: e }));
    else if (p.ax === 'ex_intro') out = by('ctx_ex_intro', { x: p.with.x, e, a: p.with.a, p: p.with.p }, [go(p.of[0])]);
    else if (p.ax === 'al_gen') out = by('ctx_al_gen', { x: p.with.x, e, p: p.with.p }, [go(p.of[0])]);
    else if (p.ax.startsWith('ctx_') || p.ax === 'ex_elim') throw new Error('Suppositions inside suppositions are not part of the logic yet.');
    else {
      const whole = by(`${p.ax}_c`, p.with);
      let acc = mp(whole, by('ax_1', { p: whole.says, q: e }));
      for (const q of p.of) {
        const [Hi, rest] = acc.says.a[1].a;
        acc = mp(go(q), mp(acc, by('ax_2', { p: e, q: Hi, r: rest })));
      }
      out = acc;
    }
    done.set(p, out);
    return out;
  };
  return go(p);
}

/** p1 ∧ (p2 ∧ …) */
export const conj = (list) => list.reduceRight((acc, x) => (acc ? t('an', x, acc) : x), null);
/** Proofs of each of list from a proof of conj(list): a map from what each says to its proof. */
export function parts(list, whole, out = new Map()) {
  let at = whole;
  list.forEach((x, i) => {
    if (i === list.length - 1) { out.set(show(x), at); return; }
    const [l, r] = at.says.a;
    out.set(show(x), by('and_l', { p: l, q: r }, [at]));
    at = by('and_r', { p: l, q: r }, [at]);
  });
  return out;
}
/** The proof with its assumed leaves replaced: swap(leaf) gives the new leaf, or nothing to keep it. */
export function swap(p, f, done = new Map()) {
  if (p.hyp !== undefined) return p.hyp === 'ctx' ? p : f(p) ?? p;
  if (done.has(p)) return done.get(p);
  const out = { ...p, of: p.of.map((q) => swap(q, f, done)) };
  done.set(p, out);
  return out;
}
/** e with the variable a renamed b, and the same for a proof. */
export const rename = (e, a, b) => (e.v !== undefined ? (e.v === a ? { v: b } : e) : t(e.t, ...e.a.map((x) => rename(x, a, b))));
export function renameProof(p, a, b, done = new Map()) {
  if (done.has(p)) return done.get(p);
  const out = p.hyp !== undefined ? { ...p, says: rename(p.says, a, b) }
    : { ...p, with: Object.fromEntries(Object.entries(p.with).map(([k, x]) => [k, rename(x, a, b)])), of: p.of.map((q) => renameProof(q, a, b, done)), says: rename(p.says, a, b) };
  done.set(p, out);
  return out;
}
/** Whether e mentions the variable named a. */
export const mentions = (e, a) => (e.v !== undefined ? e.v === a : e.a.some((x) => mentions(x, a)));
