import { state, now } from '../store.js';
import { setIdentity } from '../operations.js';
import { html, date, badge, empty, openDialog, toast, link } from '../ui.js';
import { t } from '../i18n.js';
import { toolbar, bindToolbar, onAct, btn } from './common.js';

const ORDER = ['pending', 'rejected', 'verified'];
const all = () => Object.entries(state.all.users).filter(([, u]) => u?.kycStatus || u?.kycData).map(([uid, u]) => ({ uid, id: uid, ...u, k: u.kycData || {}, s: u.kycStatus || 'pending' }))
  .sort((a, b) => ORDER.indexOf(a.s) - ORDER.indexOf(b.s));
const STATUS = { pending: ['pending', 'Pending'], verified: ['approved', 'Verified'], rejected: ['rejected', 'Rejected'] };
const FIELDS = [['fullName', 'Full name'], ['idType', 'Document type'], ['idNumber', 'Document number'], ['idCountry', 'Country of issue'], ['birthdate', 'Date of birth'], ['address', 'Address']];
const docs = (k) => Object.values(k.documents || {}).filter((d) => d?.url);

export function view() {
  const items = all();
  return html`${toolbar('identity', ORDER.map((s) => [s, STATUS[s][1]]))}${items.length ? html`<div class="grid">${items.map((u) => html`<article class="card" data-row="identity" data-status="${u.s}">
    <header><h2>${u.name || u.email}</h2>${badge(STATUS[u.s]?.[0] || 'pending', t(STATUS[u.s]?.[1] || u.s))}</header><p class="meta">${[u.email, u.country, u.phone].filter(Boolean).join(' · ')}</p>
    <dl class="rows">${FIELDS.filter(([f]) => u.k[f]).map(([f, label]) => html`<div><dt>${t(label)}</dt><dd>${u.k[f]}</dd></div>`)}</dl>
    ${docs(u.k).length ? html`<ul class="plain">${docs(u.k).map((d) => html`<li>${link(d.url, d.name || t('Document'))}</li>`)}</ul>` : html`<p class="meta">${t('No documents sent.')}</p>`}
    ${u.k.verifiedAt && html`<p class="meta">${t('Reviewed {date}', { date: date(u.k.verifiedAt) })}${u.k.comments ? ` · ${u.k.comments}` : ''}</p>`}
    <div class="actions">${u.s !== 'rejected' && btn('reject', t('Reject'), u)}${u.s !== 'verified' && btn('verify', t('Verify'), u, true)}</div></article>`)}</div>` : empty(t('Nothing pending'), t('No one has sent documents.'))}`;
}

const review = (uid, status) => {
  const u = state.all.users[uid];
  const ok = status === 'verified';
  openDialog({
    title: ok ? t('Verify identity') : t('Reject identity'), action: ok ? t('Verify') : t('Reject'),
    body: html`<p>${u.name || u.email}</p>${ok && !docs(u.kycData || {}).length && html`<p class="notice due">${t('This person has not sent any document.')}</p>`}<label>${ok ? t('Notes (optional)') : t('Reason')}<input name="comments" maxlength="300"></label>`,
    submit: async ({ comments }) => {
      if (!ok && !comments.trim()) return t('Enter the reason.');
      await setIdentity({ uid, status, comments: comments.trim(), admin: state.user.email, now: now() });
      toast(t('Identity updated.'));
      return null;
    },
  });
};

export function bind(root) {
  onAct(root, { verify: (uid) => review(uid, 'verified'), reject: (uid) => review(uid, 'rejected') });
  bindToolbar(root, 'identity', () => [[t('User'), t('Email'), t('Status'), t('Date')], ...all().map((u) => [u.name, u.email, u.s, u.k.verifiedAt ? new Date(u.k.verifiedAt).toISOString() : ''])]);
}
