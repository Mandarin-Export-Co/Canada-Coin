import { state, now } from '../store.js';
import { resolveDeposit } from '../operations.js';
import { html, usd, date, badge, empty, openDialog, toast, link } from '../ui.js';
import { t } from '../i18n.js';
import { flat, nameOf, balanceOf, kycBadge, toolbar, bindToolbar, onAct, btn } from './common.js';

const all = () => flat(state.all.deposits);
const receipt = (d) => link(d.fileUrl, t('Receipt'));

export function view() {
  const items = all();
  const open = items.filter((d) => d.status === 'pending');
  return html`<h2>${t('Deposits to review')}</h2>${open.length ? html`<div class="grid">${open.map((d) => html`<article class="card"><header><h2>${nameOf(d)}</h2><strong>${usd(d.amount)}</strong></header>
      <div>${kycBadge(d.uid)}</div><p class="meta">${d.method} · ${date(d.createdAt)} ${receipt(d)}</p>${d.note && html`<p>${d.note}</p>`}<div class="actions">${btn('resolve', t('Resolve'), d, true)}</div></article>`)}</div>` : empty(t('Nothing pending'), t('There are no deposits to review.'))}
    <h2>${t('History')}</h2><section class="panel">${toolbar('deposits', [['approved', 'Approved'], ['rejected', 'Rejected']])}
    <ul class="plain rowsep">${items.filter((d) => d.status !== 'pending').map((d) => html`<li data-row="deposits" data-status="${d.status}"><div><strong>${nameOf(d)}</strong><span>${d.method} · ${date(d.createdAt)} ${receipt(d)}</span></div>
      <div class="end"><strong>${usd(d.amount)}</strong>${badge(d.status)}</div></li>`)}</ul></section>`;
}

const ACTIONS = {
  resolve(uid, id) {
    const d = state.all.deposits[uid][id];
    openDialog({
      title: t('Resolve deposit'), action: t('Save'),
      body: html`<p>${t('{amount} from {name}. Check with your bank whether it arrived.', { amount: usd(d.amount), name: nameOf({ ...d, uid }) })}</p><label>${t('Result')}<select name="r"><option value="">${t('Choose…')}</option><option value="yes">${t('Arrived: add to balance')}</option><option value="no">${t('Did not arrive: reject')}</option></select></label>`,
      submit: async ({ r }) => {
        if (!r) return t('Choose a result.');
        await resolveDeposit({ uid, id, d, balance: balanceOf(uid), approve: r === 'yes', now: now() });
        toast(t('Deposit resolved.'));
        return null;
      },
    });
  },
};

export function bind(root) {
  onAct(root, ACTIONS);
  bindToolbar(root, 'deposits', () => [['ID', t('User'), t('Date'), t('Method'), 'USD', t('Status')],
    ...all().map((d) => [d.id, nameOf(d), new Date(d.createdAt).toISOString(), d.method, d.amount, d.status])]);
}
