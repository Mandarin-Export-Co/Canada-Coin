import { state, now } from '../store.js';
import { summarize } from '../portfolio.js';
import { round2 } from '../money.js';
import { html, usd, date, toast } from '../ui.js';
import { t, plan } from '../i18n.js';
import { icon } from '../icons.js';
import { entries, signed } from './activity.js';
import { downloadCsv } from '../toolbar.js';

const day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const PRESETS = { month: 'This month', last: 'Last month', year: 'This year', prev: 'Last year' };
function range(key) {
  const d = new Date(now()); const y = d.getFullYear(); const m = d.getMonth();
  return { month: [new Date(y, m, 1), d], last: [new Date(y, m - 1, 1), new Date(y, m, 0)], year: [new Date(y, 0, 1), d], prev: [new Date(y - 1, 0, 1), new Date(y - 1, 11, 31)] }[key].map(day);
}
let chosen = 'year'; let period = null;

const rows = () => {
  const [a, b] = [new Date(`${period[0]}T00:00:00`).getTime(), new Date(`${period[1]}T23:59:59.999`).getTime()];
  return entries(state).filter((e) => e.t >= a && e.t <= b).reverse();
};

export function view() {
  period ||= range(chosen);
  const items = rows(); const p = summarize(state, now());
  const settled = items.filter((e) => !['rejected', 'pending', 'processing'].includes(e.status));
  const sum = (kind) => round2(settled.filter((e) => e.kind === kind).reduce((s, e) => s + Math.abs(e.amount), 0));
  return html`<div class="bar noprint"><div class="chips" role="group" aria-label="${t('Period')}">${Object.entries(PRESETS).map(([k, label]) => html`<button data-preset="${k}" aria-pressed="${k === chosen}">${t(label)}</button>`)}</div>
      <div class="dates"><label>${t('From')}<input type="date" name="from" value="${period[0]}" max="${period[1]}"></label><label>${t('To')}<input type="date" name="to" value="${period[1]}" min="${period[0]}"></label></div>
      <div class="actions"><button class="quiet" id="csv">${icon('download')}CSV</button><button class="primary" id="print">${icon('print')}${t('Print or save as PDF')}</button></div></div>
    <article class="panel statement"><header><div class="brand"><img src="icon.svg" alt="">Canada Coin</div><div><h2>${t('Account statement')}</h2><p>${date(new Date(`${period[0]}T12:00`))} – ${date(new Date(`${period[1]}T12:00`))}</p></div></header>
      <dl class="rows"><div><dt>${t('Holder')}</dt><dd>${state.user.name}</dd></div><div><dt>${t('Email')}</dt><dd>${state.user.email}</dd></div><div><dt>${t('Issued')}</dt><dd>${date(now())}</dd></div></dl>
      <h3>${t('In this period')}</h3><dl class="figures"><div><dt>${t('Deposits')}</dt><dd>${usd(sum('deposit'))}</dd></div><div><dt>${t('Collections')}</dt><dd>${usd(sum('collection'))}</dd></div><div><dt>${t('Invested')}</dt><dd>${usd(sum('investment'))}</dd></div><div><dt>${t('Withdrawals')}</dt><dd>${usd(sum('withdrawal'))}</dd></div></dl>
      <h3>${t('Transactions')}</h3>${items.length ? html`<div class="scroll"><table><thead><tr><th>${t('Date')}</th><th class="left">${t('Description')}</th><th>${t('Amount')}</th></tr></thead><tbody>${items.map((e) => html`<tr><td>${date(e.t)}</td><td class="left">${e.text}${e.status === 'rejected' ? ` (${t('Rejected')})` : ['pending', 'processing'].includes(e.status) ? ` (${t('Pending')})` : ''}</td><td>${signed(e.amount)}</td></tr>`)}</tbody></table></div>` : html`<p class="meta">${t('No transactions in this period.')}</p>`}
      <h3>${t('Position on {date}', { date: date(now()) })}</h3><dl class="rows"><div><dt>${t('Available balance')}</dt><dd>${usd(p.balance)}</dd></div>${[...p.matured, ...p.active].map(({ i, d }) => html`<div><dt>${plan(i.planType)}, ${d.matured ? t('Matured') : t('matures {date}', { date: date(d.end) })}</dt><dd>${usd(d.matured ? d.payout : d.amount + d.earned)}</dd></div>`)}<div class="total"><dt>${t('Total value')}</dt><dd>${usd(p.total)}</dd></div></dl>
      <p class="meta">${t('Generated from the records of your account. Canada Coin is not a bank.')}</p></article>`;
}

export function bind(root, redraw) {
  root.querySelectorAll('[data-preset]').forEach((b) => { b.onclick = () => { chosen = b.dataset.preset; period = range(chosen); redraw(); }; });
  root.querySelectorAll('.dates input').forEach((i) => {
    i.onchange = () => {
      const next = [root.querySelector('[name=from]').value, root.querySelector('[name=to]').value];
      if (!next[0] || !next[1] || next[0] > next[1]) { toast(t('Choose a valid period.'), true); return; }
      period = next; chosen = ''; redraw();
    };
  });
  root.querySelector('#print').onclick = () => print();
  root.querySelector('#csv').onclick = () => downloadCsv('statement', [[t('Date'), t('Description'), 'USD', t('Status')], ...rows().map((e) => [day(new Date(e.t)), e.text, e.amount, e.status || ''])]);
}
