// Panel único: cada servicio es una sección independiente con sus propias condiciones.
import { state } from '../store.js';
import { html } from '../ui.js';
import { t } from '../i18n.js';
import * as overview from '../admin/overview.js';
import * as withdrawals from '../admin/withdrawals.js';
import * as deposits from '../admin/deposits.js';
import * as credits from '../admin/credits.js';
import * as identity from '../admin/identity.js';
import * as users from '../admin/users.js';
import * as chat from '../admin/chat.js';

export const SECTIONS = {
  overview: ['Control panel', overview, 'admin'], withdrawals: ['Withdrawals to pay', withdrawals, 'withdrawals'], deposits: ['Deposits', deposits, 'deposits'], credits: ['Customer credits', credits, 'credits'],
  identity: ['Identity checks', identity, 'identity'], users: ['Accounts', users, 'users'], chat: ['Conversations', chat, 'chat'],
};
const ready = () => !state.adminError && state.all && ['users', 'investments', 'withdrawals', 'deposits', 'credits', 'chatRooms'].every((k) => state.all[k]);
export const counts = () => (ready() ? overview.pending() : {});
export function view(sub) {
  if (state.adminError) return html`<p class="notice bad">${t(state.adminError)}</p>`;
  return ready() ? SECTIONS[sub][1].view() : html`<p>${t('Loading…')}</p>`;
}
export const bind = (root, redraw, sub) => { if (ready()) SECTIONS[sub][1].bind?.(root, redraw); };
