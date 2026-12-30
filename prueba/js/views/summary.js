import { state, now } from '../store.js';
import { describeInvestment, isOpen, round2 } from '../money.js';
import { html, usd, list } from '../ui.js';
import { t } from '../i18n.js';

export function view() {
  const inv = list(state.investments).map((i) => describeInvestment(i, now()));
  const sum = (a, k) => round2(a.reduce((s, x) => s + (Number(x[k]) || 0), 0));
  const matured = inv.filter((i) => i.matured);
  const active = inv.filter((i) => i.active);
  const open = list(state.withdrawals).filter(isOpen);
  return html`<section class="hero"><p>${t('Available balance')}</p><strong class="big">${usd(state.balance)}</strong>
      <a class="button" href="#withdrawals">${t('Withdraw')}</a></section>
    ${matured.length > 0 && html`<a class="notice due" href="#investments"><strong>${t('{amount} ready to collect', { amount: usd(sum(matured, 'payout')) })}</strong>
      <span>${matured.length === 1 ? t('One investment has matured. Move it to your balance →') : t('{n} investments have matured. Move them to your balance →', { n: matured.length })}</span></a>`}
    <dl class="figures"><div><dt>${t('Invested, not matured')}</dt><dd>${usd(sum(active, 'amount'))}</dd></div>
      <div><dt>${t('Interest earned')}</dt><dd>${usd(sum(active, 'earned'))}</dd></div>
      <div><dt>${t('Withdrawals in progress')}</dt><dd>${usd(sum(open, 'amount'))}</dd></div></dl>`;
}
