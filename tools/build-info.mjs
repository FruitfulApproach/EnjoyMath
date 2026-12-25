// Two files that let an open page keep up with the site: node tools/build-info.mjs _site
//   build.json   the number of this build, and what was published lately
//   source.json  everything the site is made of, so a browser can show a change before it is published
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { labelOf, PROPOSAL_ID } from '../assets/js/format.js';
import { routeOf } from '../assets/js/plan.js';
import { SOURCES } from '../assets/js/site.js';
import { snapshot } from './build-index.mjs';

/** Files a commit changed -> what to say about it: {title, route}, or nothing if no content changed. */
export function about(files, paths) {
  const main = [...new Set(paths.filter((p) => SOURCES.test(p) && p !== 'bib_db.json').map((p) => p.replace(/\.meta\.json$/, '.json')))].filter((p) => files.has(p));
  // A tag that came along with something else is not the news.
  const first = main.find((p) => !p.startsWith('tag_db/')) ?? main[0];
  return first ? { title: labelOf(files, first) + (main.length > 2 ? `, and ${main.length - 1} more` : ''), route: routeOf(first) } : {};
}
/** The latest commits, newest first: [{commit, id?, title?, route?}]. */
export function changes(root, files, most = 50) {
  const log = execFileSync('git', ['log', `-${most}`, '--no-merges', '--name-only', '--format=%x1e%H%x1f%B%x1f'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 });
  return log.split('\x1e').slice(1).map((entry) => {
    const [commit, message, names] = entry.split('\x1f'), id = message.match(/^Proposal-Id: (\S+)$/m)?.[1];
    return { commit, ...(PROPOSAL_ID.test(id ?? '') && { id }), ...about(files, names.trim().split('\n')) };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..'), dir = process.argv[2] ?? '_site', files = snapshot(root), { GITHUB_RUN_NUMBER: run = '0', GITHUB_RUN_ATTEMPT: attempt = '1' } = process.env;
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), build = `${run}.${attempt}`;
  writeFileSync(join(dir, 'build.json'), JSON.stringify({ build, commit, changes: changes(root, files) }));
  writeFileSync(join(dir, 'source.json'), JSON.stringify(Object.fromEntries(files)));
  // The pages say which build they belong to. tools/prerender.mjs copies this from index.html to all of them.
  const page = join(dir, 'index.html'), html = readFileSync(page, 'utf8'), next = html.replace(/<meta name="quiverdc-build" content="[^"]*">/, `<meta name="quiverdc-build" content="${build} ${commit}">`);
  if (next === html) throw new Error('index.html has no quiverdc-build');
  writeFileSync(page, next);
  console.log(`Build ${build}: ${files.size} files.`);
}
