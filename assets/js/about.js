// What a remark is about: "about: rule_db/x.json@2" in its front matter. Shared with the workflow.
//   a file, and after "@" a step or diagram by its number, or a statement of a page by its key. Several are separated by commas.
const FILE = /^(?:rule_db\/[a-z0-9-]+\.json|chase_db\/[a-z0-9-]+\/[a-z0-9-]+\.json|(?:cat|fct|adj)_db\/[a-z0-9-]+\.json|cd_db\/[\w.-]+\/[a-z0-9-]+\.json|content\/(?:reference|remarks)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md)$/;

/** [{path, at}]. Throws on anything else. */
export function parseAbout(text) {
  const list = String(text ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  if (list.length > 10) throw new Error('A remark can be about ten things at most.');
  return list.map((x) => {
    const [path, at = null, more] = x.split('@'), number = /^(chase|rule)_db/.test(path) ? /^[1-9]\d?$/ : /^content\//.test(path) ? /^[0-9a-f]{12}$/ : /^(?!)/;
    if (!FILE.test(path) || /\/index\.json$/.test(path) || path.includes('..') || more !== undefined || (at !== null && !number.test(at))) throw new Error(`“${x.slice(0, 80)}” is not a place on the site.`);
    return { path, at };
  });
}
export const aboutText = ({ path, at }) => (at ? `${path}@${at}` : path);
