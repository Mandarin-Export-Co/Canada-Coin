import { state, now } from '../store.js';
import { describeCredit, round2 } from '../money.js';
import { approveCredit, rejectCredit, payCredit, editCredit } from '../operations.js';
import { html, usd, date, badge, empty, openDialog, toast } from '../ui.js';
import { t, locale } from '../i18n.js';
import { flat, nameOf, kycBadge, toolbar, bindToolbar, onAct, btn } from './common.js';

const LABEL = { pending: ['pending', 'To review'], active: ['approved', 'Active'], overdue: ['rejected', 'Overdue'], paid: ['completed', 'Paid'], rejected: ['rejected', 'Rejected'], cancelled: ['cancelled', 'Cancelled'] };
const ORDER = Object.keys(LABEL);
const PAY_METHODS = ['Bank transfer', 'Cash', 'PayPal', 'Other'];
const all = () => flat(state.all.credits).map((c) => ({ ...c, d: describeCredit(c, now()) }))
  .sort((a, b) => ORDER.indexOf(a.d.state) - ORDER.indexOf(b.d.state) || b.createdAt - a.createdAt);
const rate = (r) => `${r.toLocaleString(locale())}%`;
const iso = (ms) => (ms ? new Date(ms).toISOString().slice(0, 10) : '');

const card = (c) => html`<article class="card ${c.d.state === 'overdue' ? 'due' : ''}" data-row="credits" data-status="${c.d.state}">
  <header><h2>${nameOf(c)}</h2>${badge(LABEL[c.d.state][0], t(LABEL[c.d.state][1]))}</header><div>${kycBadge(c.uid)}</div>
  ${(c.purpose || c.description) && html`<p>${c.purpose}${c.description && c.description !== c.purpose ? ` · ${c.description}` : ''}</p>`}
  <dl class="rows"><div><dt>${t('Principal')}</dt><dd>${usd(c.d.principal)}</dd></div>
    <div><dt>${t('Interest, {rate} a year for {n} months', { rate: rate(c.d.rate), n: c.d.term })}</dt><dd>${usd(c.d.interest)}</dd></div>
    <div><dt>${t('Monthly payment')}</dt><dd>${usd(c.d.monthly)}</dd></div>
    <div><dt>${t('Paid so far')}</dt><dd>${usd(c.d.paid)}</dd></div><div class="total"><dt>${t('Still owed')}</dt><dd>${usd(c.d.remaining)}</dd></div></dl>
  <p class="meta">${t('Requested {date}', { date: date(c.createdAt) })}${c.dueDate ? ` · ${t('due {date}', { date: date(c.dueDate) })}` : ''}</p>
  ${c.rejectionReason && html`<p class="meta">${t('Reason: {reason}', { reason: c.rejectionReason })}</p>`}
  ${c.d.payments.length > 0 && html`<details><summary>${t('Payments')} (${c.d.payments.length})</summary><ul class="plain">${c.d.payments.map((p) => html`<li>${date(p.date)} · ${usd(p.amount)} · ${t(p.method || 'Other')}${p.reference ? ` · ${p.reference}` : ''}</li>`)}</ul></details>`}
  <div class="actions">${c.d.state === 'pending' ? [btn('reject', t('Reject'), c), btn('approve', t('Approve'), c, true)]
    : ['active', 'overdue'].includes(c.d.state) ? [btn('edit', t('Edit'), c), btn('pay', t('Record payment'), c, true)] : ''}</div></article>`;

export function view() {
  const items = all();
  return html`<p class="meta">${t('Simple interest on the principal. A credit is only paid when principal and interest are covered.')}</p>
    ${toolbar('credits', ORDER.map((k) => [k, LABEL[k][1]]))}${items.length ? html`<div class="grid">${items.map(card)}</div>` : empty(t('No credits'), t('Requests will appear here.'))}`;
}

const terms = (d) => html`<label>${t('Annual interest, %')}<input name="rate" type="number" step="0.01" min="0" max="30" value="${d.rate}"></label><label>${t('Term in months')}<input name="term" type="number" min="1" max="120" step="1" value="${d.term}"></label>`;
function readTerms(data) {
  const r = Number(data.rate); const n = Number(data.term);
  if (data.rate === '' || !(r >= 0 && r <= 30)) return { error: t('The interest must be between 0 and 30%.') };
  if (!Number.isInteger(n) || n < 1 || n > 120) return { error: t('The term must be between 1 and 120 months.') };
  return { rate: r, term: n };
}
const get = (uid, id) => { const c = state.all.credits[uid][id]; return { c, d: describeCredit(c, now()) }; };

const ACTIONS = {
  approve(uid, id) {
    const { c, d } = get(uid, id);
    openDialog({
      title: t('Approve credit'), action: t('Approve'),
      body: html`<p>${t('{amount} for {name}. This only records the approval: it does not send money or change the balance.', { amount: usd(d.principal), name: nameOf({ ...c, uid }) })}</p>${terms(d)}`,
      submit: async (data) => {
        const v = readTerms(data);
        if (v.error) return v.error;
        await approveCredit({ uid, id, c, ...v, admin: state.user.uid, now: now() });
        toast(t('Credit approved.'));
        return null;
      },
    });
  },
  reject(uid, id) {
    openDialog({
      title: t('Reject credit'), action: t('Reject'), body: html`<label>${t('Reason')}<input name="reason" maxlength="200"></label>`,
      submit: async ({ reason }) => {
        if (!reason.trim()) return t('Enter the reason.');
        await rejectCredit({ uid, id, reason: reason.trim(), admin: state.user.uid, now: now() });
        toast(t('Credit rejected.'));
        return null;
      },
    });
  },
  pay(uid, id) {
    const { d } = get(uid, id);
    openDialog({
      title: t('Record payment'), action: t('Save'),
      body: html`<p>${t('Still owed: {amount}.', { amount: usd(d.remaining) })}</p><label>${t('Amount in USD')}<input name="amount" type="number" step="0.01" min="0.01" max="${d.remaining}" value="${Math.min(d.monthly, d.remaining)}"></label>
        <label>${t('Method')}<select name="method">${PAY_METHODS.map((m) => html`<option value="${m}">${t(m)}</option>`)}</select></label>
        <label>${t('Date')}<input name="date" type="date" value="${iso(now())}" max="${iso(now())}"></label><label>${t('Reference (optional)')}<input name="reference" maxlength="100"></label>`,
      submit: async (data) => {
        const { c, d: fresh } = get(uid, id);
        const amount = Number(data.amount);
        if (!(amount > 0) || amount !== round2(amount)) return t('Enter a valid amount.');
        if (amount > fresh.remaining) return t('The payment exceeds what is owed: {amount}.', { amount: usd(fresh.remaining) });
        if (!data.date) return t('Choose the payment date.');
        await payCredit({ uid, id, c, amount, method: data.method, reference: data.reference.trim(), date: Date.parse(`${data.date}T12:00:00`), admin: state.user.uid, now: now() });
        toast(t('Payment recorded.'));
        return null;
      },
    });
  },
  edit(uid, id) {
    const { c, d } = get(uid, id);
    openDialog({
      title: t('Edit credit'), action: t('Save'),
      body: html`${terms(d)}<label>${t('Due date')}<input name="due" type="date" value="${iso(c.dueDate)}"></label><label>${t('Internal notes')}<textarea name="comments" rows="3" maxlength="500">${c.adminComments}</textarea></label>`,
      submit: async (data) => {
        const v = readTerms(data);
        if (v.error) return v.error;
        if (!data.due) return t('Choose the due date.');
        await editCredit({ uid, id, c, ...v, dueDate: data.due === iso(c.dueDate) ? c.dueDate : Date.parse(`${data.due}T12:00:00`), comments: data.comments.trim(), admin: state.user.uid, now: now() });
        toast(t('Credit updated.'));
        return null;
      },
    });
  },
};

export function bind(root) {
  onAct(root, ACTIONS);
  bindToolbar(root, 'credits', () => [['ID', t('User'), t('Date'), t('Principal'), '%', t('Term in months'), t('Total interest'), t('Paid so far'), t('Still owed'), t('Due date'), t('Status')],
    ...all().map((c) => [c.id, nameOf(c), iso(c.createdAt), c.d.principal, c.d.rate, c.d.term, c.d.interest, c.d.paid, c.d.remaining, iso(c.dueDate), c.d.state])]);
}
