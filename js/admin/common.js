// Piezas compartidas por todas las secciones del panel.
import { state } from '../store.js';
import { html, list, badge } from '../ui.js';
import { t } from '../i18n.js';

export const flat = (tree) => Object.entries(tree || {}).flatMap(([uid, items]) => list(items).map((x) => ({ ...x, uid })));
export const userOf = (uid) => state.all.users?.[uid] || {};
export const balanceOf = (uid) => Number(userOf(uid).balance) || 0;
export const nameOf = (x) => userOf(x.uid).name || x.userName || x.userEmail || x.uid;
export const kycBadge = (uid) => {
  const s = userOf(uid).kycStatus;
  return s === 'verified' ? badge('approved', t('Identity verified')) : badge(s === 'rejected' ? 'rejected' : 'pending', t('Identity not verified'));
};

// Buscador, filtro de estado y exportación. Recuerda lo escrito al cambiar los datos.
const memory = {};
export const toolbar = (id, statuses) => html`<div class="tools" data-tools="${id}">
  <input type="search" placeholder="${t('Search')}" aria-label="${t('Search')}">
  <select aria-label="${t('Status')}"><option value="">${t('All statuses')}</option>${statuses.map(([v, label]) => html`<option value="${v}">${t(label)}</option>`)}</select>
  <button class="quiet" data-csv>${t('Export CSV')}</button></div>`;

const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`; // evita fórmulas al abrirlo en Excel
  return `"${s.replace(/"/g, '""')}"`;
};
export const toCsv = (rows) => `\ufeff${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`;

export function bindToolbar(root, id, rows) {
  const box = root.querySelector(`[data-tools="${id}"]`);
  if (!box) return;
  const [q, s] = [box.querySelector('input'), box.querySelector('select')];
  const saved = memory[id] || { q: '', s: '' };
  q.value = saved.q; s.value = saved.s;
  const apply = () => {
    memory[id] = { q: q.value, s: s.value };
    root.querySelectorAll(`[data-row="${id}"]`).forEach((el) => {
      el.hidden = !el.textContent.toLowerCase().includes(q.value.trim().toLowerCase()) || (s.value !== '' && el.dataset.status !== s.value);
    });
  };
  q.oninput = apply; s.onchange = apply; apply();
  box.querySelector('[data-csv]').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toCsv(rows())], { type: 'text/csv' }));
    a.download = `canada-coin-${id}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };
}

export const onAct = (root, actions) => root.querySelectorAll('[data-act]').forEach((b) => { b.onclick = () => actions[b.dataset.act](b.dataset.uid, b.dataset.id); });
export const btn = (act, label, x, primary) => html`<button class="${primary ? 'primary' : 'quiet'}" data-act="${act}" data-uid="${x.uid}" data-id="${x.id}">${label}</button>`;
