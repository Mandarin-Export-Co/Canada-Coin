import { state, now } from '../store.js';
import { html, usd, date, list, badge, empty, STATUS } from '../ui.js';
import { t, plan } from '../i18n.js';
import { chart, months } from '../charts.js';
import { toolbar, bindToolbar } from '../toolbar.js';

// Se construye con los registros reales. De "transactions" solo se usan los tipos
// que no tienen registro propio, para no repetir líneas.
export function entries(s) {
  const out = [];
  list(s.deposits).forEach((d) => out.push({ t: d.createdAt, kind: 'deposit', text: t('Deposit'), amount: +d.amount, status: d.status }));
  list(s.investments).forEach((i) => {
    out.push({ t: i.createdAt, kind: 'investment', text: t('Investment {plan}', { plan: plan(i.planType) }), amount: -i.amount });
    if (i.status === 'completed' && i.payout) out.push({ t: i.redeemedAt, kind: 'collection', text: t('Investment collected {plan}', { plan: plan(i.planType) }), amount: +i.payout });
  });
  list(s.withdrawals).forEach((w) => out.push({ t: w.createdAt, kind: 'withdrawal', text: t('Withdrawal'), amount: -w.amount, status: w.status }));
  list(s.transactions).filter((x) => !['deposit', 'withdrawal', 'investment'].includes(x.type))
    .forEach((x) => out.push({ t: x.createdAt || x.date, kind: 'other', text: t(x.description || x.type), amount: +x.amount }));
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}
export const signed = (n) => `${n > 0 ? '+' : ''}${usd(n)}`;
export const activityRow = (e) => html`<li data-row="activity" data-status="${e.kind}"><div><strong>${e.text}</strong><span class="meta">${date(e.t)}</span></div>
  <div class="end"><strong class="${e.status === 'rejected' ? 'void' : e.amount > 0 ? 'in' : ''}">${signed(e.amount)}</strong>${STATUS[e.status] && badge(e.status)}</div></li>`;
const KINDS = [['deposit', 'Deposits'], ['withdrawal', 'Withdrawals'], ['investment', 'Investments'], ['collection', 'Collections'], ['other', 'Other']];

export function view() {
  const items = entries(state);
  if (!items.length) return empty(t('No activity'), t('Your deposits, collections and withdrawals will appear here.'));
  const d = new Date(now()); const total = (m, kind) => items.filter((e) => e.kind === kind && !['rejected', 'pending'].includes(e.status) && e.t >= m.from && e.t < m.to).reduce((s, e) => s + Math.abs(e.amount), 0);
  const groups = months(new Date(d.getFullYear(), d.getMonth() - 11, 1), 12).map((m) => ({ ...m, values: [total(m, 'deposit'), total(m, 'withdrawal')] }));
  return html`${chart('flow', t('Money in and out, last 12 months'), t('Approved deposits and withdrawals.'), { type: 'bars', series: [{ name: t('Deposits'), slot: 1 }, { name: t('Withdrawals'), slot: 2 }], groups })}
    <section class="panel">${toolbar('activity', KINDS, 'All types')}<ul class="plain rowsep">${items.map(activityRow)}</ul></section>`;
}
export const bind = (root) => bindToolbar(root, 'activity', () => [[t('Date'), t('Description'), 'USD', t('Status')], ...entries(state).map((e) => [new Date(e.t).toISOString().slice(0, 10), e.text, e.amount, e.status || ''])]);
