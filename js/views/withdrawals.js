import { state, now } from '../store.js';
import { checkWithdrawal, withdrawalFee, withdrawnToday, isOpen } from '../money.js';
import { requestWithdrawal } from '../operations.js';
import { withdrawal as W } from '../config.js';
import { html, usd, date, list, badge, empty, openDialog, toast } from '../ui.js';
import { t, locale } from '../i18n.js';
import { icon } from '../icons.js';

export const METHODS = {
  bank: ['Bank account', { bankName: 'Bank', accountNumber: 'Account number', accountHolder: 'Account holder', accountType: 'Account type' }],
  paypal: ['PayPal', { paypalEmail: 'PayPal email' }],
  crypto: ['Cryptocurrency', { walletAddress: 'Wallet address', network: 'Network' }],
  international: ['International bank', { bankCountry: 'Bank country', bankName: 'Bank', accountNumber: 'Account or IBAN', routingNumber: 'Routing number', swiftCode: 'SWIFT/BIC (optional)', accountHolder: 'Account holder' }],
};
const OPTIONAL = new Set(['swiftCode']);

const step = (w) => (w.status === 'rejected' ? -1 : isOpen(w) ? 1 : 2);
const STEPS = ['Requested', 'In review', 'Paid'];
const track = (w) => (step(w) < 0 ? badge('rejected') : html`<ol class="steps" aria-label="${t(STEPS[step(w)])}">${STEPS.map((s, k) => html`<li class="${k <= step(w) ? 'on' : ''}">${t(s)}</li>`)}</ol>`);

export function view() {
  const items = list(state.withdrawals); const used = withdrawnToday(items, now());
  return html`<div class="cols lead"><section class="hero"><p>${t('You can withdraw')}</p><strong class="big">${usd(state.balance)}</strong>
      <div class="actions"><button class="button gold" id="new" ${state.balance < W.min ? html`disabled` : ''}>${icon('withdrawals')}${t('Request withdrawal')}</button></div></section>
    <section class="panel"><h2>${t('Limit and cost')}</h2><dl class="rows"><div><dt>${t('Withdrawn today')}</dt><dd>${usd(used)} / ${usd(W.dailyMax)}</dd></div></dl><progress max="${W.dailyMax}" value="${used}" aria-label="${t('Withdrawn today')}"></progress>
      <dl class="rows"><div><dt>${t('Fee')}</dt><dd>${(W.feeRate * 100).toLocaleString(locale())}%</dd></div><div><dt>${t('Minimum fee')}</dt><dd>${usd(W.minFee)}</dd></div><div><dt>${t('Minimum fee, international')}</dt><dd>${usd(W.minFeeInternational)}</dd></div></dl><a href="#tools">${t('Calculate what you receive')}</a></section></div>
    <h2>${t('Your withdrawals')}</h2>${items.length ? html`<ul class="list">${items.map((w) => html`<li><div><strong>${t(METHODS[w.method]?.[0] || w.method)}</strong>
        <span>${date(w.createdAt)}, ${t('you receive {amount}', { amount: usd(w.netAmount ?? w.amount) })}</span>${w.status === 'rejected' && html`<span>${w.reason ? t('Reason: {reason}', { reason: w.reason }) : t('No reason given')}</span>`}</div>
        <div class="end"><strong>${usd(w.amount)}</strong>${track(w)}</div></li>`)}</ul>` : empty(t('No withdrawals'), t('Your requests will appear here with their status.'))}`;
}

export function bind(root) {
  root.querySelector('#new').onclick = () => {
    const form = openDialog({
      title: t('Request withdrawal'), action: t('Send request'),
      body: html`<label>${t('Amount in USD')}<input name="amount" type="number" inputmode="decimal" min="${W.min}" step="0.01" required></label><div class="chips">${[0.25, 0.5, 1].map((k) => html`<button type="button" data-part="${k}">${k * 100}%</button>`)}</div>
        <label>${t('Where you receive it')}<select name="method">${Object.entries(METHODS).map(([k, [name]]) => html`<option value="${k}">${t(name)}</option>`)}</select></label>
        <div id="fields"></div><p class="calc" aria-live="polite"></p>`,
      submit: async (data) => {
        const { method } = data;
        const amount = Number(data.amount);
        const problem = checkWithdrawal({ amount, method, balance: state.balance, withdrawals: list(state.withdrawals), now: now(), format: usd });
        if (problem) return problem;
        const details = {};
        for (const [k, label] of Object.entries(METHODS[method][1])) {
          details[k] = String(data[k] || '').trim();
          if (!details[k] && !OPTIONAL.has(k)) return t('Missing: {field}.', { field: t(label) });
        }
        if (method === 'paypal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.paypalEmail)) return t('Check the PayPal email.');
        await requestWithdrawal({ user: state.user, balance: state.balance, amount, method, details, now: now() });
        toast(t('Request sent. The amount is reserved until it is paid.'));
        return null;
      },
    });
    const select = form.querySelector('select');
    const calc = () => {
      const a = Number(form.amount.value);
      const fee = withdrawalFee(a, select.value);
      form.querySelector('.calc').textContent = a > fee ? t('Fee {fee}. You receive {net}.', { fee: usd(fee), net: usd(a - fee) }) : '';
    };
    const fields = () => {
      form.querySelector('#fields').innerHTML = html`${Object.entries(METHODS[select.value][1]).map(([k, name]) => html`<label>${t(name)}<input name="${k}" autocomplete="off"></label>`)}`;
      calc();
    };
    form.querySelectorAll('[data-part]').forEach((b) => { b.onclick = () => { form.amount.value = Math.floor(Math.min(state.balance * b.dataset.part, Math.max(0, W.dailyMax - withdrawnToday(list(state.withdrawals), now()))) * 100) / 100; calc(); }; });
    select.onchange = fields; form.querySelector('[name=amount]').oninput = calc; fields();
  };
}
