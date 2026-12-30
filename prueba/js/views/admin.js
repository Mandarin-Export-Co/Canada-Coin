import { state, now } from '../store.js';
import { describeInvestment, expectedBalance, isOpen, round2 } from '../money.js';
import { completeWithdrawal, rejectWithdrawal, resolveDeposit, repairBalance, closeTicket } from '../operations.js';
import { html, usd, date, list, empty, openDialog, toast, explain } from '../ui.js';
import { METHODS } from './withdrawals.js';

const flat = (tree) => Object.entries(tree || {}).flatMap(([uid, items]) => list(items).map((x) => ({ ...x, uid })));
const bal = (uid) => Number(state.all.users?.[uid]?.balance) || 0;
const who = (x) => state.all.users?.[x.uid]?.name || x.userName || x.userEmail || x.uid;

function accounts() {
  const a = state.all;
  // La base de datos se comparte con otras apps: solo cuentan los usuarios con datos de Canada Coin.
  const mine = ([uid, u]) => typeof u?.balance === 'number' || a.investments?.[uid] || a.deposits?.[uid] || a.withdrawals?.[uid];
  return Object.entries(a.users || {}).filter(mine).map(([uid, u]) => {
    const data = Object.fromEntries(['deposits', 'investments', 'withdrawals'].map((k) => [k, list(a[k]?.[uid])]));
    const expected = expectedBalance(data);
    return { uid, name: u.name || u.email || uid, balance: bal(uid), expected, diff: round2(bal(uid) - expected) };
  });
}

export function view() {
  if (state.adminError) return html`<p class="notice bad">${state.adminError}</p>`;
  const a = state.all;
  if (!a || ['users', 'investments', 'withdrawals', 'deposits', 'chatRooms'].some((k) => !a[k])) return html`<p>Cargando…</p>`;
  const wds = flat(a.withdrawals).filter(isOpen).sort((x, y) => x.createdAt - y.createdAt);
  const deps = flat(a.deposits).filter((d) => d.status === 'pending');
  const inv = flat(a.investments).map((i) => describeInvestment(i, now()));
  const acc = accounts();
  const tickets = list(a.chatRooms).filter((t) => t.subject && t.status !== 'closed');
  const sum = (l, f) => round2(l.reduce((s, x) => s + (Number(f(x)) || 0), 0));
  const balances = sum(acc, (x) => x.balance);
  const matured = sum(inv.filter((i) => i.matured), (i) => i.payout);
  const running = sum(inv.filter((i) => i.active), (i) => i.payout);
  const open = sum(wds, (w) => w.amount);
  return html`<section class="hero"><p>Total que se debe a los usuarios</p><strong class="big">${usd(balances + matured + running + open)}</strong></section>
    <dl class="figures"><div><dt>Saldos</dt><dd>${usd(balances)}</dd></div><div><dt>Vencido sin cobrar</dt><dd>${usd(matured)}</dd></div>
      <div><dt>Por vencer</dt><dd>${usd(running)}</dd></div><div><dt>Retiros por pagar</dt><dd>${usd(open)}</dd></div></dl>
    <h2>Retiros por pagar</h2>${wds.length ? html`<div class="grid">${wds.map((w) => html`<article class="card"><header><h2>${who(w)}</h2><strong>${usd(w.netAmount)}</strong></header>
      <p class="meta">${METHODS[w.method]?.[0] || w.method} · ${date(w.createdAt)} · bruto ${usd(w.amount)}</p>
      <dl class="rows">${Object.entries(w.details || {}).filter(([, v]) => v).map(([k, v]) => html`<div><dt>${METHODS[w.method]?.[1][k] || k}</dt><dd>${v}</dd></div>`)}</dl>
      <div class="actions"><button class="quiet" data-act="reject" data-uid="${w.uid}" data-id="${w.id}">Rechazar</button><button class="primary" data-act="pay" data-uid="${w.uid}" data-id="${w.id}">Ya está pagado</button></div></article>`)}</div>` : empty('Nada pendiente', 'No hay retiros por pagar.')}
    ${deps.length > 0 && html`<h2>Depósitos antiguos sin resolver</h2><ul class="list">${deps.map((d) => html`<li><div><strong>${who(d)}</strong><span>${date(d.createdAt)} · ${d.method}</span></div>
      <div class="end"><strong>${usd(d.amount)}</strong><button class="quiet" data-act="deposit" data-uid="${d.uid}" data-id="${d.id}">Resolver</button></div></li>`)}</ul>`}
    <h2>Cuentas</h2><div class="scroll"><table><thead><tr><th>Usuario</th><th>Saldo</th><th>Según registros</th><th>Diferencia</th><th></th></tr></thead><tbody>
      ${acc.map((x) => html`<tr><td>${x.name}</td><td>${usd(x.balance)}</td><td>${usd(x.expected)}</td><td class="${x.diff ? 'diff' : ''}">${usd(x.diff)}</td>
      <td>${x.diff !== 0 && html`<button class="quiet" data-act="repair" data-uid="${x.uid}">Corregir</button>`}</td></tr>`)}</tbody></table></div>
    ${tickets.length > 0 && html`<h2>Consultas</h2><ul class="list">${tickets.map((t) => html`<li><div><strong>${t.subject}</strong><span>${t.userEmail} · ${date(t.createdAt)}</span><p>${t.messages?.m1?.text}</p></div>
      <button class="quiet" data-act="ticket" data-id="${t.id}">Cerrar</button></li>`)}</ul>`}`;
}

// Los retiros antiguos no indican si el importe ya se restó del saldo.
const legacy = (w) => !w.reserved && html`<label>Retiro antiguo: ¿el importe ya se descontó del saldo?<select name="deducted"><option value="">Elige…</option><option value="yes">Sí</option><option value="no">No</option></select></label>`;
const deducted = (w, data) => (w.reserved ? true : data.deducted === 'yes' ? true : data.deducted === 'no' ? false : null);

const ACTIONS = {
  pay(uid, id) {
    const w = state.all.withdrawals[uid][id];
    openDialog({
      title: 'Marcar como pagado', action: 'Confirmar pago',
      body: html`<p>Confirma solo si ya enviaste <strong>${usd(w.netAmount)}</strong> a ${who({ ...w, uid })}. Esta app no envía dinero.</p>${legacy(w)}`,
      submit: async (data) => {
        const done = deducted(w, data);
        if (done === null) return 'Indica si el importe ya se descontó.';
        if (!done && bal(uid) < w.amount) return 'El saldo no alcanza para descontar este retiro.';
        await completeWithdrawal({ uid, id, w, balance: bal(uid), alreadyDeducted: done, now: now() });
        toast('Retiro marcado como pagado.');
        return null;
      },
    });
  },
  reject(uid, id) {
    const w = state.all.withdrawals[uid][id];
    openDialog({
      title: 'Rechazar retiro', action: 'Rechazar',
      body: html`<p>Si el importe estaba descontado, <strong>${usd(w.amount)}</strong> vuelven al saldo del usuario.</p>${legacy(w)}<label>Motivo<input name="reason" maxlength="200"></label>`,
      submit: async (data) => {
        const done = deducted(w, data);
        if (done === null) return 'Indica si el importe ya se descontó.';
        if (!data.reason.trim()) return 'Escribe el motivo; el usuario lo verá.';
        await rejectWithdrawal({ uid, id, w, balance: bal(uid), alreadyDeducted: done, reason: data.reason.trim(), now: now() });
        toast('Retiro rechazado.');
        return null;
      },
    });
  },
  deposit(uid, id) {
    const d = state.all.deposits[uid][id];
    openDialog({
      title: 'Resolver depósito', action: 'Guardar',
      body: html`<p>${usd(d.amount)} de ${who({ ...d, uid })}. Comprueba en tu banco si llegó.</p><label>Resultado<select name="r"><option value="">Elige…</option><option value="yes">Llegó: sumar al saldo</option><option value="no">No llegó: rechazar</option></select></label>`,
      submit: async ({ r }) => {
        if (!r) return 'Elige un resultado.';
        await resolveDeposit({ uid, id, d, balance: bal(uid), approve: r === 'yes', now: now() });
        toast('Depósito resuelto.');
        return null;
      },
    });
  },
  repair(uid) {
    const x = accounts().find((c) => c.uid === uid);
    if (list(state.all.withdrawals[uid]).some((w) => isOpen(w) && !w.reserved)) { toast('Resuelve primero los retiros antiguos pendientes de este usuario.', true); return; }
    openDialog({
      title: 'Corregir saldo', action: 'Corregir',
      body: html`<p>${x.name} tiene ${usd(x.balance)} y sus registros suman ${usd(x.expected)}. Revisa sus retiros antes de corregir.</p>
        <label>Saldo correcto en USD<input name="target" type="number" step="0.01" min="0" value="${Math.max(0, x.expected)}"></label><label>Motivo<input name="reason" maxlength="200"></label>`,
      submit: async ({ target, reason }) => {
        const t = Number(target);
        if (target === '' || !Number.isFinite(t) || t < 0) return 'Escribe un saldo válido.';
        if (!reason.trim()) return 'Escribe el motivo.';
        await repairBalance({ uid, balance: bal(uid), target: round2(t), reason: reason.trim(), now: now() });
        toast('Saldo corregido.');
        return null;
      },
    });
  },
  ticket: (_, id) => closeTicket(id).catch((e) => toast(explain(e), true)),
};

export const bind = (root) => root.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => ACTIONS[b.dataset.act](b.dataset.uid, b.dataset.id); });
