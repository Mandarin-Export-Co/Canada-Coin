import { state, now } from '../store.js';
import { describeInvestment, round2 } from '../money.js';
import { summarize } from '../portfolio.js';
import { redeemInvestment } from '../operations.js';
import { html, raw, usd, date, badge, empty, openDialog, toast } from '../ui.js';
import { t, plan, locale } from '../i18n.js';
import { icon } from '../icons.js';

const FILTERS = [['all', 'All'], ['matured', 'Matured'], ['active', 'In progress'], ['done', 'Collected']];
let filter = 'all';
const kind = (d) => (d.matured ? 'matured' : d.active ? 'active' : 'done');
const status = (i, d) => (d.matured ? badge('due', t('Matured')) : d.redeemed ? badge('completed', t('Collected')) : d.active ? badge('', t('In progress')) : badge(i.status));
const rate = (i) => `${(Number(i.annualRate) || round2((Number(i.monthlyRate) || 0) * 12)).toLocaleString(locale())}%`;

// Calendario de plazos: cada barra va del inicio al vencimiento, con la línea de hoy.
export function timeline(positions) {
  const open = positions.filter((p) => p.d.active || p.d.matured).sort((a, b) => a.d.end - b.d.end);
  if (!open.length) return '';
  const a = Math.min(...open.map((p) => p.d.start)); const b = Math.max(now(), ...open.map((p) => p.d.end));
  const at = (x) => (((x - a) / (b - a || 1)) * 100).toFixed(2);
  const bar = (d) => raw(`<span class="track"><i class="${d.matured ? 's2' : 's3'}" style="left:${at(d.start)}%;width:${Math.max(0.8, at(d.end) - at(d.start))}%"></i><b style="left:${at(now())}%"></b></span>`);
  return html`<section class="panel"><header><h2>${t('Term calendar')}</h2><ul class="legend"><li><i class="k3"></i>${t('In progress')}</li><li><i class="k2"></i>${t('Matured')}</li><li><i class="ktoday"></i>${t('Today')}</li></ul></header>
    <div class="timeline">${open.map(({ id, i, d }) => html`<button data-detail="${id}"><span class="who2"><strong>${plan(i.planType)}</strong> ${usd(d.amount)}</span>${bar(d)}<span class="when">${date(d.end)}</span></button>`)}</div></section>`;
}

export function view() {
  const p = summarize(state, now());
  if (!p.positions.length) return empty(t('You have no investments'), t('Any investment will appear here with its maturity date.'));
  const items = p.positions.filter((x) => filter === 'all' || kind(x.d) === filter)
    .sort((x, y) => y.d.matured - x.d.matured || y.d.active - x.d.active || x.d.end - y.d.end);
  return html`<dl class="figures"><div><dt>${t('Invested, not matured')}</dt><dd>${usd(p.principal)}</dd></div><div><dt>${t('Interest earned')}</dt><dd>${usd(p.interest)}</dd></div><div><dt>${t('Ready to collect')}</dt><dd>${usd(p.ready)}</dd></div></dl>
    <div class="bar"><div class="chips" role="group" aria-label="${t('Filter')}">${FILTERS.map(([k, label]) => html`<button data-filter="${k}" aria-pressed="${k === filter}">${t(label)} ${k === 'all' ? p.positions.length : p.positions.filter((x) => kind(x.d) === k).length}</button>`)}</div>
      ${p.matured.length > 1 && html`<button class="primary" id="collect-all">${t('Collect all: {amount}', { amount: usd(p.ready) })}</button>`}</div>
    ${items.length ? html`<div class="scroll panel flush"><table class="stack"><thead><tr><th>${t('Plan')}</th><th>${t('Invested')}</th><th>${t('Annual rate')}</th><th>${t('Interest')}</th><th>${t('At maturity')}</th><th>${t('Term')}</th><th>${t('Status')}</th><th></th></tr></thead><tbody>
      ${items.map(({ id, i, d }) => html`<tr><td data-label="${t('Plan')}"><strong>${plan(i.planType)}</strong></td><td data-label="${t('Invested')}">${usd(d.amount)}</td><td data-label="${t('Annual rate')}">${rate(i)}</td><td data-label="${t('Interest')}">${usd(d.redeemed ? d.payout - d.amount : d.earned)}</td><td data-label="${t('At maturity')}"><strong>${usd(d.payout)}</strong></td>
        <td data-label="${t('Term')}"><span>${date(d.end)}<progress max="1" value="${d.progress}" aria-label="${t('Elapsed term')}"></progress></span></td><td data-label="${t('Status')}">${status(i, d)}</td>
        <td><div class="actions"><button class="quiet" data-detail="${id}">${t('Details')}</button>${d.matured && html`<button class="primary" data-redeem="${id}">${t('Collect')}</button>`}</div></td></tr>`)}</tbody></table></div>` : empty(t('Nothing here'), t('No investment has this status.'))}
    ${timeline(p.positions)}`;
}

function collect(id) {
  const d = describeInvestment(state.investments[id], now());
  openDialog({
    title: t('Collect investment'), action: t('Move to my balance'),
    body: html`<p>${t('{total} will be added to your balance: {amount} invested and {interest} interest.', { total: usd(d.payout), amount: usd(d.amount), interest: usd(d.earned) })}</p>`,
    submit: async () => {
      await redeemInvestment({ uid: state.user.uid, balance: state.balance, id, investment: state.investments[id], now: now() });
      toast(t('{amount} added to your balance.', { amount: usd(d.payout) }));
    },
  });
}

function detail(id) {
  const i = state.investments[id]; const d = describeInvestment(i, now());
  const rows = [['Invested', usd(d.amount)], ['Annual rate', rate(i)], ['Interest per day', usd((d.payout - d.amount) / (d.duration || 1))], ['Total interest', usd(d.payout - d.amount)], ['At maturity', usd(d.payout)],
    ['Start', date(d.start)], ['Maturity', date(d.end)], ['Term', t('{n} days', { n: d.duration })], ...(d.redeemed && i.redeemedAt ? [['Collected', date(i.redeemedAt)]] : []), ['Reference', id]];
  openDialog({ title: t('Investment {plan}', { plan: plan(i.planType) }), body: html`${status(i, d)}<dl class="rows">${rows.map(([k, v]) => html`<div><dt>${t(k)}</dt><dd>${v}</dd></div>`)}</dl>`, ...(d.matured ? { action: t('Collect'), submit: async () => { setTimeout(() => collect(id)); } } : {}) });
}

export function bindPositions(root) {
  root.querySelectorAll('[data-detail]').forEach((b) => { b.onclick = () => detail(b.dataset.detail); });
  root.querySelectorAll('[data-redeem]').forEach((b) => { b.onclick = () => collect(b.dataset.redeem); });
}

export function bind(root, redraw) {
  bindPositions(root);
  root.querySelectorAll('[data-filter]').forEach((b) => { b.onclick = () => { filter = b.dataset.filter; redraw(); }; });
  const all = root.querySelector('#collect-all');
  if (all) {
    all.onclick = () => {
      const { matured, ready } = summarize(state, now());
      openDialog({
        title: t('Collect all matured investments'), action: t('Move to my balance'), body: html`<p>${t('{total} from {n} investments will be added to your balance.', { total: usd(ready), n: matured.length })}</p>`,
        submit: async () => {
          let { balance } = state; // cada cobro parte del saldo que dejó el anterior
          for (const { id, i, d } of matured) {
            await redeemInvestment({ uid: state.user.uid, balance, id, investment: i, now: now() }); // eslint-disable-line no-await-in-loop
            balance = round2(balance + d.payout);
          }
          toast(t('{amount} added to your balance.', { amount: usd(ready) }));
        },
      });
    };
  }
}
