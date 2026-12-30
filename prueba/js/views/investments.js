import { state, now } from '../store.js';
import { describeInvestment } from '../money.js';
import { redeemInvestment } from '../operations.js';
import { html, usd, date, list, badge, empty, openDialog, toast } from '../ui.js';
import { t, plan } from '../i18n.js';

const card = ({ i, d }) => html`<article class="card ${d.matured ? 'due' : ''}">
  <header><h2>${plan(i.planType)}</h2>${d.matured ? badge('', t('Matured')) : d.redeemed ? badge('completed', t('Collected')) : d.active ? badge('', t('In progress')) : badge(i.status)}</header>
  <dl class="rows"><div><dt>${t('Invested')}</dt><dd>${usd(d.amount)}</dd></div>
    <div><dt>${d.active ? t('Interest to date') : t('Total interest')}</dt><dd>${usd(d.redeemed ? d.payout - d.amount : d.earned)}</dd></div>
    <div class="total"><dt>${d.redeemed ? t('Collected') : t('At maturity')}</dt><dd>${usd(d.payout)}</dd></div></dl>
  <progress max="1" value="${d.progress}" aria-label="${t('Elapsed term')}"></progress>
  <p class="meta">${date(d.start)} – ${date(d.end)}${d.active ? ` · ${t('{n} days left', { n: d.daysLeft })}` : ''}</p>
  ${d.matured && html`<button class="primary" data-redeem="${i.id}">${t('Move {amount} to my balance', { amount: usd(d.payout) })}</button>`}
</article>`;

export function view() {
  const all = list(state.investments).map((i) => ({ i, d: describeInvestment(i, now()) }))
    .sort((a, b) => b.d.matured - a.d.matured || b.d.active - a.d.active || a.d.end - b.d.end);
  return all.length ? html`<div class="grid">${all.map(card)}</div>` : empty(t('You have no investments'), t('Any investment will appear here with its maturity date.'));
}

export function bind(root) {
  root.querySelectorAll('[data-redeem]').forEach((b) => {
    b.onclick = () => {
      const id = b.dataset.redeem;
      const d = describeInvestment(state.investments[id], now());
      openDialog({
        title: t('Collect investment'), action: t('Move to my balance'),
        body: html`<p>${t('{total} will be added to your balance: {amount} invested and {interest} interest.', { total: usd(d.payout), amount: usd(d.amount), interest: usd(d.earned) })}</p>`,
        submit: async () => {
          await redeemInvestment({ uid: state.user.uid, balance: state.balance, id, investment: state.investments[id], now: now() });
          toast(t('{amount} added to your balance.', { amount: usd(d.payout) }));
        },
      });
    };
  });
}
