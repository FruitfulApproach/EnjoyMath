// Local preview: node tools/serve.mjs, then open http://localhost:8000/QuiverDB/
// An address under db/ that is no file gets the app, as 404.html does on GitHub Pages.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), BASE = '/QuiverDB/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.mm0': 'text/plain' };
const port = Number(process.env.PORT ?? 8000);
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(BASE)) { res.writeHead(302, { location: BASE }).end(); return; }
  const rel = normalize(path.slice(BASE.length)), file = join(root, rel);
  if (rel.startsWith('..') || !file.startsWith(root + sep) && file !== root) { res.writeHead(403).end(); return; }
  const send = async (f, status = 200) => { const body = await readFile(f); res.writeHead(status, { 'content-type': types[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body); };
  try { await send(extname(file) ? file : join(file, 'index.html')); } catch {
    if (extname(file)) res.writeHead(404).end('Not found'); else await send(join(root, 'index.html'), /^(prover|db)/.test(rel) ? 200 : 404);
  }
}).listen(port, () => console.log(`http://localhost:${port}${BASE}`));
