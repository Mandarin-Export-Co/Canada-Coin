import { state, now } from '../store.js';
import { expectedBalance, isOpen, round2 } from '../money.js';
import { repairBalance } from '../operations.js';
import { html, usd, list, openDialog, toast } from '../ui.js';
import { t } from '../i18n.js';
import { balanceOf, toolbar, bindToolbar, onAct, btn } from './common.js';

export function accounts() {
  const a = state.all;
  // La base de datos se comparte con otras apps: solo cuentan los usuarios con datos de Canada Coin.
  const mine = ([uid, u]) => typeof u?.balance === 'number' || a.investments?.[uid] || a.deposits?.[uid] || a.withdrawals?.[uid] || a.credits?.[uid];
  return Object.entries(a.users).filter(mine).map(([uid, u]) => {
    const expected = expectedBalance(Object.fromEntries(['deposits', 'investments', 'withdrawals'].map((k) => [k, list(a[k]?.[uid])])));
    return { uid, id: uid, name: u.name || u.email || uid, email: u.email, country: u.country, phone: u.phone, kyc: u.kycStatus, balance: balanceOf(uid), expected, diff: round2(balanceOf(uid) - expected) };
  });
}

export const view = () => html`${toolbar('users', [['match', 'Matches'], ['diff', 'Does not match']])}<div class="scroll panel flush"><table><thead><tr><th>${t('User')}</th><th>${t('Balance')}</th><th>${t('From records')}</th><th>${t('Difference')}</th><th></th></tr></thead><tbody>
  ${accounts().map((x) => html`<tr data-row="users" data-status="${x.diff ? 'diff' : 'match'}"><td><strong>${x.name}</strong><br><span class="meta">${[x.email, x.country, x.phone].filter(Boolean).join(' · ')}</span></td><td>${usd(x.balance)}</td><td>${usd(x.expected)}</td><td class="${x.diff ? 'diff' : ''}">${usd(x.diff)}</td>
  <td>${x.diff !== 0 && btn('repair', t('Correct'), x)}</td></tr>`)}</tbody></table></div>`;

const ACTIONS = {
  repair(uid) {
    const x = accounts().find((c) => c.uid === uid);
    if (list(state.all.withdrawals[uid]).some((w) => isOpen(w) && !w.reserved)) { toast(t('First resolve this user’s old pending withdrawals.'), true); return; }
    openDialog({
      title: t('Correct balance'), action: t('Correct'),
      body: html`<p>${t('{name} has {balance} and the records add up to {expected}. Review the withdrawals before correcting.', { name: x.name, balance: usd(x.balance), expected: usd(x.expected) })}</p>
        <label>${t('Correct balance in USD')}<input name="target" type="number" step="0.01" min="0" value="${Math.max(0, x.expected)}"></label><label>${t('Reason')}<input name="reason" maxlength="200"></label>`,
      submit: async ({ target, reason }) => {
        const value = Number(target);
        if (target === '' || !Number.isFinite(value) || value < 0) return t('Enter a valid balance.');
        if (!reason.trim()) return t('Enter the reason.');
        await repairBalance({ uid, balance: balanceOf(uid), target: round2(value), reason: reason.trim(), now: now() });
        toast(t('Balance corrected.'));
        return null;
      },
    });
  },
};

export function bind(root) {
  onAct(root, ACTIONS);
  bindToolbar(root, 'users', () => [[t('User'), t('Email'), t('Country'), t('Phone'), t('Identity'), t('Balance'), t('From records'), t('Difference')],
    ...accounts().map((x) => [x.name, x.email, x.country, x.phone, x.kyc, x.balance, x.expected, x.diff])]);
}
