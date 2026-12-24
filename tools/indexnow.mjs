// After each publish: tells Bing, DuckDuckGo, Yandex and others (indexnow.org) which pages are new or changed.
// Google does not take part; it reads sitemap.xml, once the site is added in Search Console.
//   node tools/indexnow.mjs key _site    writes the key file, before publishing
//   node tools/indexnow.mjs send _site   sends the addresses, after publishing
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The key only shows that whoever sends the list can also put files on the site. It is public by design. */
export const keyFor = (site) => createHash('sha256').update(`indexnow ${site}`).digest('hex').slice(0, 32);
/** The pages of a sitemap that changed on or after a day (YYYY-MM-DD), and the ones without a date. */
export const recent = (xml, since) => [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)].filter(([, , day]) => !day || day >= since).map(([, at]) => at.replaceAll('&amp;', '&'));

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , what, dir = '_site'] = process.argv, site = process.env.SITE_URL ?? (await import('./proposals.mjs')).siteUrl(process.env.GITHUB_REPOSITORY), key = keyFor(site);
  if (what === 'key') writeFileSync(join(dir, `${key}.txt`), key);
  else {
    const urlList = recent(readFileSync(join(dir, 'sitemap.xml'), 'utf8'), new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10)).slice(0, 10000);
    const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}${key}.txt`, urlList }) });
    console.log(`Sent ${urlList.length} addresses: ${r.status} ${r.statusText}`);
  }
}
