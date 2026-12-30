import { login, resetPassword } from '../firebase.js';
import { html, toast, explain, langPicker } from '../ui.js';
import { t } from '../i18n.js';

export const view = () => html`<div class="login"><form novalidate>
  <img src="icon.svg" alt="" width="56" height="56"><h1>Canada Coin</h1>
  <p>${t('Sign in to see your investments and withdraw your funds.')}</p>
  <label>${t('Email')}<input name="email" type="email" autocomplete="username" required></label>
  <label>${t('Password')}<input name="password" type="password" autocomplete="current-password" required></label>
  <p class="error" role="alert"></p>
  <button class="primary">${t('Sign in')}</button><button type="button" class="quiet" id="reset">${t('Forgot my password')}</button>${langPicker()}
</form></div>`;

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
