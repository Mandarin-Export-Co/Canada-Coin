import { state, now } from '../store.js';
import { summarize, schedule } from '../portfolio.js';
import { html, usd, date, badge, empty } from '../ui.js';
import { t, locale } from '../i18n.js';

const LABEL = { pending: ['pending', 'To review'], active: ['approved', 'Active'], overdue: ['rejected', 'Overdue'], paid: ['completed', 'Paid'], rejected: ['rejected', 'Rejected'], cancelled: ['cancelled', 'Cancelled'] };
export function view() {
  const { credits } = summarize(state, now());
  if (!credits.length) return empty(t('No credits'), t('You have not requested any credit.'));
  return html`${credits.map(({ c, d }) => html`<section class="panel"><header><h2>${c.purpose || t('Credit')}, ${usd(d.principal)}</h2>${badge(LABEL[d.state][0], t(LABEL[d.state][1]))}</header>
    <dl class="figures"><div><dt>${t('Still owed')}</dt><dd>${usd(d.remaining)}</dd></div><div><dt>${t('Paid so far')}</dt><dd>${usd(d.paid)}</dd></div><div><dt>${t('Monthly payment')}</dt><dd>${usd(d.monthly)}</dd></div><div><dt>${t('Annual rate')}</dt><dd>${d.rate.toLocaleString(locale())}%</dd></div></dl>
    <progress max="${d.total}" value="${d.paid}" aria-label="${t('Paid so far')}"></progress>${c.rejectionReason && html`<p>${t('Reason: {reason}', { reason: c.rejectionReason })}</p>`}
    ${['active', 'overdue', 'paid'].includes(d.state) && html`<details><summary>${t('Payment schedule')}</summary><div class="scroll"><table><thead><tr><th>${t('Due date')}</th><th>${t('Amount')}</th><th>${t('Paid so far')}</th></tr></thead><tbody>${schedule(c, d).map((r) => html`<tr><td>${date(r.due)}</td><td>${usd(r.amount)}</td><td>${usd(r.paid)}</td></tr>`)}</tbody></table></div></details>`}</section>`)}
    <p class="meta">${t('To pay an installment or ask about a credit, write to support.')} <a href="#support">${t('Support')}</a></p>`;
}
