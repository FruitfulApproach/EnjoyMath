// The trie on disk. Usage:
//   node tools/db.mjs check   every node is the canonical form of its model, and every theorem passes the MM0 verifier
//   node tools/db.mjs init    writes db_root/node.json, the empty diagram, if there is no database yet
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ROOT, checkTrie, emptyTrie } from '../assets/js/db/trie.js';
import { verify } from '../assets/js/proof/verify.js';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
/** db_root as a Map of path -> text. */
export function snapshot(root = here) {
  const files = new Map();
  const walk = (dir) => { for (const e of readdirSync(join(root, dir), { withFileTypes: true })) { const path = `${dir}/${e.name}`; if (e.isDirectory()) walk(path); else if (e.isFile()) files.set(path, readFileSync(join(root, path), 'utf8').replace(/\r\n?/g, '\n')); } };
  if (existsSync(join(root, ROOT))) walk(ROOT);
  return files;
}
export function apply(root, changes) {
  for (const { path, after } of changes) {
    const f = join(root, path);
    if (after === null) rmSync(f); else { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, after); }
  }
}
/** [{path, why}] for everything wrong, the proofs the verifier refuses included. */
export async function check(files) {
  const { errors, proofs, count } = checkTrie(files), wasm = readFileSync(join(here, 'assets/wasm/mm0-c.wasm'));
  for (const { path, theorem } of proofs) if (!await verify(theorem, wasm)) errors.push({ path, why: 'the MM0 verifier does not accept its proof' });
  return { errors, count, proofs: proofs.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (process.argv[2] === 'init') {
    if (snapshot().size) console.log('There is a database already.'); else { apply(here, [...emptyTrie()].map(([path, after]) => ({ path, after }))); console.log(`Wrote ${ROOT}/node.json.`); }
  } else {
    const { errors, count, proofs } = await check(snapshot());
    for (const e of errors) console.error(`${e.path || ROOT}: ${e.why}`);
    console.log(`${count} nodes, ${proofs} with a proof checked by MM0, ${errors.length} wrong.`);
    if (errors.length) process.exit(1);
  }
}
