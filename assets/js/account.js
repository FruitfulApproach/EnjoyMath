// The GitHub part of the settings menu. Connected, saving happens out of sight; otherwise GitHub opens in a tab.
import { h, repoUrl } from './base.js';
import { account, canSignIn, signIn, signOut, useToken } from './github.js';

export function initAccount(box) {
  const draw = () => {
    const a = account();
    if (a) return box.replaceChildren(h('p', { className: 'mb-2' }, 'Connected to GitHub as ', h('b', { textContent: a.login }), '. Saving happens in the background.'), h('button', { type: 'button', className: 'btn btn-sm btn-outline-secondary', textContent: 'Disconnect', onclick: () => { signOut(); draw(); } }));
    if (canSignIn) return box.replaceChildren(h('p', { className: 'quiet mb-2', textContent: 'Sign in so that saving happens in the background.' }), h('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: 'Sign in with GitHub', onclick: () => signIn() }));
    const field = h('input', { type: 'password', className: 'form-control form-control-sm', placeholder: 'GitHub token', autocomplete: 'off', ariaLabel: 'GitHub token' }), note = h('p', { className: 'quiet', role: 'status' });
    const go = async () => {
      if (!field.value.trim()) return;
      note.textContent = 'Checking…';
      try { await useToken(field.value.trim()); draw(); } catch { note.textContent = 'GitHub did not accept that token.'; }
    };
    field.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    box.replaceChildren(
      h('p', { className: 'quiet mb-2' }, 'To save in the background, connect a GitHub token that may write issues in ', h('a', { href: repoUrl, textContent: 'this repository', target: '_blank', rel: 'noopener' }), '. It stays in this browser.'),
      h('div', { className: 'd-flex gap-2' }, field, h('button', { type: 'button', className: 'btn btn-sm btn-primary', textContent: 'Connect', onclick: go })), note);
  };
  window.addEventListener('quiverdc:account', draw);
  draw();
}
