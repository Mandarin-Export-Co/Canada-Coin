import { onUser, logout } from './firebase.js';
import { state, start, stop } from './store.js';
import { html, toast, explain, langPicker } from './ui.js';
import { t, setLang } from './i18n.js';
import * as login from './views/login.js';
import * as summary from './views/summary.js';
import * as investments from './views/investments.js';
import * as withdrawals from './views/withdrawals.js';
import * as activity from './views/activity.js';
import * as support from './views/support.js';
import * as admin from './views/admin.js';

const VIEWS = {
  summary: ['Summary', summary], investments: ['Investments', investments], withdrawals: ['Withdrawals', withdrawals],
  activity: ['Activity', activity], support: ['Support', support], admin: ['Admin', admin],
};
const root = document.getElementById('app');

function render() {
  draw();
  root.querySelector('.lang')?.addEventListener('change', (e) => { setLang(e.target.value); render(); });
}

function draw() {
  if (!state.user) { root.innerHTML = login.view(); login.bind(root); return; }
  if (!state.ready) { root.innerHTML = html`<p class="boot">${t('Loading your data…')}</p>`; return; }
  let key = location.hash.slice(1).split('/')[0];
  if (!VIEWS[key] || (key === 'admin' && !state.isAdmin)) key = 'summary';
  const [title, view] = VIEWS[key];
  const links = Object.entries(VIEWS).filter(([k]) => k !== 'admin' || state.isAdmin);
  root.innerHTML = html`<header class="top"><a class="brand" href="#summary"><img src="icon.svg" alt="">Canada Coin</a>
      <div class="who"><span>${state.user.name}</span>${langPicker()}<button class="quiet" id="logout">${t('Sign out')}</button></div></header>
    <nav aria-label="${t('Sections')}">${links.map(([k, [name]]) => html`<a href="#${k}" ${k === key ? html`aria-current="page"` : ''}>${t(name)}</a>`)}</nav>
    <main><h1>${t(title)}</h1>${state.error && html`<p class="notice bad">${t(state.error)}</p>`}${view.view()}</main>
    <footer>${t('Canada Coin is not a bank and does not accept new deposits or investments. Here you can check your funds, collect matured investments and withdraw.')}</footer>`;
  document.title = `${t(title)} · Canada Coin`;
  root.querySelector('#logout').onclick = () => logout().catch((e) => toast(explain(e), true));
  view.bind?.(root, render);
}

addEventListener('hashchange', () => { render(); scrollTo(0, 0); });
onUser((u) => { if (u) start(u, render); else stop(); render(); });
setInterval(() => { if (state.ready && !document.querySelector('dialog[open]') && !root.contains(document.activeElement)) render(); }, 60000);
