// What has been drawn, and what follows from it. The model only records cells and choices; derive() reads it as
// assumptions, constructions and a theorem with a proof by the axioms in mm0.js. No DOM in here.
import { v, t, by, same } from './mm0.js';
import { meanings } from './styles.js';

export const newModel = () => ({ version: 1, title: '', categories: ['C'], current: 'C', cells: {}, next: 1, equations: [], functors: [], log: [] });
const note = (m, text) => { m.log.push(text); };
const live = (m) => Object.values(m.cells).filter((c) => !c.gone);
// Quiver writes a dot in a new object; that is no name yet.
const clean = (label) => { const s = (label ?? '').trim(); return s === '\\bullet' ? '' : s; };

/**
 * Brings the model up to date with the drawing: [{key, level, source, target, label, dashed, x, y}], where
 * keys are stable for as long as the cell exists. Returns true if anything that matters changed.
 */
export function sync(m, drawn) {
  let changed = false;
  const byKey = new Map(Object.values(m.cells).map((c) => [c.key, c]));
  const seen = new Set();
  for (const d of [...drawn].sort((a, b) => a.level - b.level)) {
    seen.add(d.key);
    let c = byKey.get(d.key);
    if (!c) {
      const id = m.next++;
      const src = d.level ? byKey.get(d.source)?.id : null, tgt = d.level ? byKey.get(d.target)?.id : null;
      c = { id, key: d.key, kind: d.level === 0 ? 'object' : d.level === 1 ? 'arrow' : 'other', label: clean(d.label), src, tgt, cat: d.level ? m.cells[src]?.cat ?? m.current : m.current };
      m.cells[id] = c; byKey.set(d.key, c); changed = true;
      note(m, { add: id });
    } else if (c.gone) { delete c.gone; changed = true; note(m, { back: c.id }); }
    if (c.label !== clean(d.label)) { c.label = clean(d.label); changed = true; }
    const src = d.level ? byKey.get(d.source)?.id : null, tgt = d.level ? byKey.get(d.target)?.id : null;
    if (d.level && (c.src !== src || c.tgt !== tgt)) { c.src = src; c.tgt = tgt; c.cat = m.cells[src]?.cat ?? c.cat; changed = true; note(m, { moved: c.id }); }
    Object.assign(c, { x: d.x, y: d.y, dashed: !!d.dashed, options: d.options });
  }
  for (const c of Object.values(m.cells)) if (!c.gone && !seen.has(c.key)) { c.gone = true; changed = true; note(m, { remove: c.id }); }
  return changed;
}

// ---- names ----
const DEFAULTS = { object: ['X', 'Y', 'Z', 'W', 'A', 'B', 'U', 'V'], arrow: ['f', 'g', 'h', 'k', 'u', 'v', 'p', 'q'] };
/** The LaTeX a cell is called: its label, or a stand-in if it has none. */
export function names(m) {
  const taken = new Set(Object.values(m.cells).map((c) => c.label).filter(Boolean)), out = new Map();
  for (const c of Object.values(m.cells)) {
    if (c.label) { out.set(c.id, c.label); continue; }
    const pool = DEFAULTS[c.kind] ?? DEFAULTS.arrow;
    let n = pool.find((x) => !taken.has(x)), k = 1;
    while (!n) { const next = pool.find((x) => !taken.has(`${x}_{${k}}`)); n = next && `${next}_{${k}}`; k++; }
    taken.add(n); out.set(c.id, n);
  }
  return out;
}
const RESERVED = new Set(['conc', 'incl', 'mono', 'epi', 'init', 'fold', 'an', 'cat', 'obj', 'hom', 'eq', 'fun', 'comp', 'idm', 'fob', 'fmap', 'sort', 'term', 'axiom', 'theorem', 'def', 'pure', 'strict', 'provable', 'free', 'delimiter', 'prefix', 'infixl', 'infixr', 'notation', 'coercion', 'input', 'output', 'wff', 'set', 'max', 'prec']);
export const identifier = (latex, fallback = 'x') => {
  let s = latex.replace(/\\(?:mathcal|mathrm|mathbb|mathbf|text|operatorname|mathsf)\b/g, '').replace(/'/g, '_prime').replace(/\\/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (!s) s = fallback;
  return /^[0-9]/.test(s) ? `${fallback}_${s}` : s;
};

// A label such as g \circ f, g∘f or gf that names a composite of arrows drawn here.
function compositeOf(label, c, arrows, name) {
  const bare = (s) => s.replace(/\s|\\,|[{}()]/g, '');
  const want = bare(label).replace(/\\circ|∘/g, '∘');
  if (!want) return null;
  for (const f of arrows) for (const g of arrows) {
    if (f === c || g === c || f.tgt !== g.src || f.src !== c.src || g.tgt !== c.tgt) continue;
    const a = bare(name.get(g.id)), b = bare(name.get(f.id));
    if (want === `${a}∘${b}` || want === `${a}${b}`) return { f, g };
  }
  return null;
}
const isIdentity = (label, c, name) => {
  if (c.src !== c.tgt) return false;
  const s = label.replace(/\s|[{}]/g, ''), x = name.get(c.src).replace(/\s|[{}]/g, '');
  return ['1', `1_${x}`, '\\mathrmid', `\\mathrmid_${x}`, 'id', `id_${x}`, '\\textid', `\\operatornameid_${x}`, '\\operatornameid'].includes(s);
};

// ---- derive ----
export function derive(m) {
  const name = names(m), vars = new Map(), used = new Set(), problems = [];
  const variable = (key, latex, fallback) => {
    if (!vars.has(key)) {
      let base = identifier(latex, fallback), s = base, k = 1;
      while (used.has(s) || RESERVED.has(s)) s = `${base}_${++k}`;
      used.add(s); vars.set(key, { name: s, latex });
    }
    return v(vars.get(key).name);
  };
  const hyps = [];
  const assume = (says, order) => { const found = hyps.find((x) => same(x.says, says)); if (found) return found; const p = { hyp: hyps.length, says, order }; hyps.push(p); return p; };
  const catVar = (c) => variable(`cat ${c}`, /^[A-Z]$/.test(c) ? `\\mathcal{${c}}` : c, 'C');
  const isCat = (c) => assume(t('cat', catVar(c)), 0);

  const functors = new Map(m.functors.map((F) => [F.id, F]));
  const funHyp = (F) => { isCat(F.from); isCat(F.to); return assume(t('fun', variable(`functor ${F.name}`, F.name, 'F'), catVar(F.from), catVar(F.to)), 1); };

  // Properties said with “for every”: {id, kind: mono | epi | initial, of: arrow, F: functor of an initial algebra}.
  const props = new Map((m.properties ?? []).map((P) => [P.id, P]));
  // The look of an arrow says what it is (styles.js): a vee tail is monic, two heads epic, a hook an inclusion. This
  // holds for a variable, an arrow that is assumed: “for every f : X ↠ Y” ranges over epimorphisms only. A composite,
  // an identity or an image drawn the same way is not supposed to be one: that would have to be proved.
  const notArrow = new Set();
  for (const c of Object.values(m.cells)) {
    if (c.kind !== 'arrow' || c.gone) continue;
    for (const s of meanings(c)) {
      if (s.notArrow) { notArrow.add(c.id); problems.push(`$${name.get(c.id) || '\\cdot'}$ is drawn as ${s.say}. It is left out of the proof.`); }
      else if (s.property && !c.image && !c.fold && !m.properties?.some((P) => P.kind === s.property && P.of === c.id)) props.set(`${s.property} ${c.id}`, { id: `${s.property} ${c.id}`, kind: s.property, of: c.id, drawn: true });
      else if (s.plain && !c.image) problems.push(`$${name.get(c.id)}$ is ${s.say}.`);
    }
  }
  const propHyp = (P) => { const C = catVar(m.cells[P.of].cat), a = cell(P.of).term; return assume(P.kind === 'initial' ? t('init', a, funHyp(functors.get(P.F)).says.a[0], C) : t(P.kind, a, C), 5); };
  const algebra = (x, Fv) => { const [, from, to] = x.typing.says.a; if (!same(from, t('fob', Fv, to))) throw new Error('An algebra is an arrow $F(A) \\to A$.'); return to; };

  const info = new Map(); // id -> {term, typing}
  const arrows = Object.values(m.cells).filter((c) => c.kind === 'arrow' && !notArrow.has(c.id));
  const visiting = new Set();
  function cell(id) {
    if (info.has(id)) return info.get(id);
    const c = m.cells[id];
    if (!c || visiting.has(id)) throw new Error('This composite is defined by way of itself.');
    visiting.add(id);
    let out;
    const C = () => catVar(c.cat);
    if (c.image && functors.has(c.image.F)) {
      const F = functors.get(c.image.F), fp = funHyp(F), o = cell(c.image.of);
      if (c.kind === 'object') out = { term: t('fob', fp.says.a[0], o.term), typing: by('fun_obj', { F: fp.says.a[0], C: fp.says.a[1], D: fp.says.a[2], X: o.term }, [fp, o.typing]), made: 'image' };
      else {
        const x = cell(m.cells[c.image.of].src).term, y = cell(m.cells[c.image.of].tgt).term;
        out = { term: t('fmap', fp.says.a[0], o.term), typing: by('fun_hom', { F: fp.says.a[0], C: fp.says.a[1], D: fp.says.a[2], f: o.term, X: x, Y: y }, [fp, o.typing]), made: 'image' };
      }
    } else if (c.fold && props.get(c.fold.prop)?.kind === 'initial' && functors.has(props.get(c.fold.prop).F)) {
      const P = props.get(c.fold.prop), fp = funHyp(functors.get(P.F)), Fv = fp.says.a[0], a = cell(P.of), b = cell(c.fold.to);
      out = { term: t('fold', Fv, a.term, b.term), typing: by('fold_hom', { C: C(), F: Fv, a: a.term, b: b.term, A: algebra(a, Fv), B: algebra(b, Fv) }, [propHyp(P), fp, a.typing, b.typing]), made: 'fold' };
    } else if (c.kind === 'object') {
      const X = variable(id, name.get(id), 'X');
      out = { term: X, typing: assume(t('obj', X, C()), 2), made: 'assumed' }; isCat(c.cat);
    } else {
      const x = cell(c.src), y = cell(c.tgt), comp = c.label ? compositeOf(c.label, c, arrows, name) : null;
      if (comp) {
        const f = cell(comp.f.id), g = cell(comp.g.id), mid = cell(comp.f.tgt);
        out = { term: t('comp', C(), g.term, f.term), typing: by('comp_hom', { C: C(), f: f.term, g: g.term, X: x.term, Y: mid.term, Z: y.term }, [isCat(c.cat), f.typing, g.typing]), made: 'composite', of: [comp.f.id, comp.g.id] };
      } else if (c.label && isIdentity(c.label, c, name)) {
        out = { term: t('idm', C(), x.term), typing: by('id_hom', { C: C(), X: x.term }, [isCat(c.cat), x.typing]), made: 'identity' };
      } else {
        const f = variable(id, name.get(id), 'f');
        isCat(c.cat);
        out = { term: f, typing: assume(t('hom', f, x.term, y.term, C()), 3), made: 'assumed' };
      }
    }
    visiting.delete(id);
    info.set(id, out);
    return out;
  }

  const usable = (c) => {
    if (c.kind === 'other' || notArrow.has(c.id)) return false;
    if (c.kind === 'object') return true;
    const a = m.cells[c.src], b = m.cells[c.tgt];
    return a?.kind === 'object' && b?.kind === 'object' && a.cat === b.cat;
  };
  const all = Object.values(m.cells), drawn = new Set();
  for (const c of all) {
    if (notArrow.has(c.id)) continue;
    if (!usable(c)) { if (!c.gone) problems.push(c.kind === 'other' ? 'Arrows between arrows are not part of the logic yet.' : `The arrow $${name.get(c.id)}$ joins two categories, which only a functor can do.`); continue; }
    try { cell(c.id); drawn.add(c.id); } catch (e) { problems.push(e.message); }
  }

  // What an arrow is supposed to be is part of the statement, whether or not a step uses it: a two-headed f means
  // “for every epimorphism f”, not “for every morphism f”.
  for (const P of props.values()) if (drawn.has(P.of) && (!P.drawn || cell(P.of).made === 'assumed')) { try { propHyp(P); } catch (e) { problems.push(e.message); } }

  // Terms of paths: [a1, a2, …] in the order applied is (… ∘ a2) ∘ a1.
  const term = (path, C) => path.map((id) => cell(id).term).reduceRight((acc, f) => (acc ? t('comp', C, acc, f) : f), null);
  const typed = (path, C, cat) => {
    const first = m.cells[path[0]];
    if (path.length === 1) return cell(path[0]).typing;
    const rest = typed(path.slice(1), C, cat), f = cell(path[0]);
    return by('comp_hom', { C, f: f.term, g: term(path.slice(1), C), X: cell(first.src).term, Y: cell(first.tgt).term, Z: rest.says.a[2] }, [isCat(cat), f.typing, rest]);
  };

  // Equations: assumed ones, and their images under functors.
  const equations = [];
  for (const q of m.equations) {
    if (![...q.l, ...q.r].every((id) => drawn.has(id))) continue;
    const cat = m.cells[q.l[0]].cat, C = catVar(cat), l = term(q.l, C), r = term(q.r, C);
    if (same(l, r)) continue;
    equations.push({ ...q, cat, proof: assume(t('eq', l, r), 4), made: 'assumed' });
  }
  // What the properties give, for everything drawn that fits their “for every”.
  const key = (p) => p.join(',');
  const known = (l, r) => {
    for (const q of equations) {
      if (key(q.l) === key(l) && key(q.r) === key(r)) return q.proof;
      if (key(q.l) === key(r) && key(q.r) === key(l)) return by('eq_sym', { f: q.proof.says.a[0], g: q.proof.says.a[1] }, [q.proof]);
    }
    return null;
  };
  const conclude = (l, r, cat, make, why) => {
    if (known(l, r)) return;
    try { const proof = make(); if (!same(proof.says.a[0], proof.says.a[1])) equations.push({ l, r, cat, proof, made: 'property', by: why }); } catch { /* the shapes do not fit */ }
  };
  const fits = arrows.filter((c) => drawn.has(c.id));
  function properties() {
    for (const P of props.values()) {
      const fc = m.cells[P.of];
      if (!fc || !drawn.has(P.of)) continue;
      const cat = fc.cat, C = catVar(cat), f = cell(P.of);
      if (P.drawn && f.made !== 'assumed') continue;
      if (P.kind === 'incl') {
        // Two inclusions between the same objects are the same map.
        for (const Q of props.values()) {
          const gc = m.cells[Q.of];
          if (Q.kind !== 'incl' || !gc || !drawn.has(Q.of) || fc.id >= gc.id || gc.cat !== cat || gc.src !== fc.src || gc.tgt !== fc.tgt || cell(Q.of).made !== 'assumed') continue;
          const g = cell(Q.of), [, X, Y] = f.typing.says.a;
          conclude([fc.id], [gc.id], cat, () => by('incl_unique', { C, f: f.term, g: g.term, X, Y }, [assume(t('conc', C), 1), propHyp(P), propHyp(Q), f.typing, g.typing]), 'incl');
        }
      }
      if (P.kind === 'mono' || P.kind === 'epi' || P.kind === 'incl') {
        const mono = P.kind !== 'epi', [, X, Y] = f.typing.says.a;
        for (const x of fits) for (const y of fits) {
          if (x.id >= y.id || x.cat !== cat || x.src !== y.src || x.tgt !== y.tgt || (mono ? x.tgt !== fc.src : x.src !== fc.tgt)) continue;
          const equal = mono ? known([x.id, fc.id], [y.id, fc.id]) : known([fc.id, x.id], [fc.id, y.id]);
          if (!equal) continue;
          const xs = cell(x.id), ys = cell(y.id);
          conclude([x.id], [y.id], cat, () => (P.kind === 'incl'
            ? by('incl_cancel', { C, f: f.term, x: xs.term, y: ys.term, W: xs.typing.says.a[1], X, Y }, [isCat(cat), assume(t('conc', C), 1), propHyp(P), f.typing, xs.typing, ys.typing, equal])
            : mono
            ? by('mono_cancel', { C, f: f.term, x: xs.term, y: ys.term, W: xs.typing.says.a[1], X, Y }, [isCat(cat), propHyp(P), f.typing, xs.typing, ys.typing, equal])
            : by('epi_cancel', { C, f: f.term, x: xs.term, y: ys.term, X, Y, Z: xs.typing.says.a[2] }, [isCat(cat), propHyp(P), f.typing, xs.typing, ys.typing, equal])), P.kind);
        }
      } else if (P.kind === 'initial' && functors.has(P.F)) {
        const imageOf = (id) => all.find((c) => c.image?.F === P.F && c.image.of === id && drawn.has(c.id))?.id;
        for (const u of fits) {
          if (u.fold?.prop !== P.id || !drawn.has(u.fold.to)) continue;
          const to = u.fold.to, b = cell(to), Fu = imageOf(u.id);
          const given = () => { const fp = funHyp(functors.get(P.F)), Fv = fp.says.a[0]; return { W: { C, F: Fv, a: f.term, b: b.term, A: algebra(f, Fv), B: algebra(b, Fv) }, of: [propHyp(P), fp, f.typing, b.typing] }; };
          if (Fu) conclude([P.of, u.id], [Fu, to], cat, () => { const g = given(); return by('fold_square', g.W, g.of); }, 'initial');
          for (const hh of fits) {
            if (hh.id === u.id || hh.src !== u.src || hh.tgt !== u.tgt) continue;
            const Fh = imageOf(hh.id), square = Fh && known([P.of, hh.id], [Fh, to]);
            if (square) conclude([hh.id], [u.id], cat, () => { const g = given(), one = cell(hh.id); return by('fold_unique', { ...g.W, h: one.term }, [...g.of, one.typing, square]); }, 'initial');
          }
        }
      }
    }
  }
  properties();
  for (const F of m.functors) {
    const image = new Map(all.filter((c) => c.image?.F === F.id && drawn.has(c.id)).map((c) => [c.image.of, c.id]));
    if (!image.size) continue;
    const fp = funHyp(F), [Fv, C, D] = fp.says.a;
    // fmap F (path) = the path of the images
    const through = (path) => {
      const head = cell(path[0]), headImage = cell(image.get(path[0])).term;
      if (path.length === 1) return by('eq_refl', { f: headImage });
      const rest = path.slice(1), T = term(rest, C), whole = term(path, C);
      const first = m.cells[path[0]], mid = cell(first.tgt).term, end = typed(rest, C, F.from).says.a[2];
      const split = by('fun_comp', { F: Fv, C, D, f: head.term, g: T, X: cell(first.src).term, Y: mid, Z: end }, [fp, head.typing, typed(rest, C, F.from)]);
      const inner = through(rest);
      const cong = by('comp_cong', { C: D, f: headImage, g: t('fmap', Fv, T), f2: headImage, g2: inner.says.a[1] }, [inner, by('eq_refl', { f: headImage })]);
      return by('eq_trans', { f: t('fmap', Fv, whole), g: split.says.a[1], h: cong.says.a[1] }, [split, cong]);
    };
    for (const q of [...equations]) {
      if (q.cat !== F.from || ![...q.l, ...q.r].every((id) => image.has(id))) continue;
      const a = through(q.l), b = through(q.r), middle = by('fun_cong', { F: Fv, f: q.proof.says.a[0], g: q.proof.says.a[1] }, [q.proof]);
      const [A, A2] = a.says.a, [B, B2] = b.says.a;
      const back = by('eq_sym', { f: A, g: A2 }, [a]);
      const first = by('eq_trans', { f: A2, g: A, h: B }, [back, middle]);
      const proof = by('eq_trans', { f: A2, g: B, h: B2 }, [first, b]);
      if (!same(proof.says.a[0], proof.says.a[1])) equations.push({ l: q.l.map((id) => image.get(id)), r: q.r.map((id) => image.get(id)), cat: F.to, proof, made: 'image', by: F.name });
    }
    // The image of a composite is the composite of the images.
    for (const [of, id] of image) {
      const o = info.get(of);
      if (o?.made !== 'composite') continue;
      const [a, b] = o.of;
      if (!image.has(a) || !image.has(b)) continue;
      const whole = cell(of).term, proof = by('fun_comp', { F: Fv, C, D, f: cell(a).term, g: cell(b).term, X: cell(m.cells[a].src).term, Y: cell(m.cells[a].tgt).term, Z: cell(m.cells[b].tgt).term }, [fp, cell(a).typing, cell(b).typing]);
      if (same(proof.says.a[0], t('fmap', Fv, whole))) equations.push({ l: [id], r: [image.get(a), image.get(b)], cat: F.to, proof, made: 'image', by: F.name });
    }
  }

  properties();

  // What has been proven: everything constructed that is still drawn. Once something has been deleted, also
  // that what is left of the diagram still commutes.
  const alive = (q) => [...q.l, ...q.r].every((id) => !m.cells[id].gone);
  const deleted = all.some((c) => c.gone);
  const goals = [];
  for (const c of all) if (!c.gone && drawn.has(c.id) && info.get(c.id).made !== 'assumed') goals.push(info.get(c.id).typing);
  for (const q of equations) if (alive(q) && (q.made !== 'assumed' || deleted)) goals.push(q.proof);

  let proof = null;
  for (const g of [...goals].reverse()) proof = proof ? by('and_intro', { p: g.says, q: proof.says }, [g, proof]) : g;

  // Only the assumptions the proof uses are kept (all of them if there is nothing to prove yet).
  const wanted = new Set();
  const walk = (p) => (p.hyp !== undefined ? wanted.add(p) : p.of.forEach(walk));
  if (proof) walk(proof); else hyps.forEach((x) => wanted.add(x));
  const kept = [...wanted].sort((a, b) => a.order - b.order || a.hyp - b.hyp);
  kept.forEach((x, i) => { x.hyp = i; });

  const inTheorem = new Set();
  const collect = (e) => (e.v !== undefined ? inTheorem.add(e.v) : e.a.forEach(collect));
  kept.forEach((x) => collect(x.says)); if (proof) collect(proof.says);
  const declared = [...vars.values()].filter((x) => inTheorem.has(x.name));
  const latex = new Map(declared.map((x) => [x.name, x.latex]));
  const theorem = proof && { name: identifier(m.title, 'result').toLowerCase(), vars: declared.map((x) => x.name), hyps: kept.map((x) => x.says), concl: proof.says, proof };
  return { theorem, hyps: kept.map((x) => x.says), goals: goals.map((g) => g.says), latex, problems: [...new Set(problems)], name, equations: equations.filter(alive), info };
}

// ---- choices made with buttons ----
const out = (m) => { const map = new Map(); for (const c of live(m)) if (c.kind === 'arrow') map.set(c.src, [...(map.get(c.src) ?? []), c]); return map; };
/** Records that all drawn paths with the same ends are equal. Returns how many equations were added. */
export function assumeCommutes(m) {
  const next = out(m), paths = new Map();
  const walk = (start, at, path, seen) => {
    for (const a of next.get(at) ?? []) {
      if (seen.has(a.tgt) || path.length >= 6 || paths.size > 200) continue;
      const p = [...path, a.id], k = `${start}>${a.tgt}`;
      paths.set(k, [...(paths.get(k) ?? []), p]);
      walk(start, a.tgt, p, new Set([...seen, a.tgt]));
    }
  };
  for (const c of live(m)) if (c.kind === 'object') walk(c.id, c.id, [], new Set([c.id]));
  const have = new Set(m.equations.map((q) => JSON.stringify([q.l, q.r])));
  let added = 0;
  for (const [first, ...others] of paths.values()) for (const p of others) {
    const k = JSON.stringify([first, p]);
    if (have.has(k)) continue;
    m.equations.push({ l: first, r: p }); have.add(k); added++;
  }
  if (added) note(m, { commute: added });
  return added;
}

/**
 * Supposes that an arrow is monic, epic or an initial algebra; asked again, it is no longer supposed.
 * Returns the property, or null when it was taken away.
 */
export function assumeProperty(m, kind, id) {
  const c = m.cells[id];
  if (!c || c.kind !== 'arrow' || c.gone) throw new Error('Select one arrow.');
  m.properties ??= [];
  const had = m.properties.find((P) => P.kind === kind && P.of === id);
  if (had) {
    m.properties = m.properties.filter((P) => P !== had);
    for (const x of Object.values(m.cells)) if (x.fold?.prop === had.id) x.gone = true;
    return null;
  }
  let F;
  if (kind === 'initial') {
    const s = m.cells[c.src], fn = m.functors.find((x) => x.id === s?.image?.F);
    if (!fn || s.image.of !== c.tgt || fn.from !== fn.to) throw new Error('An algebra is an arrow $F(A) \\to A$, for a functor $F$ from the category to itself. Apply the functor to $A$ first, then draw the arrow from $F(A)$.');
    F = fn.id;
  }
  const P = { id: m.next++, kind, of: id, ...(F && { F }) };
  m.properties.push(P);
  note(m, { property: P.id });
  return P;
}
/** The arrow out of an initial algebra into the algebra b: a new cell, or null if it is drawn already. */
export function addFold(m, bId) {
  const b = m.cells[bId], s = b && m.cells[b.src];
  const P = b?.kind === 'arrow' && (m.properties ?? []).find((x) => x.kind === 'initial' && x.of !== bId && s?.image?.F === x.F && s.image.of === b.tgt && !m.cells[x.of].gone);
  if (!P) throw new Error('Select an algebra $b : F(B) \\to B$. An initial algebra of the same functor has to be supposed first.');
  if (Object.values(m.cells).some((c) => !c.gone && c.fold?.prop === P.id && c.fold.to === bId)) return null;
  const a = m.cells[P.of], id = m.next++;
  m.cells[id] = { id, key: null, kind: 'arrow', cat: a.cat, src: a.tgt, tgt: b.tgt, label: `\\mathrm{fold}(${names(m).get(bId)})`, fold: { prop: P.id, to: bId } };
  note(m, { fold: id });
  return m.cells[id];
}

/** The cells of one category that a functor can be applied to: the chosen ones with their ends, or all. */
export function domain(m, category, chosen = []) {
  const cells = live(m).filter((c) => c.cat === category && c.kind !== 'other');
  let pick = chosen.length ? cells.filter((c) => chosen.includes(c.id)) : cells;
  const ids = new Set(pick.map((c) => c.id));
  for (const c of pick) if (c.kind === 'arrow') { ids.add(c.src); ids.add(c.tgt); }
  return cells.filter((c) => ids.has(c.id)).sort((a, b) => (a.kind === 'object' ? 0 : 1) - (b.kind === 'object' ? 0 : 1));
}
/** New cells for the image under F, drawn to the right. Their keys are given when they are first drawn. */
export function applyFunctor(m, { name, from, to, chosen = [] }) {
  if (from === to && !m.categories.includes(to)) return [];
  const cells = domain(m, from, chosen);
  if (!cells.length) return [];
  let F = m.functors.find((x) => x.name === name);
  if (F && (F.from !== from || F.to !== to)) throw new Error(`$${name}$ already goes from ${F.from} to ${F.to}.`);
  if (!F) { F = { id: m.next++, name, from, to }; m.functors.push(F); }
  if (!m.categories.includes(to)) m.categories.push(to);
  const right = Math.max(...live(m).map((c) => c.x ?? 0)) + 2, left = Math.min(...cells.filter((c) => c.kind === 'object').map((c) => c.x));
  const image = new Map(live(m).filter((c) => c.image?.F === F.id).map((c) => [c.image.of, c.id]));
  const made = [];
  for (const c of cells) {
    if (image.has(c.id)) continue;
    const id = m.next++;
    const copy = { id, key: null, kind: c.kind, cat: to, label: '', image: { F: F.id, of: c.id }, src: null, tgt: null, x: c.kind === 'object' ? c.x - left + right : 0, y: c.y, dashed: c.dashed, options: c.options };
    if (c.kind === 'arrow') { copy.src = image.get(c.src); copy.tgt = image.get(c.tgt); }
    const source = names(m).get(c.id);
    copy.label = `${name}(${source})`;
    m.cells[id] = copy; image.set(c.id, id); made.push(copy);
  }
  if (made.length) note(m, { functor: F.id, count: made.length });
  return made;
}
