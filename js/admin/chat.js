import { state, now } from '../store.js';
import { sendMessage, closeRoom, markRead } from '../operations.js';
import { html, date, badge, empty, toast, explain, bubbles } from '../ui.js';
import { t } from '../i18n.js';
import { list } from '../ui.js';

let selected = null;
let draft = '';
const rooms = () => list(state.all.chatRooms).sort((a, b) => (a.status === 'closed') - (b.status === 'closed') || (b.lastActivity || b.createdAt || 0) - (a.lastActivity || a.createdAt || 0));

export function view() {
  const items = rooms();
  if (!items.length) return empty(t('No conversations'), t('User questions will appear here.'));
  const r = items.find((x) => x.id === selected);
  return html`<div class="chat"><ul class="list">${items.map((x) => html`<li><button class="room" data-room="${x.id}" ${x.id === selected ? html`aria-current="true"` : ''}><strong>${x.userName || x.userEmail}</strong>
      <span>${x.subject || x.lastMessage}</span><span>${date(x.lastActivity || x.createdAt)}</span></button>${x.status === 'closed' ? badge('completed', t('Closed')) : x.unreadCount > 0 && badge('pending', String(x.unreadCount))}</li>`)}</ul>
    ${r ? html`<section class="card"><header><h2>${r.subject || r.userName}</h2>${r.status !== 'closed' && html`<button class="quiet" id="close-room">${t('Close')}</button>`}</header><p class="meta">${r.userEmail}</p>
      ${bubbles(r, 'admin')}<form id="reply"><label>${t('Reply')}<textarea name="text" rows="3" maxlength="1000">${draft}</textarea></label><p class="error" role="alert"></p><button class="primary">${t('Send')}</button></form></section>` : empty(t('Choose a conversation'), t('The messages will open here.'))}</div>`;
}

export function bind(root, redraw) {
  root.querySelectorAll('[data-room]').forEach((b) => {
    b.onclick = () => {
      if (selected !== b.dataset.room) draft = '';
      selected = b.dataset.room;
      redraw();
      if (state.all.chatRooms[selected]?.unreadCount) markRead(selected).catch(() => {});
    };
  });
  const box = root.querySelector('.bubbles');
  if (box) box.scrollTop = box.scrollHeight;
  const form = root.querySelector('#reply');
  if (!form) return;
  form.text.oninput = () => { draft = form.text.value; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = form.text.value.trim();
    if (!text) return;
    form.querySelector('button').disabled = true;
    draft = '';
    try { await sendMessage({ roomId: selected, user: state.user, role: 'admin', text, now: now() }); redraw(); } catch (x) {
      draft = text; form.querySelector('.error').textContent = explain(x); form.querySelector('button').disabled = false;
    }
  };
  const close = root.querySelector('#close-room');
  if (close) close.onclick = () => closeRoom({ roomId: selected, admin: state.user.email, now: now() }).then(() => toast(t('Conversation closed.'))).catch((x) => toast(explain(x), true));
}
