import { BASE, initSettings } from './base.js';
import { initTheme } from './theme.js';
import { finishSignIn } from './github.js';
import { pathOf, urlOf } from './db/store.js';
import { openDatabase } from './db/page.js';
import { initToolbar } from './db/toolbar.js';
import { initAccount } from './account.js';

initTheme();
initSettings();
initAccount(document.getElementById('set-account'));
const popup = await finishSignIn();
if (popup !== true) {
  // The site's own address is the empty diagram, and an address under db/, as they used to be, becomes the one it is now.
  if (location.pathname !== urlOf(pathOf(location.pathname) ?? '')) history.replaceState(null, '', urlOf(pathOf(location.pathname) ?? ''));
  document.querySelector('.navbar-brand').setAttribute('href', `${BASE}prover/`);
  openDatabase(document.getElementById('main'));
  initToolbar(document.getElementById('toolbar'), document.getElementById('set-drawing'));
}
