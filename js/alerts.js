// Avisos calculados con los datos reales del usuario.
import { state, now } from './store.js';
import { describeInvestment, describeCredit } from './money.js';
import { usd, list, date } from './ui.js';
import { t, plan } from './i18n.js';

const DAY = 86400000;
export function alerts() {
  const out = []; const n = now();
  list(state.investments).forEach((i) => {
    const d = describeInvestment(i, n);
    if (d.matured) out.push({ at: d.end, href: '#investments', tone: 'due', text: t('{plan} has matured: {amount} ready to collect', { plan: plan(i.planType), amount: usd(d.payout) }) });
    else if (d.active && d.daysLeft <= 14) out.push({ at: n, href: '#investments', text: t('{plan} matures on {date}', { plan: plan(i.planType), date: date(d.end) }) });
  });
  list(state.withdrawals).filter((w) => n - (w.updatedAt || w.createdAt) < 30 * DAY).forEach((w) => {
    const text = { completed: 'Withdrawal of {amount} paid', approved: 'Withdrawal of {amount} approved', rejected: 'Withdrawal of {amount} rejected' }[w.status];
    if (text) out.push({ at: w.updatedAt || w.createdAt, href: '#withdrawals', tone: w.status === 'rejected' ? 'bad' : '', text: t(text, { amount: usd(w.amount) }) });
  });
  list(state.rooms).forEach((r) => {
    const last = Object.values(r.messages || {}).sort((a, b) => b.timestamp - a.timestamp)[0];
    if (last?.senderRole === 'admin' && r.status !== 'closed') out.push({ at: last.timestamp, href: '#support', text: t('Support replied to you') });
  });
  list(state.credits).forEach((c) => { const d = describeCredit(c, n); if (d.state === 'overdue') out.push({ at: c.dueDate, href: '#credits', tone: 'bad', text: t('Credit overdue: {amount} still owed', { amount: usd(d.remaining) }) }); });
  return out.sort((a, b) => b.at - a.at);
}
const key = () => `cc-seen-${state.user.uid}`;
export const seenAt = () => { try { return Number(localStorage.getItem(key())) || 0; } catch { return 0; } };
export const markSeen = () => { try { localStorage.setItem(key(), String(now())); } catch { /* sin almacenamiento */ } };
