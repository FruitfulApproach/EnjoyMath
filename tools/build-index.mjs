// A static site cannot list a folder, so this writes the lists the site reads:
//   content/index.json, cd_db/index.json, and cd_db/<shape>/index.json
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { frontMatter } from '../assets/js/format.js';
import { canonicalKey } from '../assets/js/canon.js';
import { validate, fromUrl } from '../assets/js/qjson.js';

// The first diagram on a page illustrates it in the contents.
const pick = (body) => { const diagram = fromUrl(body.match(/<iframe class="quiver-embed"[^>]*>/)?.[0] ?? ''); return diagram ? { diagram } : {}; };
const write = (file, data) => writeFileSync(file, JSON.stringify(data, null, 1) + '\n');

export function buildIndex(root) {
  const walk = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.md') ? [`${dir}/${e.name}`] : []);
  const pages = walk('content').sort().map((path) => {
    const { data, body } = frontMatter(readFileSync(join(root, path), 'utf8'));
    return { path, title: data.title ?? path.split('/').pop().replace(/\.md$/, ''), ...(data.date && { date: data.date }), ...(data.summary && { summary: data.summary }), ...(data.topic && { topic: data.topic }), ...pick(body) };
  });
  write(join(root, 'content/index.json'), pages);

  const shapes = [];
  for (const e of readdirSync(join(root, 'cd_db'), { withFileTypes: true }).filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))) {
    const dir = join(root, 'cd_db', e.name);
    const files = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
    if (!files.length) { if (existsSync(join(dir, 'index.json'))) rmSync(dir, { recursive: true }); continue; }
    for (const f of files) {
      const key = canonicalKey(validate(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
      if (key !== e.name) throw new Error(`cd_db/${e.name}/${f} belongs in cd_db/${key}/`);
    }
    write(join(dir, 'index.json'), files);
    shapes.push({ key: e.name, files });
  }
  write(join(root, 'cd_db/index.json'), shapes);
  return { pages: pages.length, shapes: shapes.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const r = buildIndex(join(dirname(fileURLToPath(import.meta.url)), '..'));
  console.log(`Indexed ${r.pages} pages and ${r.shapes} diagram shapes.`);
}
