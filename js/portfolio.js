// Resume las posiciones de un usuario. Solo cálculos.
import { describeInvestment, describeCredit, isOpen, round2 } from './money.js';

const DAY = 86400000;
const list = (o) => Object.entries(o || {}).map(([id, v]) => ({ ...v, id }));
const sum = (a, f) => round2(a.reduce((s, x) => s + (Number(f(x)) || 0), 0));

export function summarize(s, now) {
  const positions = list(s.investments).map((i) => ({ id: i.id, i, d: describeInvestment(i, now) }));
  const active = positions.filter((p) => p.d.active); const matured = positions.filter((p) => p.d.matured);
  const principal = sum(active, (p) => p.d.amount); const interest = sum(active, (p) => p.d.earned); const ready = sum(matured, (p) => p.d.payout);
  return {
    positions, active, matured, principal, interest, ready,
    balance: s.balance, total: round2(s.balance + principal + interest + ready),
    pending: sum(list(s.withdrawals).filter(isOpen), (w) => w.amount),
    credits: list(s.credits).map((c) => ({ id: c.id, c, d: describeCredit(c, now) })),
  };
}

const valueOf = ({ i, d }, at) => {
  if (at < d.start || i.status === 'cancelled' || (d.redeemed && at >= (i.redeemedAt || d.end))) return 0;
  const days = Math.min(d.duration, (at - d.start) / DAY);
  return d.amount + d.amount * ((Number(i.monthlyRate) || 0) / 100) * (days / 30);
};
export const valueAt = (positions, at) => round2(positions.reduce((s, p) => s + valueOf(p, at), 0));

// Valor de las inversiones desde la primera hasta el último vencimiento.
export function valueSeries(positions, now) {
  if (!positions.length) return null;
  const t0 = Math.min(...positions.map((p) => p.d.start)); const t1 = Math.max(now, ...positions.map((p) => p.d.end));
  if (!(t1 > t0)) return null;
  const marks = new Set([now]);
  for (let k = 0; k <= 90; k += 1) marks.add(t0 + ((t1 - t0) * k) / 90);
  positions.forEach((p) => { [p.d.start, p.d.start - 1, p.d.end, p.i.redeemedAt, p.i.redeemedAt && p.i.redeemedAt - 1].forEach((x) => { if (x >= t0 && x <= t1) marks.add(x); }); });
  const points = [...marks].sort((a, b) => a - b).map((x) => ({ t: x, v: valueAt(positions, x) }));
  const table = Array.from({ length: 9 }, (_, k) => t0 + ((t1 - t0) * k) / 8).concat(now).sort((a, b) => a - b).map((x) => ({ t: x, v: valueAt(positions, x) }));
  return { type: 'line', points, table, today: now };
}

// Dinero disponible en una fecha: el saldo más lo que habrá vencido.
export const availableBy = (p, at) => round2(p.balance + sum(p.positions.filter((x) => (x.d.active || x.d.matured) && x.d.end <= at), (x) => x.d.payout));

export function schedule(c, d) {
  const start = c.approvalDate || c.createdAt; let left = d.paid; let assigned = 0;
  return Array.from({ length: d.term }, (_, k) => {
    const amount = k === d.term - 1 ? round2(d.total - assigned) : d.monthly; assigned = round2(assigned + amount);
    const paid = Math.min(amount, Math.max(0, left)); left = round2(left - amount);
    const due = new Date(start); const day = due.getDate(); due.setDate(1); due.setMonth(due.getMonth() + k + 1);
    due.setDate(Math.min(day, new Date(due.getFullYear(), due.getMonth() + 1, 0).getDate()));
    return { n: k + 1, due: +due, amount, paid: round2(paid) };
  });
}
