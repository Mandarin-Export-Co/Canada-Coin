import { state, now } from '../store.js';
import { checkWithdrawal, withdrawalFee } from '../money.js';
import { requestWithdrawal } from '../operations.js';
import { withdrawal as W } from '../config.js';
import { html, usd, date, list, badge, empty, openDialog, toast } from '../ui.js';
import { t, locale } from '../i18n.js';

export const METHODS = {
  bank: ['Bank account', { bankName: 'Bank', accountNumber: 'Account number', accountHolder: 'Account holder', accountType: 'Account type' }],
  paypal: ['PayPal', { paypalEmail: 'PayPal email' }],
  crypto: ['Cryptocurrency', { walletAddress: 'Wallet address', network: 'Network' }],
  international: ['International bank', { bankCountry: 'Bank country', bankName: 'Bank', accountNumber: 'Account or IBAN', routingNumber: 'Routing number', swiftCode: 'SWIFT/BIC (optional)', accountHolder: 'Account holder' }],
};
const OPTIONAL = new Set(['swiftCode']);

export function view() {
  const items = list(state.withdrawals);
  return html`<section class="hero"><p>${t('You can withdraw')}</p><strong class="big">${usd(state.balance)}</strong>
      <button class="button" id="new" ${state.balance < W.min ? html`disabled` : ''}>${t('Request withdrawal')}</button></section>
    <p class="meta">${t('Maximum {max} per day. Fee {rate}%, minimum {min} ({intl} for international transfers).', { max: usd(W.dailyMax), rate: (W.feeRate * 100).toLocaleString(locale()), min: usd(W.minFee), intl: usd(W.minFeeInternational) })}</p>
    ${items.length ? html`<ul class="list">${items.map((w) => html`<li><div><strong>${t(METHODS[w.method]?.[0] || w.method)}</strong>
        <span>${date(w.createdAt)} · ${t('you receive {amount}', { amount: usd(w.netAmount) })}</span>${w.status === 'rejected' && html`<span>${w.reason ? t('Reason: {reason}', { reason: w.reason }) : t('No reason given')}</span>`}</div>
        <div class="end"><strong>${usd(w.amount)}</strong>${badge(w.status)}</div></li>`)}</ul>` : empty(t('No withdrawals'), t('Your requests will appear here with their status.'))}`;
}

export function bind(root) {
  root.querySelector('#new').onclick = () => {
    const form = openDialog({
      title: t('Request withdrawal'), action: t('Send request'),
      body: html`<label>${t('Amount in USD')}<input name="amount" type="number" inputmode="decimal" min="${W.min}" step="0.01" required></label>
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
    select.onchange = fields; form.querySelector('[name=amount]').oninput = calc; fields();
  };
}
