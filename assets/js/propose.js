// The one way out of the site: a pre-filled GitHub issue.
import config from '../../config.js';
import { buildIssue } from './format.js';
import { url } from './nav.js';
import { split } from './split.js';
import { renderInto } from './render.js';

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
export function propose({ title, body, build, onSent }) {
  current = { build, onSent };
  el('propose-title').textContent = title;
  el('propose-go').className = `btn btn-${/^Delete\b/.test(title) ? 'danger' : 'success'}`;
  el('propose-body').replaceChildren(...body, h('div', { id: 'propose-error', className: 'text-danger-emphasis', role: 'alert' }));
  modal().show();
}

export const noteField = (label = 'Note to the owner (optional)') =>
  h('div', { className: 'mb-3' }, h('label', { className: 'form-label', htmlFor: 'propose-note', textContent: label }), split(h('textarea', { id: 'propose-note', className: 'form-control', rows: 5 }), renderInto));
export const noteValue = () => el('propose-note')?.value ?? '';

/** Opens the GitHub issue for a proposal. fail(...nodes) shows what went wrong. True once the tab is open. */
export async function send({ meta, blocks, note }, fail) {
  if (!owner) { fail('No GitHub account is set for this copy of the site. Fill in “owner” in config.js.'); return false; }
  const { title, body } = buildIssue(meta, blocks, note);
  if (body.length > 65000) { fail('This is longer than a GitHub issue can hold. Split it into two pages.'); return false; }
  const at = (b) => `${repoUrl}/issues/new?${new URLSearchParams({ title, body: b })}`;
  let target = at(body);
  if (target.length > 7500) { // GitHub refuses longer addresses, so the text travels by clipboard
    try { await navigator.clipboard.writeText(body); } catch {
      const area = h('textarea', { className: 'form-control font-monospace mt-2', rows: 6, value: body, readOnly: true });
      fail('Copy this text, then ', h('a', { href: at(''), target: '_blank', rel: 'noopener', textContent: 'open the issue' }), ' and paste it in.', area);
      area.select();
      return false;
    }
    target = at('Paste here. The proposal is on your clipboard.');
  }
  const opened = window.open(target, '_blank');
  if (!opened) { fail('Your browser blocked the new tab. ', h('a', { href: target, target: '_blank', rel: 'noopener', textContent: 'Open the issue' })); return false; }
  opened.opener = null;
  return true;
}

export function initPropose() {
  el('propose-modal').addEventListener('shown.bs.modal', () => el('propose-body').querySelector('input,textarea')?.focus());
  el('propose-form').onsubmit = async (e) => {
    e.preventDefault();
    const fail = (...m) => el('propose-error').replaceChildren(...m), p = current.build();
    if (typeof p === 'string') return fail(p);
    if (await send(p, fail)) { current.onSent?.(); modal().hide(); }
    return null;
  };
}
