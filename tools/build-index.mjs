// Writes the lists the site reads (see assets/js/site.js) into its folders.
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCES, indexes } from '../assets/js/site.js';

/** Everything the site is made of, besides its code: Map of path -> text. Links are left out. */
export function snapshot(root) {
  const files = new Map();
  const walk = (dir) => { if (existsSync(join(root, dir))) for (const e of readdirSync(join(root, dir), { withFileTypes: true })) { const path = `${dir}/${e.name}`; if (e.isDirectory()) walk(path); else if (e.isFile() && SOURCES.test(path)) files.set(path, readFileSync(join(root, path), 'utf8').replace(/\r\n?/g, '\n')); } };
  ['content', 'cat_db', 'cd_db', 'fct_db', 'adj_db', 'rule_db', 'chase_db', 'tag_db', 'proof_db'].forEach(walk);
  if (existsSync(join(root, 'bib_db.json'))) files.set('bib_db.json', readFileSync(join(root, 'bib_db.json'), 'utf8'));
  return files;
}

export function buildIndex(root) {
  const { lists, ...counts } = indexes(snapshot(root));
  // A shape whose last diagram is gone leaves only its list behind.
  for (const e of readdirSync(join(root, 'cd_db'), { withFileTypes: true })) if (e.isDirectory() && !lists.has(`cd_db/${e.name}/index.json`)) rmSync(join(root, 'cd_db', e.name), { recursive: true });
  for (const [path, text] of lists) { mkdirSync(dirname(join(root, path)), { recursive: true }); writeFileSync(join(root, path), text); }
  return counts;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = buildIndex(join(dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(`Indexed ${r.pages} pages, ${r.shapes} diagram shapes, ${r.categories} categories, ${r.functors} functors, ${r.rules} rules and ${r.chases} diagram chases.`);
}
