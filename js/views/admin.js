import { state, now } from '../store.js';
import { describeInvestment, expectedBalance, isOpen, round2 } from '../money.js';
import { completeWithdrawal, rejectWithdrawal, resolveDeposit, repairBalance, closeTicket } from '../operations.js';
import { html, usd, date, list, empty, openDialog, toast, explain } from '../ui.js';
import { METHODS } from './withdrawals.js';
import { t } from '../i18n.js';

const flat = (tree) => Object.entries(tree || {}).flatMap(([uid, items]) => list(items).map((x) => ({ ...x, uid })));
const bal = (uid) => Number(state.all.users?.[uid]?.balance) || 0;
const who = (x) => state.all.users?.[x.uid]?.name || x.userName || x.userEmail || x.uid;

function accounts() {
  const a = state.all;
  // La base de datos se comparte con otras apps: solo cuentan los usuarios con datos de Canada Coin.
  const mine = ([uid, u]) => typeof u?.balance === 'number' || a.investments?.[uid] || a.deposits?.[uid] || a.withdrawals?.[uid];
  return Object.entries(a.users || {}).filter(mine).map(([uid, u]) => {
    const data = Object.fromEntries(['deposits', 'investments', 'withdrawals'].map((k) => [k, list(a[k]?.[uid])]));
    const expected = expectedBalance(data);
    return { uid, name: u.name || u.email || uid, balance: bal(uid), expected, diff: round2(bal(uid) - expected) };
  });
}

export function view() {
  if (state.adminError) return html`<p class="notice bad">${t(state.adminError)}</p>`;
  const a = state.all;
  if (!a || ['users', 'investments', 'withdrawals', 'deposits', 'chatRooms'].some((k) => !a[k])) return html`<p>${t('Loading…')}</p>`;
  const wds = flat(a.withdrawals).filter(isOpen).sort((x, y) => x.createdAt - y.createdAt);
  const deps = flat(a.deposits).filter((d) => d.status === 'pending');
  const inv = flat(a.investments).map((i) => describeInvestment(i, now()));
  const acc = accounts();
  const tickets = list(a.chatRooms).filter((q) => q.subject && q.status !== 'closed');
  const sum = (l, f) => round2(l.reduce((s, x) => s + (Number(f(x)) || 0), 0));
  const balances = sum(acc, (x) => x.balance);
  const matured = sum(inv.filter((i) => i.matured), (i) => i.payout);
  const running = sum(inv.filter((i) => i.active), (i) => i.payout);
  const open = sum(wds, (w) => w.amount);
  return html`<section class="hero"><p>${t('Total owed to users')}</p><strong class="big">${usd(balances + matured + running + open)}</strong></section>
    <dl class="figures"><div><dt>${t('Balances')}</dt><dd>${usd(balances)}</dd></div><div><dt>${t('Matured, not collected')}</dt><dd>${usd(matured)}</dd></div>
      <div><dt>${t('Not matured')}</dt><dd>${usd(running)}</dd></div><div><dt>${t('Withdrawals to pay')}</dt><dd>${usd(open)}</dd></div></dl>
    <h2>${t('Withdrawals to pay')}</h2>${wds.length ? html`<div class="grid">${wds.map((w) => html`<article class="card"><header><h2>${who(w)}</h2><strong>${usd(w.netAmount)}</strong></header>
      <p class="meta">${t(METHODS[w.method]?.[0] || w.method)} · ${date(w.createdAt)} · ${t('gross {amount}', { amount: usd(w.amount) })}</p>
      <dl class="rows">${Object.entries(w.details || {}).filter(([, v]) => v).map(([k, v]) => html`<div><dt>${t(METHODS[w.method]?.[1][k] || k)}</dt><dd>${v}</dd></div>`)}</dl>
      <div class="actions"><button class="quiet" data-act="reject" data-uid="${w.uid}" data-id="${w.id}">${t('Reject')}</button><button class="primary" data-act="pay" data-uid="${w.uid}" data-id="${w.id}">${t('Already paid')}</button></div></article>`)}</div>` : empty(t('Nothing pending'), t('There are no withdrawals to pay.'))}
    ${deps.length > 0 && html`<h2>${t('Old unresolved deposits')}</h2><ul class="list">${deps.map((d) => html`<li><div><strong>${who(d)}</strong><span>${date(d.createdAt)} · ${d.method}</span></div>
      <div class="end"><strong>${usd(d.amount)}</strong><button class="quiet" data-act="deposit" data-uid="${d.uid}" data-id="${d.id}">${t('Resolve')}</button></div></li>`)}</ul>`}
    <h2>${t('Accounts')}</h2><div class="scroll"><table><thead><tr><th>${t('User')}</th><th>${t('Balance')}</th><th>${t('From records')}</th><th>${t('Difference')}</th><th></th></tr></thead><tbody>
      ${acc.map((x) => html`<tr><td>${x.name}</td><td>${usd(x.balance)}</td><td>${usd(x.expected)}</td><td class="${x.diff ? 'diff' : ''}">${usd(x.diff)}</td>
      <td>${x.diff !== 0 && html`<button class="quiet" data-act="repair" data-uid="${x.uid}">${t('Correct')}</button>`}</td></tr>`)}</tbody></table></div>
    ${tickets.length > 0 && html`<h2>${t('Questions')}</h2><ul class="list">${tickets.map((q) => html`<li><div><strong>${q.subject}</strong><span>${q.userEmail} · ${date(q.createdAt)}</span><p>${q.messages?.m1?.text}</p></div>
      <button class="quiet" data-act="ticket" data-id="${q.id}">${t('Close')}</button></li>`)}</ul>`}`;
}

// Los retiros antiguos no indican si el importe ya se restó del saldo.
const legacy = (w) => !w.reserved && html`<label>${t('Old withdrawal: was the amount already deducted from the balance?')}<select name="deducted"><option value="">${t('Choose…')}</option><option value="yes">${t('Yes')}</option><option value="no">${t('No')}</option></select></label>`;
const deducted = (w, data) => (w.reserved ? true : data.deducted === 'yes' ? true : data.deducted === 'no' ? false : null);

const ACTIONS = {
  pay(uid, id) {
    const w = state.all.withdrawals[uid][id];
    openDialog({
      title: t('Mark as paid'), action: t('Confirm payment'),
      body: html`<p>${t('Confirm only if you already sent {amount} to {name}. This app does not send money.', { amount: usd(w.netAmount), name: who({ ...w, uid }) })}</p>${legacy(w)}`,
      submit: async (data) => {
        const done = deducted(w, data);
        if (done === null) return t('State whether the amount was already deducted.');
        if (!done && bal(uid) < w.amount) return t('The balance is too low to deduct this withdrawal.');
        await completeWithdrawal({ uid, id, w, balance: bal(uid), alreadyDeducted: done, now: now() });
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
        await rejectWithdrawal({ uid, id, w, balance: bal(uid), alreadyDeducted: done, reason: data.reason.trim(), now: now() });
        toast(t('Withdrawal rejected.'));
        return null;
      },
    });
  },
  deposit(uid, id) {
    const d = state.all.deposits[uid][id];
    openDialog({
      title: t('Resolve deposit'), action: t('Save'),
      body: html`<p>${t('{amount} from {name}. Check with your bank whether it arrived.', { amount: usd(d.amount), name: who({ ...d, uid }) })}</p><label>${t('Result')}<select name="r"><option value="">${t('Choose…')}</option><option value="yes">${t('Arrived: add to balance')}</option><option value="no">${t('Did not arrive: reject')}</option></select></label>`,
      submit: async ({ r }) => {
        if (!r) return t('Choose a result.');
        await resolveDeposit({ uid, id, d, balance: bal(uid), approve: r === 'yes', now: now() });
        toast(t('Deposit resolved.'));
        return null;
      },
    });
  },
  repair(uid) {
    const x = accounts().find((c) => c.uid === uid);
    if (list(state.all.withdrawals[uid]).some((w) => isOpen(w) && !w.reserved)) { toast(t('First resolve this user’s old pending withdrawals.'), true); return; }
    openDialog({
      title: t('Correct balance'), action: t('Correct'),
      body: html`<p>${t('{name} has {balance} and the records add up to {expected}. Review the withdrawals before correcting.', { name: x.name, balance: usd(x.balance), expected: usd(x.expected) })}</p>
        <label>${t('Correct balance in USD')}<input name="target" type="number" step="0.01" min="0" value="${Math.max(0, x.expected)}"></label><label>${t('Reason')}<input name="reason" maxlength="200"></label>`,
      submit: async ({ target, reason }) => {
        const value = Number(target);
        if (target === '' || !Number.isFinite(value) || value < 0) return t('Enter a valid balance.');
        if (!reason.trim()) return t('Enter the reason.');
        await repairBalance({ uid, balance: bal(uid), target: round2(value), reason: reason.trim(), now: now() });
        toast(t('Balance corrected.'));
        return null;
      },
    });
  },
  ticket: (_, id) => closeTicket(id).catch((e) => toast(explain(e), true)),
};

export const bind = (root) => root.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => ACTIONS[b.dataset.act](b.dataset.uid, b.dataset.id); });
