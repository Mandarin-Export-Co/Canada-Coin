import { state, now } from '../store.js';
import { isOpen } from '../money.js';
import { completeWithdrawal, rejectWithdrawal } from '../operations.js';
import { html, usd, date, badge, empty, openDialog, toast } from '../ui.js';
import { t } from '../i18n.js';
import { METHODS } from '../views/withdrawals.js';
import { flat, nameOf, balanceOf, kycBadge, toolbar, bindToolbar, onAct, btn } from './common.js';

const all = () => flat(state.all.withdrawals).sort((x, y) => y.createdAt - x.createdAt);
const method = (w) => t(METHODS[w.method]?.[0] || w.method);

export function view() {
  const items = all();
  const open = items.filter(isOpen).reverse();
  return html`<h2>${t('Withdrawals to pay')}</h2>${open.length ? html`<div class="grid">${open.map((w) => html`<article class="card"><header><h2>${nameOf(w)}</h2><strong>${usd(w.netAmount)}</strong></header>
      <div>${kycBadge(w.uid)}</div><p class="meta">${method(w)} · ${date(w.createdAt)} · ${t('gross {amount}', { amount: usd(w.amount) })}</p>
      <dl class="rows">${Object.entries(w.details || {}).filter(([, v]) => v).map(([k, v]) => html`<div><dt>${t(METHODS[w.method]?.[1][k] || k)}</dt><dd>${v}</dd></div>`)}</dl>
      <div class="actions">${btn('reject', t('Reject'), w)}${btn('pay', t('Already paid'), w, true)}</div></article>`)}</div>` : empty(t('Nothing pending'), t('There are no withdrawals to pay.'))}
    <h2>${t('History')}</h2><section class="panel">${toolbar('withdrawals', [['completed', 'Paid'], ['approved', 'Approved'], ['rejected', 'Rejected']])}
    <ul class="plain rowsep">${items.filter((w) => !isOpen(w)).map((w) => html`<li data-row="withdrawals" data-status="${w.status}"><div><strong>${nameOf(w)}</strong><span>${method(w)} · ${date(w.createdAt)}</span></div>
      <div class="end"><strong>${usd(w.amount)}</strong>${badge(w.status)}</div></li>`)}</ul></section>`;
}

// Los retiros antiguos no indican si el importe ya se restó del saldo.
const legacy = (w) => !w.reserved && html`<label>${t('Old withdrawal: was the amount already deducted from the balance?')}<select name="deducted"><option value="">${t('Choose…')}</option><option value="yes">${t('Yes')}</option><option value="no">${t('No')}</option></select></label>`;
const deducted = (w, data) => (w.reserved ? true : { yes: true, no: false }[data.deducted] ?? null);

const ACTIONS = {
  pay(uid, id) {
    const w = state.all.withdrawals[uid][id];
    openDialog({
      title: t('Mark as paid'), action: t('Confirm payment'),
      body: html`<p>${t('Confirm only if you already sent {amount} to {name}. This app does not send money.', { amount: usd(w.netAmount), name: nameOf({ ...w, uid }) })}</p>${legacy(w)}`,
      submit: async (data) => {
        const done = deducted(w, data);
        if (done === null) return t('State whether the amount was already deducted.');
        if (!done && balanceOf(uid) < w.amount) return t('The balance is too low to deduct this withdrawal.');
        await completeWithdrawal({ uid, id, w, balance: balanceOf(uid), alreadyDeducted: done, now: now() });
        toast(t('Withdrawal marked as paid.'));
        return null;
      },
    });
  },
  reject(uid, id) {
    const w = state.all.withdrawals[uid][id];
    openDialog({
      title: t('Reject withdrawal'), action: t('Reject'),
      body: html`<p>${t('If the amount was deducted, {amount} returns to the user’s balance.', { amount: usd(w.amount) })}</p>${legacy(w)}<label>${t('Reason')}<input name="reason" maxlength="200"></label>`,
      submit: async (data) => {
        const done = deducted(w, data);
        if (done === null) return t('State whether the amount was already deducted.');
        if (!data.reason.trim()) return t('Enter the reason; the user will see it.');
        await rejectWithdrawal({ uid, id, w, balance: balanceOf(uid), alreadyDeducted: done, reason: data.reason.trim(), now: now() });
        toast(t('Withdrawal rejected.'));
        return null;
      },
    });
  },
};

export function bind(root) {
  onAct(root, ACTIONS);
  bindToolbar(root, 'withdrawals', () => [['ID', t('User'), t('Date'), t('Method'), 'USD', t('Fee'), t('Net'), t('Status')],
    ...all().map((w) => [w.id, nameOf(w), new Date(w.createdAt).toISOString(), w.method, w.amount, w.fee, w.netAmount, w.status])]);
}
