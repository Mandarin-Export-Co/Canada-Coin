import { state, now } from '../store.js';
import { sendTicket } from '../operations.js';
import { html, toast, explain } from '../ui.js';

export const view = () => html`<form class="card narrow" id="ticket" novalidate><p>Escribe tu consulta. La respuesta llegará a ${state.user.email}.</p>
  <label>Asunto<input name="subject" maxlength="120"></label><label>Mensaje<textarea name="message" rows="6" maxlength="1000"></textarea></label>
  <p class="error" role="alert"></p><button class="primary">Enviar consulta</button></form>`;

export function bind(root) {
  const form = root.querySelector('#ticket');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const err = form.querySelector('.error');
    const subject = form.subject.value.trim(); const message = form.message.value.trim();
    if (!subject || !message) { err.textContent = 'Escribe el asunto y el mensaje.'; return; }
    form.querySelector('button').disabled = true;
    try { await sendTicket({ user: state.user, subject, message, now: now() }); form.reset(); err.textContent = ''; toast('Consulta enviada.'); } catch (x) { err.textContent = explain(x); }
    form.querySelector('button').disabled = false;
  };
}
