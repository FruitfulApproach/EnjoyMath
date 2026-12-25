// A proposal to add steps, as the text of a GitHub issue and back. Shared by the site and the workflow.
const fence = (info, text) => { const f = '`'.repeat(Math.max(2, ...[...text.matchAll(/`+/g)].map((m) => m[0].length)) + 1); return `${f}${info}\n${text}\n${f}`; };
export const PROPOSAL_ID = /^[0-9a-f]{12}$/;

/** steps: [{at, slug, model, vars, n}] */
export function buildIssue(id, steps, note = '') {
  const last = steps.at(-1), title = `${last.info?.title ? `${last.info.title}: ` : ''}Add ${steps.length} ${steps.length === 1 ? 'step' : 'steps'}, up to ${last.at ? `${last.at}/` : ''}${last.slug}`.slice(0, 200);
  const body = [`**${title}**`, fence('json quiverdb', JSON.stringify({ action: 'add-steps', id })), 'Steps:', fence('json steps', JSON.stringify(steps)), ...(note.trim() ? ['Note:', note.trim()] : [])].join('\n\n');
  return { title: title.replaceAll('`', ''), body };
}

/** Issue body -> {meta, steps}, or null when the issue holds no proposal. */
export function parseIssue(body) {
  const lines = (body ?? '').replace(/\r\n?/g, '\n').split('\n'), blocks = {};
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^(`{3,})(.*)$/);
    if (!open) continue;
    const close = new RegExp(`^\`{${open[1].length},}\\s*$`);
    let j = i + 1;
    while (j < lines.length && !close.test(lines[j])) j++;
    const label = open[2].trim().split(/\s+/)[1];
    if (label && !Object.hasOwn(blocks, label)) blocks[label] = lines.slice(i + 1, j).join('\n');
    i = j;
  }
  try {
    const meta = JSON.parse(blocks.quiverdb ?? 'null');
    if (meta?.action !== 'add-steps') return null;
    return { meta, steps: JSON.parse(blocks.steps ?? 'null') };
  } catch { return null; }
}
