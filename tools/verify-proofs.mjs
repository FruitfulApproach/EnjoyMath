// Checks every proof in proof_db/ with mm0-c. Usage: node tools/verify-proofs.mjs [path to mm0-c]
// Without a path, the WebAssembly build in assets/wasm is used.
import { readFileSync, writeFileSync, readdirSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { derive } from '../assets/js/proof/session.js';
import { validateModel } from '../assets/js/proof/saved.js';
import { specification, mmb, mm1, foundations } from '../assets/js/proof/mm0.js';
import { check } from '../assets/js/proof/verify.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), native = process.argv[2];
const read = (p) => readFileSync(join(root, p), 'utf8').replace(/\r\n?/g, '\n');
let bad = 0;
const wrong = (why) => { console.error(why); bad++; };
if (read('mm0/quiverdc.mm0') !== foundations()) wrong('mm0/quiverdc.mm0 is not what assets/js/proof/mm0.js says the axioms are.');
const scratch = mkdtempSync(join(tmpdir(), 'mmb-'));
const files = readdirSync(join(root, 'proof_db')).filter((f) => f.endsWith('.json') && f !== 'index.json');
for (const f of files) {
  const slug = f.slice(0, -5), { theorem } = derive(validateModel(JSON.parse(read(`proof_db/${f}`))));
  if (!theorem) { wrong(`${slug}: proves nothing`); continue; }
  const spec = read(`proof_db/${slug}.mm0`);
  if (spec !== specification(theorem) || read(`proof_db/${slug}.mm1`) !== mm1(theorem)) { wrong(`${slug}: the .mm0 or .mm1 file does not match the .json`); continue; }
  let ok;
  if (native) {
    const file = join(scratch, `${slug}.mmb`);
    writeFileSync(file, mmb(theorem));
    try { execFileSync(native, [file], { input: spec, stdio: ['pipe', 'ignore', 'inherit'] }); ok = true; } catch { ok = false; }
  } else ok = await check(spec, mmb(theorem), readFileSync(join(root, 'assets/wasm/mm0-c.wasm')));
  if (!ok) wrong(`${slug}: mm0-c does not accept the proof`);
}
console.log(`${files.length - bad} of ${files.length} proofs verified.`);
process.exit(bad ? 1 : 0);
