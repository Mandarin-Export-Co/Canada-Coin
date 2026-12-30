import { state, now } from '../store.js';
import { summarize, availableBy } from '../portfolio.js';
import { withdrawalFee, round2 } from '../money.js';
import { html, usd } from '../ui.js';
import { t } from '../i18n.js';
import { METHODS } from './withdrawals.js';

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const v = { amount: 1000, method: 'bank', when: '', capital: 1000, rate: 5, days: 365, loan: 5000, loanRate: 4, months: 12 };
const num = (x) => Math.max(0, Number(x) || 0);

const results = {
  fee() { const a = num(v.amount); const f = withdrawalFee(a, v.method); return a > f ? [['Fee', f], ['You receive', a - f]] : [['Fee', f], ['You receive', 0]]; },
  plan() {
    const p = summarize(state, now()); const at = new Date(`${v.when || iso(now())}T23:59:59`).getTime();
    return [['Available on that date', availableBy(p, at)], ['Still invested', round2(p.positions.filter((x) => x.d.active && x.d.end > at).reduce((s, x) => s + x.d.payout, 0))]];
  },
  interest() { const i = num(v.capital) * (num(v.rate) / 100) * (num(v.days) / 360); return [['Interest', i], ['Capital plus interest', num(v.capital) + i]]; },
  loan() { const i = num(v.loan) * (num(v.loanRate) / 100) * (num(v.months) / 12); const total = num(v.loan) + i; return [['Monthly payment', total / (num(v.months) || 1)], ['Total interest', i], ['Total to repay', total]]; },
};
const out = (k) => html`<dl class="rows result" data-out="${k}" aria-live="polite">${results[k]().map(([label, n]) => html`<div><dt>${t(label)}</dt><dd>${usd(n)}</dd></div>`)}</dl>`;
const field = (name, label) => html`<label>${t(label)}<input data-v="${name}" type="number" min="0" step="any" inputmode="decimal" value="${v[name]}"></label>`;

export function view() {
  const last = Math.max(now(), ...summarize(state, now()).active.map((x) => x.d.end)); v.when ||= iso(last);
  return html`<div class="grid">
    <section class="panel"><h2>${t('Money available by date')}</h2><p class="meta">${t('Your balance plus the investments that will have matured, if you do not withdraw before.')}</p><label>${t('Date')}<input data-v="when" type="date" min="${iso(now())}" value="${v.when}"></label>${out('plan')}</section>
    <section class="panel"><h2>${t('Withdrawal cost')}</h2><p class="meta">${t('What you receive after the fee.')}</p>${field('amount', 'Amount in USD')}<label>${t('Where you receive it')}<select data-v="method">${Object.entries(METHODS).map(([k, [name]]) => html`<option value="${k}" ${k === v.method ? html`selected` : ''}>${t(name)}</option>`)}</select></label>${out('fee')}</section>
    <section class="panel"><h2>${t('Simple interest')}</h2><p class="meta">${t('Calculated with 30-day months, like your investments. It is an example, not an offer.')}</p>${field('capital', 'Capital in USD')}${field('rate', 'Annual interest, %')}${field('days', 'Days')}${out('interest')}</section>
    <section class="panel"><h2>${t('Credit payment')}</h2><p class="meta">${t('Simple interest in equal monthly payments. It is an example, not an offer.')}</p>${field('loan', 'Amount in USD')}${field('loanRate', 'Annual interest, %')}${field('months', 'Term in months')}${out('loan')}</section></div>`;
}
export function bind(root) {
  root.querySelectorAll('[data-v]').forEach((i) => {
    i.oninput = () => { v[i.dataset.v] = i.value; root.querySelectorAll('[data-out]').forEach((o) => { o.outerHTML = out(o.dataset.out); }); };
  });
}
