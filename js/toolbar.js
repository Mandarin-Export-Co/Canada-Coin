// Buscador, filtro y exportación. Recuerda lo escrito al cambiar los datos.
import { html } from './ui.js';
import { t } from './i18n.js';
import { icon } from './icons.js';

const memory = {};
export const toolbar = (id, statuses, all = 'All statuses') => html`<div class="tools" data-tools="${id}">
  <input type="search" placeholder="${t('Search')}" aria-label="${t('Search')}">
  <select aria-label="${t('Filter')}"><option value="">${t(all)}</option>${statuses.map(([v, label]) => html`<option value="${v}">${t(label)}</option>`)}</select>
  <button class="quiet" data-csv>${icon('download')}${t('Export CSV')}</button></div>`;

const cell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`; // evita fórmulas al abrirlo en Excel
  return `"${s.replace(/"/g, '""')}"`;
};
export const toCsv = (rows) => `\ufeff${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`;
export function downloadCsv(name, rows) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([toCsv(rows)], { type: 'text/csv' }));
  a.download = `canada-coin-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click(); URL.revokeObjectURL(a.href);
}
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
  box.querySelector('[data-csv]').onclick = () => downloadCsv(id, rows());
}
