import { login, resetPassword } from '../firebase.js';
import { html, toast, explain, langPicker } from '../ui.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';

export const view = () => html`<div class="login"><form novalidate><div class="brand"><img src="icon.svg" alt="">Canada Coin</div>
  <h1>${t('Sign in')}</h1><p>${t('Sign in to see your investments and withdraw your funds.')}</p>
  <label>${t('Email')}<input name="email" type="email" autocomplete="username" required></label>
  <label>${t('Password')}<input name="password" type="password" autocomplete="current-password" required></label>
  <p class="error" role="alert"></p>
  <button class="primary">${t('Sign in')}</button><button type="button" class="quiet" id="reset">${t('Forgot my password')}</button>${langPicker()}</form>
  <section class="aside"><h2>${t('Everything about your money in one place')}</h2><ul class="plain">${[['investments', 'Follow each investment until it matures.'], ['withdrawals', 'Collect, withdraw and see the status of each request.'], ['statements', 'Download statements for any period.'], ['chat', 'Talk to support from your account.']].map(([i, x]) => html`<li>${icon(i)}${t(x)}</li>`)}</ul>
    <p>${t('Canada Coin is not a bank and does not accept new deposits or investments. Here you can check your funds, collect matured investments and withdraw.')}</p></section></div>`;

export function bind(root) {
  const form = root.querySelector('form');
  const err = form.querySelector('.error');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.primary');
    btn.disabled = true; err.textContent = '';
    try { await login(form.email.value.trim(), form.password.value); } catch (x) { err.textContent = explain(x); btn.disabled = false; }
  };
  root.querySelector('#reset').onclick = async () => {
    const email = form.email.value.trim();
    if (!email) { err.textContent = t('Enter your email first.'); return; }
    try { await resetPassword(email); } catch (x) { if (/network|too-many/.test(x.code)) { err.textContent = explain(x); return; } }
    toast(t('If an account exists for that email, you will receive a link.'));
  };
}
