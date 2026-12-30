// Piezas compartidas por todas las secciones del panel.
import { state } from '../store.js';
import { html, list, badge } from '../ui.js';
import { t } from '../i18n.js';

export { toolbar, bindToolbar } from '../toolbar.js';

export const flat = (tree) => Object.entries(tree || {}).flatMap(([uid, items]) => list(items).map((x) => ({ ...x, uid })));
export const userOf = (uid) => state.all.users?.[uid] || {};
export const balanceOf = (uid) => Number(userOf(uid).balance) || 0;
export const nameOf = (x) => userOf(x.uid).name || x.userName || x.userEmail || x.uid;
export const kycBadge = (uid) => {
  const s = userOf(uid).kycStatus;
  return s === 'verified' ? badge('approved', t('Identity verified')) : badge(s === 'rejected' ? 'rejected' : 'pending', t('Identity not verified'));
};

export const onAct = (root, actions) => root.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => actions[b.dataset.act](b.dataset.uid, b.dataset.id); });
export const btn = (act, label, x, primary) => html`<button class="${primary ? 'primary' : 'quiet'}" data-act="${act}" data-uid="${x.uid}" data-id="${x.id}">${label}</button>`;
