// Finishes signing in with GitHub for the site. It knows the app's secret, which a public page can't keep, and nothing else:
// it stores nothing, and answers only the site named in wrangler.toml. See “Sending changes without leaving the site” in README.md.
export default {
  async fetch(request, env) {
    const site = new URL(env.SITE), cors = { 'access-control-allow-origin': site.origin, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', vary: 'origin' };
    const answer = (status, data) => new Response(data ? JSON.stringify(data) : null, { status, headers: { ...cors, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    if (request.headers.get('origin') !== site.origin) return answer(403, { error: 'wrong site' });
    if (request.method === 'OPTIONS') return answer(204);
    if (request.method !== 'POST') return answer(405, { error: 'POST only' });
    let ask; try { ask = JSON.parse((await request.text()).slice(0, 2000)); } catch { return answer(400, { error: 'not JSON' }); }
    const text = (x) => typeof x === 'string' && x.length > 0 && x.length < 500;
    const what = text(ask?.code) && text(ask.verifier) ? { code: ask.code, code_verifier: ask.verifier, redirect_uri: env.SITE } : text(ask?.refresh) ? { grant_type: 'refresh_token', refresh_token: ask.refresh } : null;
    if (!what) return answer(400, { error: 'nothing to exchange' });
    let r, d;
    try {
      r = await fetch('https://github.com/login/oauth/access_token', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' }, body: JSON.stringify({ client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET, ...what }) });
      d = await r.json();
    } catch { return answer(502, { error: 'GitHub did not answer' }); }
    if (r.status >= 500) return answer(502, { error: 'GitHub did not answer' });
    if (!d.access_token) return answer(400, { error: String(d.error ?? 'refused') });
    return answer(200, { token: d.access_token, expires: d.expires_in, refresh: d.refresh_token });
  },
};
