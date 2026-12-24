// Reading and writing Quiver's own JSON format, and the q.uiver.app embed code.
export const QUIVER_URL = 'https://q.uiver.app/';

export const encode = (q) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(q))));
export const decode = (b64) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));

/** Diagram out of any Quiver URL or embed code, or null. */
export function fromUrl(url) {
  const m = url.match(/[#?&]q=([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try { return validate(decode(m[1])); } catch { return null; }
}

/** Quiver's own Export > HTML, plus attributes for the badges and the name. */
export function embedCode(q, { commutes = true, category = 'any', name = '' } = {}) {
  const label = name && ` data-name="${name.replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c])}"`;
  const url = `${QUIVER_URL}#q=${encode(q)}`;
  const xs = q.slice(2, 2 + q[1]);
  const span = (i) => Math.max(...xs.map((v) => v[i])) + 1;
  const [w, h] = [span(0) * 160 + 40, span(1) * 128 + 48];
  return `<!-- ${url} -->\n<iframe class="quiver-embed" data-commutes="${commutes}" data-category="${category}"${label} src="${url}&embed" width="${w}" height="${h}" style="border-radius: 8px; border: none;"></iframe>`;
}

/** A diagram and its image under a functor, side by side. They share one line so they stay one block. */
export function pairCode(q, meta, img, imgMeta, functor) {
  const second = embedCode(img, imgMeta).split('\n')[1].replace('<iframe class="quiver-embed"', `<iframe class="quiver-embed" data-functor="${functor}"`);
  return embedCode(q, meta) + second;
}

/** Throws unless q is a sane Quiver diagram. Used before anything is stored. */
export function validate(q) {
  const ok = (c, why) => { if (!c) throw new Error(`Not a Quiver diagram: ${why}`); };
  ok(Array.isArray(q) && q[0] === 0, 'unknown version');
  const n = q[1], cells = q.slice(2);
  ok(Number.isInteger(n) && n > 0 && n <= cells.length, 'no objects');
  ok(cells.length <= 400, 'more than 400 cells');
  cells.forEach((c, i) => {
    ok(Array.isArray(c) && c.length >= 2 && c.length <= 6, `cell ${i}`);
    ok([c[0], c[1]].every((x) => Number.isInteger(x) && x >= 0), `cell ${i}`);
    ok(c[2] === undefined || typeof c[2] === 'string', `label of cell ${i}`);
    if (i >= n) ok(c[0] < i && c[1] < i, `arrow ${i} points nowhere`);
  });
  return q;
}
