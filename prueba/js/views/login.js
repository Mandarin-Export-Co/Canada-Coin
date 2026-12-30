import { login, resetPassword } from '../firebase.js';
import { html, toast, explain } from '../ui.js';

export const view = () => html`<div class="login"><form novalidate>
  <img src="icon.svg" alt="" width="56" height="56"><h1>Canada Coin</h1>
  <p>Entra para ver tus inversiones y retirar tus fondos.</p>
  <label>Correo<input name="email" type="email" autocomplete="username" required></label>
  <label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label>
  <p class="error" role="alert"></p>
  <button class="primary">Entrar</button><button type="button" class="quiet" id="reset">Olvidé mi contraseña</button>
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
    if (!email) { err.textContent = 'Escribe primero tu correo.'; return; }
    try { await resetPassword(email); } catch (x) { if (/network|too-many/.test(x.code)) { err.textContent = explain(x); return; } }
    toast('Si existe una cuenta con ese correo, recibirás un enlace.');
  };
}
