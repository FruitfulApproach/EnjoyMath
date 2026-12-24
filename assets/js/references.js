// "References": the rules, proofs, pages and stored diagrams in which a diagram appears.
import { h } from './propose.js';
import { getJson, titleOf } from './quiver.js';
import { tex, badges } from './badges.js';
import { roomy } from './draw.js';
import { appears } from './refs.js';
import { BASE } from './nav.js';

const KEY = 'enjoymath.references', FEW = 12;
const GROUPS = [['rule', 'Rules', /^#\/rules\//], ['proof', 'Proofs', /^#\/chases\//], ['page', 'Pages', /^#\/read\//], ['db', 'Diagram database', /./]];
const options = () => { try { return { rename: true, parts: false, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { rename: true, parts: false }; } };
const pause = () => new Promise((r) => setTimeout(r));

/** [{route, text, whole, sub, general}], the closest first and each place once. */
async function search(q, opts, stop) {
  const best = new Map(), rank = (x) => (x.whole ? 0 : 100) + (x.sub.length ? 10 + x.sub.length : 0);
  let since = performance.now();
  for (const x of (await getJson('diagrams.json')) ?? []) {
    if (performance.now() - since > 30) { await pause(); if (stop()) return null; since = performance.now(); }
    const hit = appears(q, x.diagram, opts);
    if (!hit) continue;
    const at = [...x.from]; if (x.file) at.push([`${BASE}diagrams/?${new URLSearchParams({ filter: x.name ?? titleOf(x.file) })}`, x.name ?? titleOf(x.file)]);
    for (const [route, text] of at) { const now = { ...hit, route, text: text.replace(/^(Rule: |Proof of )/, '') }; if (!best.has(route) || rank(now) < rank(best.get(route))) best.set(route, now); }
  }
  return [...best.values()].sort((a, b) => rank(a) - rank(b) || a.text.localeCompare(b.text));
}

const line = (x) => h('li', {}, h('a', { href: x.route, textContent: x.text, onclick: () => bootstrap.Modal.getInstance(document.getElementById('info-modal'))?.hide() }),
  x.whole ? null : h('span', { className: 'quiet', textContent: 'as a part' }),
  x.sub.length ? h('span', { className: 'ref-sub', title: x.general ? 'Replace these letters there, and you get this diagram' : 'Replace these letters here, and you get the diagram there' }, h('span', { className: 'quiet', textContent: x.general ? 'which gives this with' : 'with' }), ...x.sub.slice(0, 20).map(([k, v]) => tex(`${k} := ${v}`)), x.sub.length > 20 ? '…' : '') : null);

/** Opens the list. closed: what to do once it is shut, unless a link was followed. */
export function showReferences(q, meta, closed = null) {
  const opts = options(), out = h('div', { className: 'ref-list' }), status = h('p', { className: 'quiet', role: 'status' });
  let turn = 0;
  const run = async () => {
    const mine = ++turn;
    status.textContent = 'Looking…';
    let hits;
    try { hits = await search(q, opts, () => mine !== turn); } catch { status.textContent = 'The list of diagrams could not be read. Try again.'; return; }
    if (mine !== turn || !hits) return;
    status.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'place' : 'places'}` : `It appears nowhere${opts.rename ? '' : ' with exactly these letters'}${opts.parts ? '' : ' on its own'}.`;
    const left = new Set(hits);
    out.replaceChildren(...GROUPS.flatMap(([, title, re]) => {
      const list = [...left].filter((x) => re.test(x.route)); list.forEach((x) => left.delete(x));
      if (!list.length) return [];
      const ul = h('ul', {}, ...list.slice(0, FEW).map(line));
      const more = list.length > FEW ? h('button', { type: 'button', className: 'btn btn-link btn-sm', textContent: `Show all ${list.length}`, onclick: () => { ul.append(...list.slice(FEW).map(line)); more.remove(); } }) : null;
      return [h('section', {}, h('h3', {}, title, h('span', { className: 'quiet', textContent: list.length })), ul, more)];
    }));
  };
  const toggle = (key, label, about) => {
    const box = h('input', { type: 'checkbox', className: 'form-check-input', id: `ref-${key}`, role: 'switch', checked: opts[key], onchange: () => { opts[key] = box.checked; try { localStorage.setItem(KEY, JSON.stringify(opts)); } catch { /* this time only */ } run(); } });
    return h('div', { className: 'form-check form-switch' }, box, h('label', { className: 'form-check-label', htmlFor: box.id }, label, h('span', { className: 'quiet', textContent: about })));
  };
  const modal = document.getElementById('info-modal');
  document.getElementById('info-title').textContent = 'References';
  document.getElementById('info-body').replaceChildren(h('div', { className: 'ref-top' }, h('div', {}, h('div', { className: 'match-pic' }, roomy(q, 250, meta.commutes)), badges({ ...meta, category: meta.category ?? meta.categories?.[0] }, { link: false, q })),
    h('div', {}, toggle('rename', 'Up to renaming', 'The same diagram in other letters'), toggle('parts', 'Inside larger diagrams', 'Where it is only a part'), status)), out);
  modal.addEventListener('hidden.bs.modal', () => { turn++; closed?.(); }, { once: true });
  bootstrap.Modal.getOrCreateInstance(modal).show();
  run();
}
