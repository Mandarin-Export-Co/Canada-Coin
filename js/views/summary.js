import { state, now } from '../store.js';
import { summarize, valueSeries } from '../portfolio.js';
import { withdrawnToday, isOpen } from '../money.js';
import { withdrawal as W } from '../config.js';
import { html, usd, date, list, badge } from '../ui.js';
import { t, plan } from '../i18n.js';
import { icon } from '../icons.js';
import { chart, composition } from '../charts.js';
import { entries, activityRow } from './activity.js';
import { timeline, bindPositions } from './investments.js';

export function view() {
  const p = summarize(state, now());
  const next = p.active.sort((a, b) => a.d.end - b.d.end).slice(0, 4);
  const series = valueSeries(p.positions, now());
  const used = withdrawnToday(list(state.withdrawals), now());
  const recent = entries(state).slice(0, 5);
  const kyc = state.profile?.kycStatus;
  return html`${p.matured.length > 0 && html`<a class="notice due" href="#investments">${icon('calendar')}<span><strong>${t('{amount} ready to collect', { amount: usd(p.ready) })}</strong>
      ${p.matured.length === 1 ? t('One investment has matured. Move it to your balance') : t('{n} investments have matured. Move them to your balance', { n: p.matured.length })}</span>${icon('next')}</a>`}
    <div class="cols lead"><section class="hero"><p>${t('Total value')}</p><strong class="big">${usd(p.total)}</strong><p>${t('Available balance')}: <b>${usd(p.balance)}</b></p>
      <div class="actions"><a class="button gold" href="#withdrawals">${icon('withdrawals')}${t('Withdraw')}</a><a class="button ghost" href="#statements">${icon('statements')}${t('Statement')}</a></div></section>
    <section class="panel"><h2>${t('Where your money is')}</h2>${composition([{ name: t('Available balance'), value: p.balance, slot: 1 }, { name: t('Ready to collect'), value: p.ready, slot: 2 }, { name: t('Invested, not matured'), value: p.principal, slot: 3 }, { name: t('Interest earned'), value: p.interest, slot: 4 }])}
      ${p.pending > 0 && html`<p class="meta">${t('Withdrawals in progress')}: ${usd(p.pending)}</p>`}</section></div>
    <div class="cols wide">${series ? chart('value', t('Value of your investments'), t('Dashed line: what your current terms will pay by each date.'), series) : html`<section class="panel"><h2>${t('Value of your investments')}</h2><p class="meta">${t('You have no investments')}</p></section>`}
      <section class="panel"><h2>${t('Next maturities')}</h2>${next.length ? html`<ul class="plain rowsep">${next.map(({ i, d }) => html`<li><div><strong>${date(d.end)}</strong><span class="meta">${plan(i.planType)}, ${t('{n} days left', { n: d.daysLeft })}</span></div><strong>${usd(d.payout)}</strong></li>`)}</ul>` : html`<p class="meta">${t('Nothing is waiting to mature.')}</p>`}</section></div>
    ${timeline(p.positions)}
    <div class="cols wide"><section class="panel"><header><h2>${t('Latest activity')}</h2><a href="#activity">${t('View all')}</a></header>${recent.length ? html`<ul class="plain rowsep">${recent.map(activityRow)}</ul>` : html`<p class="meta">${t('No activity')}</p>`}</section>
      <section class="panel"><h2>${t('Your account')}</h2><dl class="rows"><div><dt>${t('Identity')}</dt><dd>${kyc === 'verified' ? badge('approved', t('Verified')) : kyc === 'rejected' ? badge('rejected') : badge('pending', t('Not verified'))}</dd></div>
        <div><dt>${t('Withdrawal limit left today')}</dt><dd>${usd(Math.max(0, W.dailyMax - used))}</dd></div><div><dt>${t('Open withdrawals')}</dt><dd>${list(state.withdrawals).filter(isOpen).length}</dd></div></dl>
        <a href="#profile">${t('Profile and security')}</a></section></div>`;
}
export const bind = (root) => bindPositions(root);
