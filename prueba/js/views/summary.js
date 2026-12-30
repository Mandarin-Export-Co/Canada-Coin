import { state, now } from '../store.js';
import { describeInvestment, isOpen, round2 } from '../money.js';
import { html, usd, list } from '../ui.js';

export function view() {
  const inv = list(state.investments).map((i) => describeInvestment(i, now()));
  const sum = (a, k) => round2(a.reduce((s, x) => s + (Number(x[k]) || 0), 0));
  const matured = inv.filter((i) => i.matured);
  const active = inv.filter((i) => i.active);
  const open = list(state.withdrawals).filter(isOpen);
  return html`<section class="hero"><p>Saldo disponible</p><strong class="big">${usd(state.balance)}</strong>
      <a class="button" href="#retiros">Retirar</a></section>
    ${matured.length > 0 && html`<a class="notice due" href="#inversiones"><strong>${usd(sum(matured, 'payout'))} listos para cobrar</strong>
      <span>${matured.length === 1 ? 'Una inversión ha vencido' : `${matured.length} inversiones han vencido`}. Pasar a tu saldo →</span></a>`}
    <dl class="figures"><div><dt>Invertido, sin vencer</dt><dd>${usd(sum(active, 'amount'))}</dd></div>
      <div><dt>Interés acumulado</dt><dd>${usd(sum(active, 'earned'))}</dd></div>
      <div><dt>Retiros en curso</dt><dd>${usd(sum(open, 'amount'))}</dd></div></dl>`;
}
