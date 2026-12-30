import { state, now } from '../store.js';
import { describeInvestment, describeCredit, isOpen, round2 } from '../money.js';
import { html, usd, list } from '../ui.js';
import { t } from '../i18n.js';
import { flat } from './common.js';
import { accounts } from './users.js';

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
  const n = pending();
  const TASKS = [['withdrawals', 'Withdrawals to pay'], ['deposits', 'Deposits to review'], ['credits', 'Credits to review or overdue'], ['identity', 'Identities to verify'], ['users', 'Accounts that do not match'], ['chat', 'Unread conversations']];
  return html`<section class="hero"><p>${t('Total owed to users')}</p><strong class="big">${usd(balances + matured + running + open)}</strong></section>
    <dl class="figures"><div><dt>${t('Balances')}</dt><dd>${usd(balances)}</dd></div><div><dt>${t('Matured, not collected')}</dt><dd>${usd(matured)}</dd></div>
      <div><dt>${t('Not matured')}</dt><dd>${usd(running)}</dd></div><div><dt>${t('Withdrawals to pay')}</dt><dd>${usd(open)}</dd></div>
      <div><dt>${t('Credits to be repaid')}</dt><dd>${usd(sum(credits, (c) => c.remaining))}</dd></div></dl>
    <h2>${t('To do')}</h2><ul class="list">${TASKS.map(([k, label]) => html`<li><a href="#admin/${k}">${t(label)}</a><strong class="${n[k] ? 'diff' : ''}">${n[k]}</strong></li>`)}</ul>`;
}
