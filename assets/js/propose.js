// The one way to change the site: a proposal, which becomes a GitHub issue.
import config from '../../config.js';
import { buildIssue } from './format.js';
import { url } from './nav.js';
import { split } from './split.js';
import { renderInto } from './render.js';
import { prepare, preload } from './source.js';

const host = location.hostname.match(/^([a-z0-9-]+)\.github\.io$/i);
export const owner = config.owner || host?.[1] || '';
export const repo = config.owner || !host ? config.repo : (location.pathname.split('/')[1] || `${owner}.github.io`);
export const repoUrl = owner && `https://github.com/${owner}/${repo}`;

export const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'href') e.setAttribute(k, url(v)); else if (k in e && !['list', 'form'].includes(k)) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k !== null && k !== undefined));
  return e;
};

let current = null;
const el = (id) => document.getElementById(id);
const modal = () => bootstrap.Modal.getOrCreateInstance(el('propose-modal'));

/** build() returns {meta, blocks, note} or a string saying what is missing. */
export function propose({ title, body, build, onSent, draft }) {
  current = { build, onSent, draft };
  preload().catch(() => {}); // so that sending does not have to wait for it
  el('propose-title').textContent = title;
  el('propose-go').className = `btn btn-${/^Delete\b/.test(title) ? 'danger' : 'success'}`;
  el('propose-go').textContent = /^Delete\b/.test(title) ? 'Delete' : /^Comment\b/.test(title) ? 'Send' : 'Save';
  el('propose-body').replaceChildren(...body, h('div', { id: 'propose-error', className: 'text-danger-emphasis', role: 'alert' }));
  modal().show();
}

export const noteField = (label = 'Note to the owner (optional)') =>
  h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: 'propose-note', textContent: label }), split(h('textarea', { id: 'propose-note', className: 'form-control', rows: 5 }), renderInto));
export const noteValue = () => el('propose-note')?.value ?? '';

const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
/**
 * Makes a change. It shows on the site at once, and outbox.js posts it to GitHub in the background. fail(...nodes) says what went wrong.
 * draft: where this browser keeps the text it was written from. True once the change is made.
 */
export async function send({ meta, blocks = {}, note }, fail, draft = null) {
  if (!owner) { fail('No GitHub account is set for this copy of the site. Fill in “owner” in config.js.'); return false; }
  const id = newId(), { title, body } = buildIssue({ ...meta, id }, blocks, note);
  if (body.length > 65000) { fail('This is longer than a proposal can be. Split it into two.'); return false; }
  const change = await prepare({ meta, blocks });
  if (change.error) { fail(change.error); return false; }
  change.commit({ id, title, note, draft });
  return true;
}

/** Where readers can't sign in yet: opens the issue on GitHub, filled in. */
export function sendByHand({ title, body }) {
  const at = (b) => `${repoUrl}/issues/new?${new URLSearchParams({ title, body: b })}`;
  let to = at(body);
  if (to.length > 7500) { navigator.clipboard?.writeText(body).catch(() => {}); to = at('Paste here. The proposal is on your clipboard.'); } // GitHub refuses longer addresses
  window.open(to, '_blank', 'noopener');
}

export function initPropose() {
  el('propose-modal').addEventListener('shown.bs.modal', () => el('propose-body').querySelector('input,textarea')?.focus());
  el('propose-form').onsubmit = async (e) => {
    e.preventDefault();
    const fail = (...m) => el('propose-error').replaceChildren(...m);
    // Whatever goes wrong is said in the dialog: a button that does nothing tells the reader nothing.
    try {
      const p = current.build();
      if (typeof p === 'string') return fail(p);
      if (await send(p, fail, current.draft)) { current.onSent?.(); modal().hide(); }
    } catch (e) { console.error(e); fail(`This could not be saved: ${e.message}. Please report it.`); }
    return null;
  };
}
