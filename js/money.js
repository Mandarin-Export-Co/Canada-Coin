// Cálculos puros, sin pantalla ni base de datos. Probados en tests/.
import { withdrawal as W } from './config.js';
import { t } from './i18n.js';

const DAY = 86400000;
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const isOpen = (w) => w.status === 'pending' || w.status === 'processing';

export function describeInvestment(inv, now) {
  const amount = num(inv.amount);
  const monthlyRate = num(inv.monthlyRate);
  const start = num(inv.createdAt);
  const end = num(inv.endDate);
  const duration = num(inv.duration) || Math.round((end - start) / DAY);
  const active = inv.status === 'active';
  const matured = active && end > 0 && now >= end;
  // El interés se detiene en el vencimiento; antes seguía subiendo sin límite en pantalla.
  const days = Math.min(duration, Math.max(0, (now - start) / DAY));
  const interest = (d) => amount * (monthlyRate / 100) * (d / 30);
  return {
    amount, start, end, duration, matured,
    redeemed: inv.status === 'completed',
    active: active && !matured,
    earned: round2(interest(matured ? duration : days)),
    payout: inv.status === 'completed' && inv.payout ? num(inv.payout) : round2(amount + interest(duration)),
    progress: duration ? Math.min(1, days / duration) : 1,
    daysLeft: Math.max(0, Math.ceil((end - now) / DAY)),
  };
}

export function withdrawalFee(amount, method) {
  const min = method === 'international' ? W.minFeeInternational : W.minFee;
  return round2(Math.max(amount * W.feeRate, min));
}

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

export function withdrawnToday(withdrawals, now) {
  return withdrawals.filter((w) => w.status !== 'rejected' && sameDay(w.createdAt, now))
    .reduce((s, w) => s + num(w.amount), 0);
}

// format convierte un número en texto con moneda.
export function checkWithdrawal({ amount, method, balance, withdrawals, now, format = String }) {
  if (!Number.isFinite(amount) || amount <= 0) return t('Enter a valid amount.');
  if (amount !== round2(amount)) return t('Use at most two decimals.');
  if (amount < W.min) return t('The minimum is {amount}.', { amount: format(W.min) });
  if (amount > balance) return t('The amount exceeds your available balance.');
  if (amount <= withdrawalFee(amount, method)) return t('The fee is equal to or higher than the amount. Withdraw more.');
  const left = round2(W.dailyMax - withdrawnToday(withdrawals, now));
  if (amount > left) return t('You can withdraw {amount} at most today.', { amount: format(Math.max(0, left)) });
  return null;
}

// Saldo que debería tener un usuario según sus registros. Sirve para detectar
// retiros descontados dos veces o rechazados sin devolver el dinero.
export function expectedBalance({ deposits = [], investments = [], withdrawals = [] }) {
  const sum = (list, f) => list.reduce((s, x) => s + num(f(x)), 0);
  return round2(
    sum(deposits.filter((d) => d.status === 'approved' || d.status === 'completed'), (d) => d.amount)
    - sum(investments, (i) => i.amount)
    + sum(investments.filter((i) => i.status === 'completed'), (i) => i.payout)
    - sum(withdrawals.filter((w) => w.status !== 'rejected'), (w) => w.amount),
  );
}
