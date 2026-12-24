import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const env = { SITE: 'https://me.github.io/HomeyMath/', CLIENT_ID: 'id', CLIENT_SECRET: 'secret' };
const ask = (body, origin = 'https://me.github.io', method = 'POST') => worker.fetch(new Request('https://w.dev/', { method, headers: { origin }, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) }), env);

test('the sign-in worker exchanges codes for this site only, and never shows the secret', async () => {
  const real = globalThis.fetch, seen = [];
  let reply = { access_token: 'ghu_1', expires_in: 28800, refresh_token: 'ghr_1' };
  globalThis.fetch = async (url, o) => { seen.push([url, JSON.parse(o.body)]); return Response.json(reply); };
  try {
    assert.equal((await ask({ code: 'c', verifier: 'v' }, 'https://evil.example')).status, 403);
    for (const bad of ['no', {}, { code: 'c' }, { refresh: 5 }, { code: 'x'.repeat(600), verifier: 'v' }]) assert.equal((await ask(bad)).status, 400);
    assert.equal(seen.length, 0);
    const r = await ask({ code: 'c', verifier: 'v', client_id: 'other' });
    assert.equal(r.headers.get('access-control-allow-origin'), 'https://me.github.io');
    assert.deepEqual(await r.json(), { token: 'ghu_1', expires: 28800, refresh: 'ghr_1' });
    assert.deepEqual(seen[0][1], { client_id: 'id', client_secret: 'secret', code: 'c', code_verifier: 'v', redirect_uri: env.SITE });
    await ask({ refresh: 'ghr_1' }); assert.equal(seen[1][1].grant_type, 'refresh_token');
    reply = { error: 'bad_verification_code' }; const no = await ask({ code: 'c', verifier: 'v' }); assert.equal(no.status, 400); assert.ok(!(await no.text()).includes('secret'));
    assert.equal((await ask('', 'https://me.github.io', 'OPTIONS')).status, 204);
  } finally { globalThis.fetch = real; }
});
