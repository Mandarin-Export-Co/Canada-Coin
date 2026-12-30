import { state, now } from '../store.js';
import { describeInvestment } from '../money.js';
import { redeemInvestment } from '../operations.js';
import { html, usd, date, list, badge, empty, openDialog, toast } from '../ui.js';

const card = ({ i, d }) => html`<article class="card ${d.matured ? 'due' : ''}">
  <header><h2>${i.planType || 'Inversión'}</h2>${d.matured ? badge('', 'Vencida') : d.redeemed ? badge('redeemed') : d.active ? badge('', 'En curso') : badge(i.status)}</header>
  <dl class="rows"><div><dt>Invertido</dt><dd>${usd(d.amount)}</dd></div>
    <div><dt>Interés ${d.active ? 'hasta hoy' : 'total'}</dt><dd>${usd(d.redeemed ? d.payout - d.amount : d.earned)}</dd></div>
    <div class="total"><dt>${d.redeemed ? 'Cobrado' : 'Al vencimiento'}</dt><dd>${usd(d.payout)}</dd></div></dl>
  <progress max="1" value="${d.progress}" aria-label="Plazo transcurrido"></progress>
  <p class="meta">${date(d.start)} – ${date(d.end)}${d.active ? ` · faltan ${d.daysLeft} días` : ''}</p>
  ${d.matured && html`<button class="primary" data-redeem="${i.id}">Pasar ${usd(d.payout)} a mi saldo</button>`}
</article>`;

export function view() {
  const all = list(state.investments).map((i) => ({ i, d: describeInvestment(i, now()) }))
    .sort((a, b) => b.d.matured - a.d.matured || b.d.active - a.d.active || a.d.end - b.d.end);
  return all.length ? html`<div class="grid">${all.map(card)}</div>` : empty('No tienes inversiones', 'Cuando exista alguna, la verás aquí con su vencimiento.');
}

export function bind(root) {
  root.querySelectorAll('[data-redeem]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.redeem;
      const d = describeInvestment(state.investments[id], now());
      openDialog({
        title: 'Cobrar inversión', action: 'Pasar a mi saldo',
        body: html`<p>Se sumarán <strong>${usd(d.payout)}</strong> a tu saldo: ${usd(d.amount)} invertidos y ${usd(d.earned)} de interés.</p>`,
        submit: async () => {
          await redeemInvestment({ uid: state.user.uid, balance: state.balance, id, investment: state.investments[id], now: now() });
          toast(`${usd(d.payout)} añadidos a tu saldo.`);
        },
      });
    };
  });
}
