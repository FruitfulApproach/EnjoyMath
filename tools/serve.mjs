// Local preview: node tools/serve.mjs, then open http://localhost:8000/HomeyMath/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, normalize, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildIndex, snapshot } from './build-index.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
buildIndex(root);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/markdown' };
const port = Number(process.env.PORT ?? 8000);
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith('/HomeyMath/')) return res.writeHead(302, { location: '/HomeyMath/' }).end();
  const rel = normalize(path.slice('/HomeyMath/'.length));
  if (rel === 'source.json') return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(Object.fromEntries(snapshot(root))));
  const file = join(root, rel === '.' || rel.endsWith(sep) ? join(rel, 'index.html') : rel);
  if (!file.startsWith(root)) return res.writeHead(404).end();
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': `${types[extname(file)] ?? 'application/octet-stream'}; charset=utf-8` }).end(data);
  }
  catch {
    if (extname(file) && !file.endsWith('index.html')) return res.writeHead(404).end('Not found');
    // The app finds the page from the address. As on the published site, a base makes its files load from any depth.
    const page = (await readFile(join(root, 'index.html'), 'utf8')).replace('<head>', '<head>\n  <base href="/HomeyMath/">');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(page);
  }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/HomeyMath/`));
