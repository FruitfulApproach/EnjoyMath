// "Teach me this proof" for proofs made by drawing. A saved proof keeps the log of what was done; a lesson walks it.
// What is assumed (objects, arrows, equations, properties) is given; what is constructed (a composite, an identity,
// the image under a functor, a fold, a deletion) is the reader's to do. No DOM in here.
import { derive, names } from './session.js';
import { show } from './mm0.js';

const copy = (x) => JSON.parse(JSON.stringify(x));

/** The proof as it stood after the first k entries of its log, with also those later entries that also(entry, i) picks. */
export function upTo(model, k, also = () => false) {
  const m = { version: 1, title: model.title, categories: [...model.categories], current: model.current, cells: {}, next: model.next, equations: [], functors: copy(model.functors), log: [] };
  const used = new Set(), properties = [];
  let eq = 0;
  const put = (c) => { m.cells[c.id] = { ...copy(c), key: null }; delete m.cells[c.id].gone; used.add(c.id); };
  for (const [i, e] of model.log.entries()) {
    if (i >= k && !also(e, i)) continue;
    if (e.add !== undefined && model.cells[e.add]) put(model.cells[e.add]);
    else if (e.fold !== undefined && model.cells[e.fold]) put(model.cells[e.fold]);
    else if (e.functor !== undefined) {
      // Applying a functor makes the next "count" images under it, in the order they were made.
      const made = Object.values(model.cells).filter((c) => c.image?.F === e.functor && !used.has(c.id)).sort((a, b) => a.id - b.id).slice(0, e.count ?? 0);
      made.forEach(put);
    } else if (e.commute !== undefined) {
      for (let n = 0; n < e.commute && eq < model.equations.length; n++) m.equations.push(copy(model.equations[eq++]));
    } else if (e.property !== undefined) {
      const P = (model.properties ?? []).find((x) => x.id === e.property);
      if (P) properties.push(copy(P));
    } else if (e.remove !== undefined && m.cells[e.remove]) m.cells[e.remove].gone = true;
    else if (e.back !== undefined && m.cells[e.back]) delete m.cells[e.back].gone;
    m.log.push(copy(e));
  }
  if (properties.length) m.properties = properties;
  // An equation is only kept once all of its arrows are there.
  m.equations = m.equations.filter((q) => [...q.l, ...q.r].every((id) => m.cells[id]));
  return m;
}

/** Whether an entry of the log is something assumed (given) or something the reader constructs. */
function given(model, e, info) {
  if (e.commute !== undefined || e.property !== undefined || e.moved !== undefined) return true;
  if (e.add === undefined) return false;
  const c = model.cells[e.add];
  // A dashed arrow (“there is”) is part of what is to be shown, so it is drawn for the reader too.
  return !c || c.kind === 'object' || ['assumed', 'exists'].includes(info.get(c.id)?.made);
}

/**
 * The steps of the lesson: [{at, hint}], where at is the entry of the log the reader is to do. Everything before it is
 * drawn for them; the step is done when their drawing proves what upTo(model, at + 1) proves.
 */
/** The answer as the reader sees it before step k: what they have done so far, and everything that is given. */
export function stage(model, k) {
  const { info } = derive(model);
  return upTo(model, k, (e) => given(model, e, info));
}

export function lesson(model) {
  const name = names(model), cell = (id) => model.cells[id], { info } = derive(model);
  const $ = (id) => '$' + name.get(id) + '$';
  const out = [];
  model.log.forEach((e, at) => {
    if (given(model, e, info)) return;
    let hint;
    if (e.add !== undefined) {
      const c = cell(e.add), made = info.get(c.id);
      if (made?.made === 'composite') hint = `Compose ${$(made.of[0])} and ${$(made.of[1])}: select both, then press Compose.`;
      else if (made?.made === 'identity') hint = `Draw the identity on ${$(c.src)}: an arrow from it to itself, named $1_{${name.get(c.src)}}$.`;
      else hint = `Draw ${$(c.id)} from ${$(c.src)} to ${$(c.tgt)}.`;
    } else if (e.functor !== undefined) {
      const F = model.functors.find((x) => x.id === e.functor), before = upTo(model, at), after = upTo(model, at + 1);
      const of = Object.values(after.cells).filter((c) => c.image && !before.cells[c.id] && cell(c.image.of)?.kind === 'arrow').map((c) => c.image.of);
      const all = Object.values(before.cells).filter((c) => !c.gone && c.kind === 'arrow' && c.cat === F.from && !c.image).length === of.length;
      hint = `Apply the functor $${F.name}$ to ${all || !of.length ? 'everything in $' + F.from + '$, with nothing selected' : of.map($).join(', ') + ' (select ' + (of.length > 1 ? 'them' : 'it') + ')'}: put $${F.name}$ and $${F.to}$ in the boxes, then press Apply functor.`;
    } else if (e.fold !== undefined) hint = `Fold into ${$(cell(e.fold).fold.to)}: select it, then press Fold into the selected algebra.`;
    else if (e.remove !== undefined) hint = `Delete ${$(e.remove)}.`;
    else if (e.back !== undefined) hint = `Draw ${$(e.back)} again.`;
    else return;
    // A step that proves nothing new (such as the image of a dashed arrow) is drawn for the reader.
    if (reached(stage(model, at), model, at)) return;
    out.push({ at, hint });
  });
  return out;
}

/** What a drawing proves and assumes, as text that does not depend on how it was drawn. */
const facts = (m) => { const d = derive(m); return new Set([...d.goals, ...d.hyps].map((x) => show(x))); };
/** True once the reader's drawing proves everything that step `at` of the lesson proves. */
export function reached(learner, model, at) {
  const want = facts(stage(model, at + 1)), have = facts(learner);
  return [...want].every((x) => have.has(x));
}
