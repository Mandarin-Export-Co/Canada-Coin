import './theme.js';
import { onUser, logout } from './firebase.js';
import { state, start, stop } from './store.js';
import { html, toast, explain, langPicker, date } from './ui.js';
import { t, setLang, getLang } from './i18n.js';
import { icon } from './icons.js';
import { isDark, setTheme } from './theme.js';
import { drawCharts } from './charts.js';
import { alerts, seenAt, markSeen } from './alerts.js';
import * as login from './views/login.js';
import * as summary from './views/summary.js';
import * as investments from './views/investments.js';
import * as credits from './views/credits.js';
import * as withdrawals from './views/withdrawals.js';
import * as activity from './views/activity.js';
import * as statements from './views/statements.js';
import * as tools from './views/tools.js';
import * as support from './views/support.js';
import * as profile from './views/profile.js';
import * as admin from './views/admin.js';

const VIEWS = {
  summary: ['Overview', summary, 'overview'], investments: ['Investments', investments, 'investments'], withdrawals: ['Withdrawals', withdrawals, 'withdrawals'], credits: ['Credits', credits, 'credits'],
  activity: ['Activity', activity, 'activity'], statements: ['Statements', statements, 'statements'], tools: ['Calculators', tools, 'tools'], support: ['Support', support, 'support'], profile: ['Profile', profile, 'profile'],
};
const GROUPS = [['Portfolio', ['summary', 'investments', 'withdrawals', 'credits']], ['Records', ['activity', 'statements', 'tools']], ['Account', ['support', 'profile']]];
const TABS = ['summary', 'investments', 'withdrawals', 'activity'];
const root = document.getElementById('app');
let drawn = '';

const link = (href, name, ic, on, n) => html`<a href="#${href}" ${on ? html`aria-current="page"` : ''}>${icon(ic)}<span>${t(name)}</span>${n ? html`<b>${n}</b>` : ''}</a>`;

function route() {
  const [key, sub] = location.hash.slice(1).split('/');
  if (key === 'admin' && state.isAdmin) return { key, sub: admin.SECTIONS[sub] ? sub : 'overview' };
  return { key: VIEWS[key] ? key : 'summary' };
}

function render() {
  const { key, sub } = route(); const at = `${key}/${sub}/${getLang()}/${state.user?.uid}`;
  // No borra una contraseña a medio escribir cuando llegan datos nuevos.
  if (at === drawn && [...root.querySelectorAll('[data-keep] input[type=password]')].some((i) => i.value)) return;
  drawn = at; draw(key, sub);
  root.querySelectorAll('.lang').forEach((s) => { s.onchange = () => { setLang(s.value); render(); }; });
  drawCharts(root);
}

function draw(key, sub) {
  if (!state.user) { root.innerHTML = login.view(); login.bind(root); return; }
  if (!state.ready) { root.innerHTML = html`<p class="boot">${t('Loading your data…')}</p>`; return; }
  const isAdmin = key === 'admin'; const [title, view] = isAdmin ? [admin.SECTIONS[sub][0], admin] : VIEWS[key];
  const news = alerts(); const unseen = news.filter((a) => a.at > seenAt()).length;
  const counts = isAdmin || state.isAdmin ? admin.counts() : {};
  const visible = (k) => k !== 'credits' || Object.keys(state.credits).length > 0;
  const nav = html`${GROUPS.map(([g, keys]) => html`<p>${t(g)}</p>${keys.filter(visible).map((k) => link(k, VIEWS[k][0], VIEWS[k][2], k === key))}`)}
    ${state.isAdmin && html`<p>${t('Admin')}</p>${Object.entries(admin.SECTIONS).map(([k, [name, , ic]]) => link(`admin/${k}`, name, ic, isAdmin && k === sub, counts[k]))}`}`;
  root.innerHTML = html`<div class="shell"><aside><a class="brand" href="#summary"><img src="icon.svg" alt="">Canada Coin</a><nav aria-label="${t('Sections')}">${nav}</nav></aside>
    <div class="page"><header class="top"><h1>${t(title)}</h1><div class="who">
      <details class="menu"><summary aria-label="${t('Notices')}">${icon('bell')}${unseen > 0 && html`<b>${unseen}</b>`}</summary><div class="pop"><h2>${t('Notices')}</h2>${news.length ? news.slice(0, 8).map((a) => html`<a href="${a.href}" class="${a.tone || ''}"><span>${a.text}</span><small>${date(a.at)}</small></a>`) : html`<p class="meta">${t('Nothing new.')}</p>`}</div></details>
      <button class="iconbtn" id="mode" aria-label="${isDark() ? t('Light mode') : t('Dark mode')}">${icon(isDark() ? 'sun' : 'moon')}</button>${langPicker(true)}
      <details class="menu"><summary class="me" aria-label="${t('Your account')}"><i>${(state.user.name || '?').trim().charAt(0).toUpperCase()}</i></summary><div class="pop"><h2>${state.user.name}</h2><p class="meta">${state.user.email}</p><a href="#profile">${t('Profile and security')}</a><button class="quiet" id="logout">${icon('out')}${t('Sign out')}</button></div></details></div></header>
      <main>${state.error && html`<p class="notice bad">${t(state.error)}</p>`}${view.view(sub)}</main>
      <footer>${t('Canada Coin is not a bank and does not accept new deposits or investments. Here you can check your funds, collect matured investments and withdraw.')}</footer></div>
    <div class="tabs" role="navigation" aria-label="${t('Main sections')}">${TABS.map((k) => link(k, VIEWS[k][0], VIEWS[k][2], k === key))}<details class="menu up"><summary>${icon('more')}<span>${t('More')}</span></summary><nav class="pop" aria-label="${t('More')}">${nav}</nav></details></div></div>`;
  document.title = `${t(title)} – Canada Coin`;
  root.querySelector('#logout').onclick = () => logout().catch((e) => toast(explain(e), true));
  root.querySelector('#mode').onclick = () => { setTheme(isDark() ? 'light' : 'dark'); render(); };
  root.querySelector('.menu').ontoggle = (e) => { if (e.target.open) markSeen(); };
  view.bind?.(root, render, sub);
}

addEventListener('click', (e) => root.querySelectorAll('details.menu[open]').forEach((d) => { if (!d.contains(e.target)) d.open = false; }));
addEventListener('keydown', (e) => { if (e.key === 'Escape') root.querySelectorAll('details.menu[open]').forEach((d) => { d.open = false; }); });
addEventListener('hashchange', () => { document.getElementById('dialog').close(); render(); scrollTo(0, 0); });
let width = innerWidth;
addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; drawCharts(root); } });

// Cierra la sesión tras 15 minutos sin actividad.
let last = Date.now();
['pointerdown', 'keydown', 'scroll'].forEach((e) => addEventListener(e, () => { last = Date.now(); }, { passive: true }));
setInterval(() => {
  if (!state.user) return;
  if (Date.now() - last > 15 * 60000) { document.getElementById('dialog').close(); logout().then(() => toast(t('Session closed after 15 minutes without activity.'))); return; }
  if (state.ready && !document.querySelector('dialog[open], details.menu[open]') && !root.contains(document.activeElement)) render();
}, 60000);
onUser((u) => { last = Date.now(); if (u) start(u, render); else stop(); render(); });
