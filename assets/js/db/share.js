// Sends the steps that are only in this browser to GitHub as one issue. A collaborator's "okay" there publishes them.
import { repoUrl } from '../base.js';
import { account, api } from '../github.js';
import { buildIssue } from './issue.js';

const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** steps: [{path, node}], parents first. Returns {id, issue} when it was posted, {id, opened} when GitHub was opened for the reader to post it. */
export async function share(steps) {
  if (!repoUrl) throw new Error('No GitHub repository is set for this copy of the site. Fill in “owner” in config.js.');
  const slim = steps.map(({ path, node }) => ({ at: path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '', slug: node.slug, model: node.model, vars: node.vars, n: node.n, ...(node.info !== undefined && { info: node.info ?? {} }) }));
  const id = newId(), { title, body } = buildIssue(id, slim);
  if (body.length > 65000) throw new Error('These are more steps than one proposal can hold. Save part of the way first.');
  if (account()) return { id, issue: (await api('POST', `${repoUrl.replace('https://github.com', '/repos')}/issues`, { title, body })).number };
  const at = (b) => `${repoUrl}/issues/new?${new URLSearchParams({ title, body: b })}`;
  let to = at(body);
  if (to.length > 7500) { await navigator.clipboard?.writeText(body).catch(() => {}); to = at('Paste here. The proposal is on your clipboard.'); } // GitHub refuses longer addresses
  window.open(to, '_blank', 'noopener');
  return { id, opened: true };
}
