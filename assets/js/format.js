// The shape of a proposal, shared by the site (which writes it into a GitHub issue)
// and the workflow (which reads it back). Also: front matter and the
// "proofs are exercises" check.

import { encode } from './qjson.js';
import { splitLabel } from './tags.js';

export const STATEMENTS = ['theorem', 'lemma', 'proposition', 'corollary'];

const fence = (info, text) => {
  const run = Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length)) + 1;
  const f = '`'.repeat(run);
  return `${f}${info}\n${text}\n${f}`;
};

const HEADLINES = {
  comment: (m) => (m.name ? `Comment on “${m.name}”${m.about ? `: ${m.about.toLowerCase()}` : ''}` : `Comment on \`${m.path}\``),
  'edit-block': (m) => `Edit a passage in \`${m.path}\``,
  'edit-page': (m) => `Edit \`${m.path}\``,
  'new-page': (m) => `New page \`${m.path}\``,
  'delete-page': (m) => `Delete \`${m.path}\``,
  'add-diagram': (m) => `Add the diagram “${m.name}”`,
  'edit-diagram': (m) => `${m.base ? 'Edit the diagram' : 'Update the badges of'} “${m.name ?? m.path.split('/').pop().replace(/\.json$/, '').replaceAll('-', ' ')}”`,
  'add-category': (m) => `Add the category $${m.name}$`,
  'edit-category': (m) => `Edit the category $${m.name}$`,
  'edit-functor': (m) => `Edit the functor “${m.name}”`,
  'add-functor': (m) => `Add the functor “${m.name}”`,
  'add-adjunction': (m) => `Add the adjunction “${m.name}”`,
  'edit-adjunction': (m) => `Edit the adjunction “${m.name}”`,
  'add-rule': (m) => `Add the rule “${m.name}”`,
  'edit-rule': (m) => `Edit the rule “${m.name}”`,
  'delete-rule': (m) => `Delete the rule “${m.name}”`,
  'add-chase': (m) => `Prove “${m.name}” by diagram chase`,
  'edit-chase': (m) => `Edit the diagram chase “${m.name}”`,
  'delete-chase': (m) => `Delete the diagram chase “${m.name}”`,
  'add-citation': (m) => `Add a citation to “${m.name}”`,
  'add-tag': (m) => `Add the tag “${m.name}”`,
  'edit-tag': (m) => (m.title ? `Rename the topic “${m.name}” to “${m.title}”` : `Edit the remark on the topic “${m.name}”`),
  'edit-tags': (m) => `Tag “${m.name}”`,
  'add-proof': (m) => `Add the proof “${m.name}”`,
  'delete-diagram': (m) => `Delete the diagram “${m.path.split('/').pop().replace(/\.json$/, '').replaceAll('-', ' ')}”`,
};

// GitHub shows a diagram only as numbers, so the issue also links to a drawing of it.
function drawings(blocks) {
  const at = (q, text) => `[${text}](https://q.uiver.app/#q=${encode(q)})`;
  try {
    if (blocks.diagram) return at(JSON.parse(blocks.diagram), 'View the diagram');
    if (blocks.rule) return JSON.parse(blocks.rule).steps.map((s, i) => at(s.diagram, `View diagram ${i + 1}`)).join(' ⟹ ');
    if (blocks.chase) { const { steps } = JSON.parse(blocks.chase); return [at(steps[0].diagram, 'View the first diagram'), at(steps.at(-1).diagram, 'View the last diagram')].join(' ⟹ … ⟹ '); }
  } catch { /* the workflow will say what is wrong with it */ }
  return '';
}

/** meta: {action, path?, name?, base?}; blocks: {label: text}; note: free text */
export function buildIssue(meta, blocks = {}, note = '') {
  // An answer to a proposal is a comment on its issue. The mark tells whether it has arrived; the first line stays the writer's own.
  if (meta.action === 'reply') return { title: `Comment on proposal #${meta.issue}`, body: `${note.trim()}\n\n<!-- "id":"${meta.id}" -->` };
  const headline = (HEADLINES[meta.action] ?? ((m) => `${m.action}${m.name ? ` “${m.name}”` : ''}`))(meta);
  const parts = [`**${headline}**`, fence('json quiverdc', JSON.stringify(meta))];
  const links = drawings(blocks);
  if (links) parts.splice(1, 0, links);
  for (const [label, text] of Object.entries(blocks)) {
    parts.push(`${label[0].toUpperCase()}${label.slice(1)}:`, fence(`${['diagram', 'category', 'functor', 'rule', 'chase', 'citation', 'tag', 'proof'].includes(label) ? 'json' : 'markdown'} ${label}`, text));
  }
  if (note.trim()) parts.push('Note:', note.trim());
  return { title: headline.replaceAll('`', ''), body: parts.join('\n\n') };
}

/** Issue body -> {meta, blocks}, or null when the issue holds no proposal. */
export function parseIssue(body) {
  const lines = (body ?? '').replace(/\r\n?/g, '\n').split('\n');
  let meta = null;
  const blocks = {};
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^(`{3,})(.*)$/);
    if (!open) continue;
    const close = new RegExp(`^\`{${open[1].length},}\\s*$`);
    let j = i + 1;
    while (j < lines.length && !close.test(lines[j])) j++;
    const text = lines.slice(i + 1, j).join('\n');
    const label = open[2].trim().split(/\s+/)[1];
    if (label === 'quiverdc' && !meta) {
      try { meta = JSON.parse(text); } catch { return null; }
    } else if (meta && label && !Object.hasOwn(blocks, label)) blocks[label] = text;
    i = j;
  }
  return meta && Object.hasOwn(HEADLINES, meta.action) ? { meta, blocks } : null;
}

export function frontMatter(src) {
  const m = src.replace(/\r\n?/g, '\n').match(/^---\n([\s\S]*?)\n---\n?/);
  const data = {};
  if (m) for (const line of m[1].split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].replace(/^(["'])(.*)\1$/, '$2').trim();
  }
  return { data, body: m ? src.replace(/\r\n?/g, '\n').slice(m[0].length) : src.replace(/\r\n?/g, '\n') };
}

/** Statements not followed by an exercise. The site adds a default one; this names them. */
export function missingExercises(src) {
  const re = /^(:{3,}) *(\w+) *(.*)\n([\s\S]*?)\n\1 *$/gm;
  const found = [...frontMatter(src).body.matchAll(re)];
  return found
    .filter((m, i) => STATEMENTS.includes(m[2]) && !['exercise', 'proof'].includes(found[i + 1]?.[2]))
    .map((m) => `${m[2]}${splitLabel(m[3]).name ? ` “${splitLabel(m[3]).name}”` : ''}`);
}

export const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export const PAGE_PATH = /^content\/(reference|remarks)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/;
export const RULE_PATH = /^rule_db\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;
export const DIAGRAM_PATH = /^cd_db\/n\d+m\d+[0-9a-z_.-]*\/[a-z0-9-]+\.json$/;
/** A diagram's badges sit beside its Quiver JSON, which stays exactly as Quiver writes it. */
export const metaPath = (path) => path.replace(/\.json$/, '.meta.json');
/** What the site calls a file, for a line about it. May contain $…$. files: Map of path -> text. */
export function labelOf(files, path) {
  const read = (p) => { try { return JSON.parse(files.get(p)); } catch { return {}; } }, words = path.split('/').pop().replace(/\.\w+$/, '').replaceAll('-', ' '), dir = path.split('/')[0];
  if (dir === 'content') return frontMatter(files.get(path) ?? '').data.title ?? words;
  const x = read(dir === 'cd_db' ? metaPath(path) : path);
  return (dir === 'cat_db' ? x.name && `$${x.name}$` : x.title ?? x.name) || words;
}
/** Every proposal made on the site carries a number of its own, so the site can tell when it has been published. */
export const PROPOSAL_ID = /^[0-9a-f]{12}$/;
/** Comments change nothing on the site: one about a page, or an answer to a proposal. */
export const isTalk = (meta) => meta.action === 'comment' || meta.action === 'reply';
