import { t, locale, getLang, LANGS } from './i18n.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const out = (v) => (v instanceof Safe ? v.s : Array.isArray(v) ? v.map(out).join('')
  : v === null || v === undefined || v === false ? '' : String(v).replace(/[&<>"']/g, (c) => ESC[c]));
// Plantilla que escapa todo lo que viene de la base de datos.
export const html = (parts, ...vals) => new Safe(parts.reduce((s, p, i) => s + out(vals[i - 1]) + p));

export const raw = (s) => new Safe(s); // solo para texto generado por la propia app
const money = () => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'USD', currencyDisplay: 'code', useGrouping: 'always' });
export const usd = (n) => money().format(Number(n) || 0);
export const date = (ms) => (ms ? new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const list = (obj) => Object.entries(obj || {}).map(([id, v]) => ({ ...v, id }))
  .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

export const STATUS = {
  pending: ['Pending', 'wait'], processing: ['Processing', 'wait'], approved: ['Approved', 'ok'],
  completed: ['Paid', 'ok'], rejected: ['Rejected', 'bad'], cancelled: ['Cancelled', ''],
};
export const badge = (status, label) => {
  const [text, tone] = STATUS[status] || [status || '—', ''];
  return html`<span class="badge ${tone}">${label || t(text)}</span>`;
};
export const empty = (title, text) => html`<div class="empty"><strong>${title}</strong><p>${text}</p></div>`;

let timer;
export function toast(text, bad = false) {
  const el = document.getElementById('toast');
  el.textContent = text; el.className = `show ${bad ? 'bad' : ''}`;
  clearTimeout(timer); timer = setTimeout(() => { el.className = ''; }, 5000);
}

// Muestra un formulario modal. submit devuelve un texto de error o nada.
export function openDialog({ title, body, action, submit }) {
  const d = document.getElementById('dialog');
  d.innerHTML = html`<form method="dialog" novalidate><h2>${title}</h2>${body}<p class="error" role="alert"></p>
    <div class="actions"><button type="button" class="quiet" data-close>${action ? t('Cancel') : t('Close')}</button>${action && html`<button class="primary">${action}</button>`}</div></form>`;
  const form = d.querySelector('form');
  d.querySelector('[data-close]').onclick = () => d.close();
  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.actions .primary');
    if (!btn || btn.disabled) return;
    const err = form.querySelector('.error');
    btn.disabled = true; err.textContent = '';
    try {
      const problem = await submit(Object.fromEntries(new FormData(form)));
      if (problem) err.textContent = problem; else d.close();
    } catch (x) { err.textContent = explain(x); }
    btn.disabled = false;
  };
  d.showModal();
  return form;
}

export function explain(e) {
  const code = String(e?.code || e?.message || '');
  if (/permission|PERMISSION/.test(code)) return t('Firebase rejected the operation. No money was moved. Reload the page and try again.');
  if (/network/i.test(code)) return t('No connection. Nothing was saved.');
  if (/too-many/.test(code)) return t('Too many attempts. Wait a few minutes.');
  if (/weak-password/.test(code)) return t('Choose a stronger password.');
  if (/^auth\//.test(code)) return t('Incorrect email or password.');
  return e?.message || t('The operation could not be completed.');
}

export const langPicker = (short) => html`<select class="lang" aria-label="${t('Language')}">${Object.entries(LANGS).map(([k, name]) => html`<option value="${k}" ${k === getLang() ? html`selected` : ''}>${short ? k.toUpperCase() : name}</option>`)}</select>`;

// Solo enlaza direcciones https: una dirección guardada por un usuario podría ser javascript:
export const link = (url, text) => (/^https:\/\//i.test(url || '') ? html`<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>` : '');
export const bubbles = (room, side) => html`<div class="bubbles" tabindex="0" aria-label="${t('Messages')}">${Object.values(room.messages || {}).sort((a, b) => a.timestamp - b.timestamp).map((m) => {
  const mine = side === 'admin' ? m.senderRole !== 'user' : m.senderRole === 'user';
  const who = { admin: t('Support'), bot: t('Automatic assistant') }[m.senderRole] || m.senderName || room.userName;
  return html`<div class="bubble ${mine ? 'mine' : ''}"><span>${who} · ${new Date(m.timestamp).toLocaleString(locale(), { dateStyle: 'short', timeStyle: 'short' })}</span><p>${m.text}</p></div>`;
})}</div>`;
