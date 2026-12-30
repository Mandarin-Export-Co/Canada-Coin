import { state, now } from '../store.js';
import { openRoom, sendMessage } from '../operations.js';
import { html, list, toast, explain, bubbles, badge } from '../ui.js';
import { t } from '../i18n.js';

const drafts = {};
const rooms = () => list(state.rooms).sort((a, b) => (b.lastActivity || b.createdAt || 0) - (a.lastActivity || a.createdAt || 0));

export const view = () => html`${rooms().map((r) => html`<section class="panel narrow"><header><h2>${r.subject || t('Conversation')}</h2>${r.status === 'closed' && badge('completed', t('Closed'))}</header>${bubbles(r, 'user')}
    ${r.status !== 'closed' && html`<form data-reply="${r.id}"><label>${t('Reply')}<textarea name="text" rows="2" maxlength="1000">${drafts[r.id]}</textarea></label><p class="error" role="alert"></p><button class="primary">${t('Send')}</button></form>`}</section>`)}
  <form class="panel narrow" id="ticket" novalidate><h2>${t('New question')}</h2><p>${t('The answer will appear on this page.')}</p>
  <label>${t('Subject')}<input name="subject" maxlength="120" value="${drafts.subject}"></label><label>${t('Message')}<textarea name="message" rows="5" maxlength="1000">${drafts.message}</textarea></label>
  <p class="error" role="alert"></p><button class="primary">${t('Send question')}</button></form>`;

export function bind(root) {
  root.querySelectorAll('.bubbles').forEach((b) => { b.scrollTop = b.scrollHeight; });
  const send = async (form, keys, action, done) => {
    const saved = keys.map((k) => drafts[k]);
    const button = form.querySelector('button');
    button.disabled = true;
    keys.forEach((k) => { delete drafts[k]; });
    try { await action(); form.reset(); form.querySelector('.error').textContent = ''; toast(done); } catch (x) {
      keys.forEach((k, i) => { drafts[k] = saved[i]; }); form.querySelector('.error').textContent = explain(x);
    }
    button.disabled = false;
  };
  root.querySelectorAll('[data-reply]').forEach((form) => {
    const id = form.dataset.reply;
    form.text.oninput = () => { drafts[id] = form.text.value; };
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = form.text.value.trim();
      if (text) send(form, [id], () => sendMessage({ roomId: id, user: state.user, role: 'user', text, now: now() }), t('Message sent.'));
    };
  });
  const form = root.querySelector('#ticket');
  ['subject', 'message'].forEach((k) => { form[k].oninput = () => { drafts[k] = form[k].value; }; });
  form.onsubmit = (e) => {
    e.preventDefault();
    const subject = form.subject.value.trim(); const message = form.message.value.trim();
    if (!subject || !message) { form.querySelector('.error').textContent = t('Enter the subject and the message.'); return; }
    send(form, ['subject', 'message'], () => openRoom({ user: state.user, subject, message, now: now() }), t('Question sent.'));
  };
}
