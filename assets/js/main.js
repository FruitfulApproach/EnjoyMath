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
  // The site's own address is the empty diagram.
  if (pathOf(location.pathname) === null) history.replaceState(null, '', urlOf(''));
  document.querySelector('.navbar-brand').setAttribute('href', `${BASE}db/`);
  openDatabase(document.getElementById('main'));
  initToolbar(document.getElementById('toolbar'), document.getElementById('set-drawing'));
}
