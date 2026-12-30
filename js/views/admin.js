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

const SECTIONS = { overview: ['Overview', overview], withdrawals: ['Withdrawals', withdrawals], deposits: ['Deposits', deposits], credits: ['Credits', credits], identity: ['Identity', identity], users: ['Accounts', users], chat: ['Conversations', chat] };
const current = () => { const k = location.hash.split('/')[1]; return SECTIONS[k] ? k : 'overview'; };
const ready = () => state.all && ['users', 'investments', 'withdrawals', 'deposits', 'credits', 'chatRooms'].every((k) => state.all[k]);

export function view() {
  if (state.adminError) return html`<p class="notice bad">${t(state.adminError)}</p>`;
  if (!ready()) return html`<p>${t('Loading…')}</p>`;
  const key = current();
  const n = overview.pending();
  return html`<div class="sub" role="navigation" aria-label="${t('Admin')}">${Object.entries(SECTIONS).map(([k, [label]]) => html`<a href="#admin/${k}" ${k === key ? html`aria-current="page"` : ''}>${t(label)}${n[k] ? html` <b>${n[k]}</b>` : ''}</a>`)}</div>${SECTIONS[key][1].view()}`;
}
export const bind = (root, redraw) => { if (!state.adminError && ready()) SECTIONS[current()][1].bind?.(root, redraw); };
