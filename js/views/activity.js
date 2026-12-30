import { state } from '../store.js';
import { html, usd, date, list, badge, empty, STATUS } from '../ui.js';
import { t, plan } from '../i18n.js';

// Se construye con los registros reales. De "transactions" solo se usan los tipos
// que no tienen registro propio, para no repetir líneas.
export function entries(s) {
  const out = [];
  list(s.deposits).forEach((d) => out.push({ t: d.createdAt, text: t('Deposit'), amount: +d.amount, status: d.status }));
  list(s.investments).forEach((i) => {
    out.push({ t: i.createdAt, text: t('Investment {plan}', { plan: plan(i.planType) }), amount: -i.amount });
    if (i.status === 'completed' && i.payout) out.push({ t: i.redeemedAt, text: t('Investment collected {plan}', { plan: plan(i.planType) }), amount: +i.payout });
  });
  list(s.withdrawals).forEach((w) => out.push({ t: w.createdAt, text: t('Withdrawal'), amount: -w.amount, status: w.status }));
  list(s.transactions).filter((x) => !['deposit', 'withdrawal', 'investment'].includes(x.type))
    .forEach((x) => out.push({ t: x.createdAt || x.date, text: t(x.description || x.type), amount: +x.amount }));
  return out.sort((a, b) => (b.t || 0) - (a.t || 0));
}

export function view() {
  const items = entries(state);
  return items.length ? html`<ul class="list">${items.map((e) => html`<li><div><strong>${e.text}</strong><span>${date(e.t)}</span></div>
    <div class="end"><strong class="${e.status === 'rejected' ? 'void' : ''}">${e.amount > 0 ? '+' : ''}${usd(e.amount)}</strong>${STATUS[e.status] && badge(e.status)}</div></li>`)}</ul>`
    : empty(t('No activity'), t('Your deposits, collections and withdrawals will appear here.'));
}
