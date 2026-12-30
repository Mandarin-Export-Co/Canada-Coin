import { state, now } from '../store.js';
import { sendTicket } from '../operations.js';
import { html, toast, explain } from '../ui.js';
import { t } from '../i18n.js';

export const view = () => html`<form class="card narrow" id="ticket" novalidate><p>${t('Write your question. We will reply to {email}.', { email: state.user.email })}</p>
  <label>${t('Subject')}<input name="subject" maxlength="120"></label><label>${t('Message')}<textarea name="message" rows="6" maxlength="1000"></textarea></label>
  <p class="error" role="alert"></p><button class="primary">${t('Send question')}</button></form>`;

export function bind(root) {
  const form = root.querySelector('#ticket');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const err = form.querySelector('.error');
    const subject = form.subject.value.trim(); const message = form.message.value.trim();
    if (!subject || !message) { err.textContent = t('Enter the subject and the message.'); return; }
    form.querySelector('button').disabled = true;
    try { await sendTicket({ user: state.user, subject, message, now: now() }); form.reset(); err.textContent = ''; toast(t('Question sent.')); } catch (x) { err.textContent = explain(x); }
    form.querySelector('button').disabled = false;
  };
}
