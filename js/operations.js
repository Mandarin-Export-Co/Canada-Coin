// Operaciones que mueven dinero. Cada una es una sola escritura atómica y
// deja en users/{uid}/lastOperation la referencia que comprueban las reglas.
import { save } from './firebase.js';
import { t } from './i18n.js';
import { round2, withdrawalFee, describeInvestment, describeCredit } from './money.js';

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

// --- Créditos (no mueven el saldo) ---
const interestOf = (amount, rate, term) => round2(Number(amount) * (rate / 100) * (term / 12));
const addMonths = (ms, n) => {
  const d = new Date(ms); const day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.getTime();
};
const patch = (base, values) => save(Object.fromEntries(Object.entries(values).map(([k, v]) => [`${base}/${k}`, v])));
const creditPath = (uid, id) => `credits/${uid}/${id}`;

export const approveCredit = ({ uid, id, c, rate, term, admin, now }) => patch(creditPath(uid, id), {
  status: 'approved', interestRate: rate, monthlyRate: rate / 1200, term, totalInterest: interestOf(c.amount, rate, term),
  approvalDate: now, approvedBy: admin, dueDate: addMonths(now, term), updatedAt: now,
});
export const rejectCredit = ({ uid, id, reason, admin, now }) => patch(creditPath(uid, id), {
  status: 'rejected', rejectionReason: reason, rejectionDate: now, rejectedBy: admin, updatedAt: now,
});
export const editCredit = ({ uid, id, c, rate, term, dueDate, comments, admin, now }) => patch(creditPath(uid, id), {
  interestRate: rate, monthlyRate: rate / 1200, term, totalInterest: interestOf(c.amount, rate, term), dueDate, adminComments: comments, updatedAt: now, updatedBy: admin,
});
export function payCredit({ uid, id, c, amount, method, reference, date, admin, now }) {
  const d = describeCredit(c, now);
  const paid = round2(d.paid + amount);
  const done = paid >= d.total;
  return patch(creditPath(uid, id), {
    [`payments/${newId('payment')}`]: { amount, method, reference, date, registeredBy: admin, registeredAt: now },
    totalPaid: paid, status: done ? 'paid' : 'approved', updatedAt: now, ...(done ? { paidDate: now } : {}),
  });
}

// --- Identidad ---
export const setIdentity = ({ uid, status, comments, admin, now }) => patch(`users/${uid}`, {
  kycStatus: status, 'kycData/status': status, 'kycData/comments': comments, 'kycData/verifiedAt': now, 'kycData/verifiedBy': admin, updatedAt: now,
});

// --- Conversaciones: usan chatRooms, el mismo nodo del chat anterior ---
const message = (user, role, text, now) => ({ text, senderId: user.uid, senderName: role === 'admin' ? 'Support' : user.name, senderEmail: user.email, senderRole: role, type: 'text', timestamp: now });
export const openRoom = ({ user, subject, message: text, now }) => save({
  [`chatRooms/${newId('tk')}`]: {
    userId: user.uid, userName: user.name, userEmail: user.email, subject, status: 'active', assignedTo: 'admin', needsHuman: true, unreadCount: 1,
    createdAt: now, lastActivity: now, lastMessage: text, lastMessageTime: now, messages: { m1: message(user, 'user', text, now) },
  },
});
export const sendMessage = ({ roomId, user, role, text, now }) => patch(`chatRooms/${roomId}`, {
  [`messages/${newId('m')}`]: message(user, role, text, now), lastMessage: text, lastMessageTime: now, lastActivity: now,
  status: 'active', assignedTo: 'admin', unreadCount: role === 'admin' ? 0 : 1,
});
export const markRead = (roomId) => patch(`chatRooms/${roomId}`, { unreadCount: 0 });
export const closeRoom = ({ roomId, admin, now }) => patch(`chatRooms/${roomId}`, { status: 'closed', closedAt: now, closedBy: admin, unreadCount: 0 });
