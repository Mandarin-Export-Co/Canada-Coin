// Gráficos en SVG, sin librerías. chart() deja el hueco; drawCharts() dibuja al ancho real.
import { html, raw, usd, date } from './ui.js';
import { t, locale } from './i18n.js';

const specs = new Map();
const compact = (n) => new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const H = 240; const PAD = { l: 48, r: 12, t: 12, b: 26 };

function ticks(max) {
  if (max <= 0) return [0, 1];
  const raw10 = max / 4; const p = 10 ** Math.floor(Math.log10(raw10));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw10);
  return Array.from({ length: Math.ceil(max / step - 1e-9) + 1 }, (_, i) => i * step);
}

// spec: { type:'line', points:[{t,v}], today } o { type:'bars', series:[{name,slot}], groups:[{label,title,values}] }
export function chart(id, title, note, spec) {
  specs.set(id, spec);
  const table = spec.type === 'line'
    ? html`<tr><th>${t('Date')}</th><th>${t('Value')}</th></tr>${spec.table.map((p) => html`<tr><td>${date(p.t)}</td><td>${usd(p.v)}</td></tr>`)}`
    : html`<tr><th>${t('Month')}</th>${spec.series.map((s) => html`<th>${s.name}</th>`)}</tr>${spec.groups.map((g) => html`<tr><td>${g.title}</td>${g.values.map((v) => html`<td>${usd(v)}</td>`)}</tr>`)}`;
  return html`<figure class="panel chart"><figcaption><h2>${title}</h2>${note && html`<p>${note}</p>`}</figcaption>
    ${spec.type === 'bars' && spec.series.length > 1 && html`<ul class="legend">${spec.series.map((s) => html`<li><i class="k${s.slot}"></i>${s.name}</li>`)}</ul>`}
    <div class="plot" data-chart="${id}" role="img" aria-label="${title}"></div>
    <details><summary>${t('View as table')}</summary><div class="scroll"><table>${table}</table></div></details></figure>`;
}

function axis(w, ts, y) {
  return ts.map((v) => `<line class="gridline" x1="${PAD.l}" x2="${w - PAD.r}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${PAD.l - 8}" y="${y(v) + 4}" text-anchor="end">${compact(v)}</text>`).join('');
}

function drawLine(el, { points, today }) {
  const w = el.clientWidth; const ts = ticks(Math.max(...points.map((p) => p.v)));
  const [t0, t1] = [points[0].t, points[points.length - 1].t];
  const x = (v) => PAD.l + ((v - t0) / (t1 - t0 || 1)) * (w - PAD.l - PAD.r);
  const y = (v) => H - PAD.b - (v / ts[ts.length - 1]) * (H - PAD.t - PAD.b);
  const path = (ps) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
  const past = points.filter((p) => p.t <= today); const future = points.filter((p) => p.t >= today);
  const n = w < 480 ? 3 : 5;
  const fmt = new Intl.DateTimeFormat(locale(), { month: 'short', year: '2-digit' });
  const labels = Array.from({ length: n }, (_, i) => t0 + ((t1 - t0) * i) / (n - 1))
    .map((v, i) => `<text class="tick" x="${x(v)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${fmt.format(v)}</text>`).join('');
  const area = past.length > 1 ? `<path class="area" d="${path(past)}L${x(past[past.length - 1].t)} ${y(0)}L${x(past[0].t)} ${y(0)}Z"/>` : '';
  const tx = x(today);
  el.innerHTML = `<svg width="${w}" height="${H}">${axis(w, ts, y)}${labels}${area}<path class="line" d="${path(past)}"/><path class="line plan" d="${path(future)}"/>
    ${today > t0 && today < t1 ? `<line class="today" x1="${tx}" x2="${tx}" y1="${PAD.t}" y2="${H - PAD.b}"/><text class="tick strong" x="${tx + (tx > w - 90 ? -6 : 6)}" y="${PAD.t + 10}" text-anchor="${tx > w - 90 ? 'end' : 'start'}">${t('Today')}</text>` : ''}
    <g class="cursor" hidden><line x1="0" x2="0" y1="${PAD.t}" y2="${H - PAD.b}"/><circle r="5"/></g></svg><div class="tip" hidden></div>`;
  const cursor = el.querySelector('.cursor'); const tip = el.querySelector('.tip');
  el.onpointermove = (e) => {
    const at = t0 + ((e.clientX - el.getBoundingClientRect().left - PAD.l) / (w - PAD.l - PAD.r)) * (t1 - t0);
    const p = points.reduce((a, b) => (Math.abs(b.t - at) < Math.abs(a.t - at) ? b : a));
    cursor.removeAttribute('hidden');
    cursor.querySelector('line').setAttribute('transform', `translate(${x(p.t)})`);
    cursor.querySelector('circle').setAttribute('cx', x(p.t)); cursor.querySelector('circle').setAttribute('cy', y(p.v));
    showTip(tip, x(p.t), y(p.v), w, html`<strong>${usd(p.v)}</strong><span>${date(p.t)}${p.t > today ? `, ${t('scheduled')}` : ''}</span>`);
  };
  el.onpointerleave = () => { cursor.setAttribute('hidden', ''); tip.hidden = true; };
}

function drawBars(el, { series, groups }) {
  const w = el.clientWidth; const ts = ticks(Math.max(0, ...groups.flatMap((g) => g.values)));
  const y = (v) => H - PAD.b - (v / ts[ts.length - 1]) * (H - PAD.t - PAD.b);
  const band = (w - PAD.l - PAD.r) / groups.length;
  const bw = Math.min(24, (band - 8) / series.length - 2);
  const every = Math.ceil(groups.length / (w < 480 ? 5 : 12));
  const bar = (v, slot, x) => {
    if (v <= 0) return '';
    const top = Math.min(y(v), H - PAD.b - 2); const r = Math.min(4, bw / 2, H - PAD.b - top);
    return `<path class="s${slot}" d="M${x} ${H - PAD.b}V${top + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${H - PAD.b}Z"/>`;
  };
  el.innerHTML = `<svg width="${w}" height="${H}">${axis(w, ts, y)}${groups.map((g, i) => {
    const cx = PAD.l + band * (i + 0.5); const total = series.length * bw + (series.length - 1) * 2;
    return `<g data-i="${i}"><rect class="hit" x="${cx - band / 2}" y="0" width="${band}" height="${H - PAD.b}"/>${series.map((s, k) => bar(g.values[k], s.slot, cx - total / 2 + k * (bw + 2))).join('')}</g>
      ${i % every === 0 ? `<text class="tick" x="${cx}" y="${H - 6}" text-anchor="middle">${html`${g.label}`}</text>` : ''}`;
  }).join('')}</svg><div class="tip" hidden></div>`;
  const tip = el.querySelector('.tip');
  el.onpointermove = (e) => {
    const g = groups[e.target.closest?.('[data-i]')?.dataset.i];
    if (!g) { tip.hidden = true; return; }
    const i = groups.indexOf(g);
    showTip(tip, PAD.l + band * (i + 0.5), y(Math.max(...g.values)), w, html`<span>${g.title}</span>${series.map((s, k) => html`<strong>${series.length > 1 ? html`<i class="k${s.slot}"></i>${s.name} ` : ''}${usd(g.values[k])}</strong>`)}`);
  };
  el.onpointerleave = () => { tip.hidden = true; };
}

function showTip(tip, x, y, w, content) {
  tip.innerHTML = content; tip.hidden = false;
  tip.style.left = `${Math.min(Math.max(0, x - tip.offsetWidth / 2), w - tip.offsetWidth)}px`;
  tip.style.top = `${Math.max(0, y - tip.offsetHeight - 12)}px`;
}

export function drawCharts(root) {
  root.querySelectorAll('[data-chart]').forEach((el) => {
    const spec = specs.get(el.dataset.chart);
    if (!el.clientWidth || !spec) return;
    if (spec.type === 'line') drawLine(el, spec); else drawBars(el, spec);
  });
}

// Composición: una barra dividida. Cada parte lleva nombre y valor, no solo color.
export const composition = (parts) => {
  const shown = parts.filter((p) => p.value > 0);
  return html`<div class="strip" aria-hidden="true">${shown.map((p) => raw(`<i class="s${p.slot}" style="flex-grow:${p.value}"></i>`))}</div>
    <dl class="parts">${parts.map((p) => html`<div><dt><i class="k${p.slot}"></i>${p.name}</dt><dd>${usd(p.value)}</dd></div>`)}</dl>`;
};

export function months(from, count) {
  const d = new Date(from); d.setDate(1); d.setHours(0, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const a = new Date(d.getFullYear(), d.getMonth() + i, 1); const b = new Date(d.getFullYear(), d.getMonth() + i + 1, 1);
    return { from: +a, to: +b, label: a.toLocaleDateString(locale(), { month: 'short' }), title: a.toLocaleDateString(locale(), { month: 'long', year: 'numeric' }) };
  });
}
