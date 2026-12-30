import { state, now } from '../store.js';
import { checkWithdrawal, withdrawalFee } from '../money.js';
import { requestWithdrawal } from '../operations.js';
import { withdrawal as W } from '../config.js';
import { html, usd, date, list, badge, empty, openDialog, toast } from '../ui.js';

export const METHODS = {
  bank: ['Cuenta bancaria', { bankName: 'Banco', accountNumber: 'Número de cuenta', accountHolder: 'Titular', accountType: 'Tipo de cuenta' }],
  paypal: ['PayPal', { paypalEmail: 'Correo de PayPal' }],
  crypto: ['Criptomoneda', { walletAddress: 'Dirección de la billetera', network: 'Red' }],
  international: ['Banco internacional', { bankCountry: 'País del banco', bankName: 'Banco', accountNumber: 'Cuenta o IBAN', routingNumber: 'Número de ruta', swiftCode: 'SWIFT/BIC (opcional)', accountHolder: 'Titular' }],
};
const OPTIONAL = new Set(['swiftCode']);

export function view() {
  const items = list(state.withdrawals);
  return html`<section class="hero"><p>Puedes retirar</p><strong class="big">${usd(state.balance)}</strong>
      <button class="button" id="new" ${state.balance < W.min ? html`disabled` : ''}>Solicitar retiro</button></section>
    <p class="meta">Máximo ${usd(W.dailyMax)} al día. Comisión del ${String(W.feeRate * 100).replace('.', ',')} %, mínimo ${usd(W.minFee)} (${usd(W.minFeeInternational)} si es internacional).</p>
    ${items.length ? html`<ul class="list">${items.map((w) => html`<li><div><strong>${METHODS[w.method]?.[0] || w.method}</strong>
        <span>${date(w.createdAt)} · recibes ${usd(w.netAmount)}</span>${w.status === 'rejected' && html`<span>${w.reason ? `Motivo: ${w.reason}` : 'Sin motivo indicado'}</span>`}</div>
        <div class="end"><strong>${usd(w.amount)}</strong>${badge(w.status)}</div></li>`)}</ul>` : empty('Sin retiros', 'Tus solicitudes aparecerán aquí con su estado.')}`;
}

export function bind(root) {
  root.querySelector('#new').onclick = () => {
    const form = openDialog({
      title: 'Solicitar retiro', action: 'Enviar solicitud',
      body: html`<label>Importe en USD<input name="amount" type="number" inputmode="decimal" min="${W.min}" step="0.01" required></label>
        <label>Dónde lo recibes<select name="method">${Object.entries(METHODS).map(([k, [t]]) => html`<option value="${k}">${t}</option>`)}</select></label>
        <div id="fields"></div><p class="calc" aria-live="polite"></p>`,
      submit: async (data) => {
        const { method } = data;
        const amount = Number(data.amount);
        const problem = checkWithdrawal({ amount, method, balance: state.balance, withdrawals: list(state.withdrawals), now: now() });
        if (problem) return problem;
        const details = {};
        for (const [k, label] of Object.entries(METHODS[method][1])) {
          details[k] = String(data[k] || '').trim();
          if (!details[k] && !OPTIONAL.has(k)) return `Falta: ${label}.`;
        }
        if (method === 'paypal' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.paypalEmail)) return 'Revisa el correo de PayPal.';
        await requestWithdrawal({ user: state.user, balance: state.balance, amount, method, details, now: now() });
        toast('Solicitud enviada. El importe queda reservado hasta que se pague.');
        return null;
      },
    });
    const select = form.querySelector('select');
    const calc = () => {
      const a = Number(form.amount.value);
      const fee = withdrawalFee(a, select.value);
      form.querySelector('.calc').textContent = a > fee ? `Comisión ${usd(fee)}. Recibes ${usd(a - fee)}.` : '';
    };
    const fields = () => {
      form.querySelector('#fields').innerHTML = html`${Object.entries(METHODS[select.value][1]).map(([k, t]) => html`<label>${t}<input name="${k}" autocomplete="off"></label>`)}`;
      calc();
    };
    select.onchange = fields; form.querySelector('[name=amount]').oninput = calc; fields();
  };
}
