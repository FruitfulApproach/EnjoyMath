// Talks to GitHub for the reader, out of sight. They sign in once in this browser; from then on their changes are posted under their own name.
// Signing in goes through a GitHub App that may do one thing, write issues in this repository. GitHub hands out the key only to someone
// who knows the app's secret, which a public page can't hold, so worker/ does that one exchange. The owner can also connect with a token.
import config from '../../config.js';
import { BASE } from './base.js';

const KEY = 'quiverdc.github', TRIP = 'quiverdc.signin';
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const put = (k, v) => { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); };
const alone = (name, work) => (navigator.locks ? navigator.locks.request(name, work) : work());
const { clientId = '', exchange = '' } = config.github ?? {};

/** Can readers sign in on this site? */
export const canSignIn = !!(clientId && exchange);
export const account = () => get(KEY);
const tell = () => window.dispatchEvent(new Event('quiverdc:account'));
window.addEventListener('storage', (e) => { if (e.key === KEY) tell(); });
export function signOut() { put(KEY, null); tell(); }

/** ok: false with a reason a person can read. again: worth another try by itself. */
export class GitHubError extends Error { constructor(message, { status = 0, again = false } = {}) { super(message); this.status = status; this.again = again; } }

async function trade(what) {
  let r;
  try { r = await fetch(exchange, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(what) }); } catch { throw new GitHubError('The sign-in service can’t be reached.', { again: true }); }
  if (r.status >= 500) throw new GitHubError('The sign-in service is not working right now.', { again: true });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.token) throw new GitHubError('GitHub did not accept the sign-in.', { status: 401 });
  return { token: d.token, ...(d.expires && { until: Date.now() + d.expires * 1000 }), ...(d.refresh && { refresh: d.refresh }) };
}
/** The key, renewed when it has run out. A renewal works once, so tabs take turns. */
async function key() {
  const old = account();
  if (!old) return null;
  if (!old.until || Date.now() < old.until - 6e4) return old.token;
  return alone('quiverdc.renew', async () => {
    const a = account();
    if (!a) return null;
    if (!a.until || Date.now() < a.until - 6e4) return a.token;
    try { if (!a.refresh) throw new GitHubError('', { status: 401 }); const next = { ...a, ...await trade({ refresh: a.refresh }) }; put(KEY, next); return next.token; } catch (e) { if (e.status === 401) { signOut(); return null; } throw e; }
  });
}

/** One question to GitHub. Without an account only reading works. */
async function ask(method, path, data, token) {
  let r;
  try { r = await fetch(`https://api.github.com${path}`, { method, cache: 'no-store', headers: { accept: 'application/vnd.github+json', ...(token && { authorization: `Bearer ${token}` }) }, ...(data && { body: JSON.stringify(data) }) }); } catch { throw new GitHubError('No connection.', { again: true }); }
  if (r.ok) return r.json();
  const why = (await r.json().catch(() => ({}))).message ?? '', limited = r.status === 429 || (r.status === 403 && /rate limit|abuse|wait/i.test(why));
  throw new GitHubError(why || `GitHub answered ${r.status}.`, { status: r.status, again: limited || r.status >= 500 });
}
export async function api(method, path, data) {
  const token = await key();
  if (!token && method !== 'GET') throw new GitHubError('Not signed in.', { status: 401 });
  try { return await ask(method, path, data, token); } catch (e) {
    if (e.status === 401 && token) signOut();
    throw e;
  }
}

/* ---- signing in ---- */
const text64 = (bytes) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const random = () => text64(crypto.getRandomValues(new Uint8Array(32)));
/** Opens GitHub's sign-in in a small window. Call it from a click. */
export async function signIn() {
  const w = window.open('', 'quiverdc-sign-in', 'popup,width=560,height=720'), state = random(), verifier = random();
  const challenge = text64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  put(TRIP, { state, verifier, popup: !!w, back: location.pathname + location.search + location.hash, at: Date.now() });
  const to = `https://github.com/login/oauth/authorize?${new URLSearchParams({ client_id: clientId, redirect_uri: location.origin + BASE, state, code_challenge: challenge, code_challenge_method: 'S256' })}`;
  if (w) w.location.href = to; else location.href = to;
}
/** On the page GitHub returns to. True if this window was opened only for signing in. */
export async function finishSignIn() {
  const q = new URLSearchParams(location.search), state = q.get('state'), code = q.get('code');
  if (!state || !(code || q.get('error'))) return false;
  const trip = get(TRIP), ours = trip?.state === state && Date.now() - trip.at < 36e5;
  history.replaceState(null, '', ours && !trip.popup && trip.back.startsWith(BASE) ? trip.back : BASE);
  if (!ours) return false;
  put(TRIP, null);
  if (code) try {
    const got = await trade({ code, verifier: trip.verifier }), { login } = await ask('GET', '/user', null, got.token);
    put(KEY, { ...got, login, by: 'app' });
  } catch (e) { console.warn('Signing in failed.', e); if (trip.popup) return e.message; }
  if (trip.popup) window.close();
  return trip.popup;
}
/** For the owner: a token of their own, which stays in this browser. */
export async function useToken(token) {
  const { login } = await ask('GET', '/user', null, token);
  put(KEY, { token, login, by: 'token' }); tell();
}
