import { state, now } from '../store.js';
import { describeInvestment, describeCredit, isOpen, round2 } from '../money.js';
import { html, usd, list } from '../ui.js';
import { t } from '../i18n.js';
import { flat } from './common.js';
import { accounts } from './users.js';
import { chart, composition, months } from '../charts.js';

const sum = (l, f) => round2(l.reduce((s, x) => s + (Number(f(x)) || 0), 0));

export function pending() {
  const a = state.all;
  return {
    withdrawals: flat(a.withdrawals).filter(isOpen).length,
    deposits: flat(a.deposits).filter((d) => d.status === 'pending').length,
    credits: flat(a.credits).filter((c) => ['pending', 'overdue'].includes(describeCredit(c, now()).state)).length,
    identity: Object.values(a.users).filter((u) => u?.kycStatus === 'pending').length,
    users: accounts().filter((x) => x.diff).length,
    chat: list(a.chatRooms).filter((r) => r.status !== 'closed' && r.unreadCount > 0).length,
  };
}

export function view() {
  const a = state.all;
  const inv = flat(a.investments).map((i) => describeInvestment(i, now()));
  const balances = sum(accounts(), (x) => x.balance);
  const matured = sum(inv.filter((i) => i.matured), (i) => i.payout);
  const running = sum(inv.filter((i) => i.active), (i) => i.payout);
  const open = sum(flat(a.withdrawals).filter(isOpen), (w) => w.amount);
  const credits = flat(a.credits).map((c) => describeCredit(c, now())).filter((c) => c.state === 'active' || c.state === 'overdue');
  const groups = months(now(), 12).map((m) => ({ ...m, values: [sum(inv.filter((i) => i.active && i.end >= m.from && i.end < m.to), (i) => i.payout)] }));
  const n = pending();
  const TASKS = [['withdrawals', 'Withdrawals to pay'], ['deposits', 'Deposits to review'], ['credits', 'Credits to review or overdue'], ['identity', 'Identities to verify'], ['users', 'Accounts that do not match'], ['chat', 'Unread conversations']];
  return html`<div class="cols lead"><section class="hero"><p>${t('Total owed to users')}</p><strong class="big">${usd(balances + matured + running + open)}</strong><p>${t('Payable now: {amount}', { amount: usd(balances + matured + open) })}</p></section>
    <section class="panel"><h2>${t('What it is made of')}</h2>${composition([{ name: t('Balances'), value: balances, slot: 1 }, { name: t('Matured, not collected'), value: matured, slot: 2 }, { name: t('Not matured'), value: running, slot: 3 }, { name: t('Withdrawals to pay'), value: open, slot: 4 }])}</section></div>
    ${chart('due', t('What investments will pay, by month'), t('Capital and interest on the maturity date, over the next 12 months.'), { type: 'bars', series: [{ name: t('To pay'), slot: 3 }], groups })}
    <div class="cols"><section class="panel"><h2>${t('To do')}</h2><ul class="plain rowsep">${TASKS.map(([k, label]) => html`<li><a href="#admin/${k}">${t(label)}</a><strong class="${n[k] ? 'diff' : ''}">${n[k]}</strong></li>`)}</ul></section>
    <section class="panel"><h2>${t('Credits to be repaid')}</h2><strong class="mid">${usd(sum(credits, (c) => c.remaining))}</strong><p class="meta">${t('{n} active credits', { n: credits.length })}</p><a href="#admin/credits">${t('View credits')}</a></section></div>`;
}
