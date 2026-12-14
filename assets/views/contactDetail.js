/** NovaCRM Contact 360° Detail Drawer View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency } from '../utils/formatters.js';
import { computeLeadScore } from '../modules/contacts.js';
import { getNotesForEntity } from '../modules/notes.js';
import { DEFAULT_TEMPLATES, renderTemplate } from '../modules/templates.js';
import { avatarPerson, badge, renderNotesSection, tagChips } from '../ui/components.js';

export function renderContactDetailDrawer(contact, db = {}, settings = {}, selectedTemplateId = 'tpl-intro') {
  if (!contact) return '<div class="empty">Contact not found</div>';
  const currency = settings.currency || 'INR';
  const score = contact.score ?? computeLeadScore(contact);
  const companyLower = String(contact.company || '').toLowerCase();
  const linkedDeals = (db.deals || []).filter(
    d => companyLower && String(d.company || '').toLowerCase() === companyLower
  );
  const notes = getNotesForEntity(db.notes || [], 'contact', contact.id);
  const tpl = DEFAULT_TEMPLATES.find(t => t.id === selectedTemplateId) || DEFAULT_TEMPLATES[0];
  const emailPreview = renderTemplate(tpl, {
    name: contact.name,
    company: contact.company || 'your team',
    owner: contact.owner || 'NovaCRM Team',
    dealName: linkedDeals[0]?.name || 'our partnership',
    closeDate: linkedDeals[0]?.close || 'next month'
  });

  return `<div class="drawer-head">
    <div>
      ${avatarPerson(contact.name)}
      <small style="color:var(--muted)">${escapeHtml(contact.company || 'Independent')} • Owner: ${escapeHtml(contact.owner || 'Unassigned')}</small>
    </div>
    <button type="button" class="btn sm" data-close-drawer="true" aria-label="Close drawer">✕</button>
  </div>
  <div style="display:flex;gap:8px;align-items:center;margin-bottom:14px">
    ${badge(contact.status)}
    <span class="badge ${score >= 70 ? 'green' : 'blue'}">Lead Score: ${score}/100</span>
    ${tagChips(contact.tags)}
  </div>
  <div class="card" style="margin-bottom:14px;padding:14px">
    <div><strong>Email:</strong> ${escapeHtml(contact.email || '—')}</div>
    <div><strong>Phone:</strong> ${escapeHtml(contact.phone || '—')}</div>
    <div><strong>Source:</strong> ${escapeHtml(contact.source || '—')}</div>
  </div>
  <h3>Linked Deals (${linkedDeals.length})</h3>
  <div style="margin-bottom:16px">
    ${linkedDeals.length
      ? linkedDeals.map(d => `<div class="deal"><strong>${escapeHtml(d.name || d.title)}</strong> — ${escapeHtml(formatCurrency(d.value, currency))} ${badge(d.stage)}</div>`).join('')
      : '<small style="color:var(--muted)">No deals linked to this company yet.</small>'}
  </div>
  <h3>Email Outreach Preview</h3>
  <div class="card" style="margin-bottom:16px;padding:12px">
    <select aria-label="Email template" data-action="changeContactTemplate" data-id="${escapeHtml(contact.id)}" style="width:100%;margin-bottom:8px;padding:6px">
      ${DEFAULT_TEMPLATES.map(t => `<option value="${t.id}" ${t.id === tpl.id ? 'selected' : ''}>${escapeHtml(t.name)}</option>`).join('')}
    </select>
    <div><strong>Subject:</strong> ${escapeHtml(emailPreview.subject)}</div>
    <pre style="white-space:pre-wrap;font:inherit;color:var(--muted);margin:8px 0 0">${escapeHtml(emailPreview.body)}</pre>
  </div>
  ${renderNotesSection(notes, 'contact', contact.id)}`;
}
