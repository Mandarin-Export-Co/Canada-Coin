// Operaciones que mueven dinero. Cada una es una sola escritura atómica y
// deja en users/{uid}/lastOperation la referencia que comprueban las reglas.
import { save } from './firebase.js';
import { t } from './i18n.js';
import { round2, withdrawalFee, describeInvestment } from './money.js';

export const newId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
const balanceOp = (uid, balance, type, id, now) => ({
  [`users/${uid}/balance`]: round2(balance),
  [`users/${uid}/updatedAt`]: now,
  [`users/${uid}/lastOperation`]: { type, id, at: now },
});

export function redeemInvestment({ uid, balance, id, investment, now }) {
  const { payout, matured } = describeInvestment(investment, now);
  if (!matured) throw new Error(t('This investment has not matured yet.'));
  const base = `investments/${uid}/${id}`;
  return save({
    [`${base}/status`]: 'completed',
    [`${base}/payout`]: payout,
    [`${base}/redeemedAt`]: now,
    ...balanceOp(uid, balance + payout, 'redeem', id, now),
  });
}

export function requestWithdrawal({ user, balance, amount, method, details, now }) {
  const id = newId('wd');
  const fee = withdrawalFee(amount, method);
  return save({
    [`withdrawals/${user.uid}/${id}`]: {
      amount, fee, netAmount: round2(amount - fee), method, details,
      status: 'pending', reserved: true, userId: user.uid, userEmail: user.email,
      userName: user.name, createdAt: now, updatedAt: now,
    },
    ...balanceOp(user.uid, balance - amount, 'withdrawal', id, now),
  });
}

// --- Administración ---
export function completeWithdrawal({ uid, id, w, balance, alreadyDeducted, now }) {
  const base = `withdrawals/${uid}/${id}`;
  return save({
    [`${base}/status`]: 'completed', [`${base}/updatedAt`]: now,
    ...(alreadyDeducted ? {} : balanceOp(uid, balance - w.amount, 'deduct', id, now)),
  });
}

export function rejectWithdrawal({ uid, id, w, balance, alreadyDeducted, reason, now }) {
  const base = `withdrawals/${uid}/${id}`;
  return save({
    [`${base}/status`]: 'rejected', [`${base}/reason`]: reason, [`${base}/updatedAt`]: now,
    ...(alreadyDeducted ? balanceOp(uid, balance + w.amount, 'refund', id, now) : {}),
  });
}

export function resolveDeposit({ uid, id, d, balance, approve, now }) {
  const base = `deposits/${uid}/${id}`;
  return save({
    [`${base}/status`]: approve ? 'approved' : 'rejected', [`${base}/updatedAt`]: now,
    ...(approve ? balanceOp(uid, balance + Number(d.amount), 'deposit', id, now) : {}),
  });
}

export function repairBalance({ uid, balance, target, reason, now }) {
  const id = newId('adj');
  return save({
    [`transactions/${uid}/${id}`]: { type: 'adjustment', amount: round2(target - balance), description: 'Balance correction', reason, status: 'completed', createdAt: now },
    ...balanceOp(uid, target, 'adjust', id, now),
  });
}

// Las consultas usan chatRooms, el mismo nodo del chat anterior.
export const sendTicket = ({ user, subject, message, now }) => save({
  [`chatRooms/${newId('tk')}`]: {
    userId: user.uid, userName: user.name, userEmail: user.email, subject, status: 'open', createdAt: now, updatedAt: now,
    messages: { m1: { text: message, senderId: user.uid, senderRole: 'user', type: 'text', timestamp: now } },
  },
});
export const closeTicket = (id) => save({ [`chatRooms/${id}/status`]: 'closed' });
