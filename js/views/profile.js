import { state } from '../store.js';
import { changePassword } from '../firebase.js';
import { html, badge, date, toast, explain, langPicker } from '../ui.js';
import { t } from '../i18n.js';
import { themeChoice, setTheme } from '../theme.js';

export function view() {
  const u = state.profile || {}; const k = u.kycData || {};
  const s = { verified: ['approved', 'Verified'], rejected: ['rejected', 'Rejected'] }[u.kycStatus] || ['pending', 'Not verified'];
  return html`<div class="grid"><section class="panel"><h2>${t('Personal details')}</h2><dl class="rows">${[['Name', state.user.name], ['Email', state.user.email], ['Phone', u.phone], ['Country', u.country], ['Customer since', u.createdAt && date(u.createdAt)]].map(([label, x]) => html`<div><dt>${t(label)}</dt><dd>${x || '–'}</dd></div>`)}</dl><p class="meta">${t('To change these details, write to support.')} <a href="#support">${t('Support')}</a></p></section>
    <section class="panel"><header><h2>${t('Identity')}</h2>${badge(s[0], t(s[1]))}</header>${k.comments && u.kycStatus === 'rejected' && html`<p>${t('Reason: {reason}', { reason: k.comments })}</p>`}<p class="meta">${u.kycStatus === 'verified' ? t('Your identity has been checked.') : t('Write to support to find out which documents are missing.')}</p>
      <h2>${t('Preferences')}</h2><label>${t('Language')}${langPicker()}</label><label>${t('Appearance')}<select id="theme">${[['system', 'Same as the device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => html`<option value="${v}" ${v === themeChoice() ? html`selected` : ''}>${t(l)}</option>`)}</select></label></section>
    <form class="panel" id="password" data-keep novalidate><h2>${t('Change password')}</h2><input type="text" autocomplete="username" value="${state.user.email}" hidden>
      <label>${t('Current password')}<input type="password" name="old" autocomplete="current-password"></label><label>${t('New password')}<input type="password" name="next" autocomplete="new-password"></label><label>${t('Repeat the new password')}<input type="password" name="again" autocomplete="new-password"></label>
      <p class="error" role="alert"></p><button class="primary">${t('Change password')}</button><p class="meta">${t('For your security, the session closes after 15 minutes without activity.')}</p></form></div>`;
}
export function bind(root) {
  root.querySelector('#theme').onchange = (e) => setTheme(e.target.value);
  const form = root.querySelector('#password');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const err = form.querySelector('.error'); const [old, next, again] = [form.old.value, form.next.value, form.again.value];
    err.textContent = !old ? t('Enter your current password.') : next.length < 10 ? t('The new password needs at least 10 characters.') : next !== again ? t('The new passwords do not match.') : '';
    if (err.textContent) return;
    const b = form.querySelector('button'); b.disabled = true;
    try { await changePassword(old, next); form.reset(); toast(t('Password changed.')); } catch (x) { err.textContent = explain(x); }
    b.disabled = false;
  };
}
