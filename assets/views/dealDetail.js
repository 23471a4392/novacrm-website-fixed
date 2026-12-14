/** NovaCRM Deal 360 Detail Drawer View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatDate } from '../utils/formatters.js';
import { DEAL_STAGE_CONFIG, getStageProbability } from '../core/config.js';
import { getNotesForEntity } from '../modules/notes.js';
import { badge, renderNotesSection } from '../ui/components.js';

/** Render a deal 360 drawer with stage progression buttons, linked contact & quotes, outcome controls, and notes. */
export function renderDealDetailDrawer(deal, db = {}, settings = {}) {
  if (!deal) return '<div class="empty">Deal not found</div>';
  const currency = settings.currency || db.settings?.currency || 'INR';
  const prob = deal.probability != null ? Number(deal.probability) : getStageProbability(deal.stage);
  const weighted = (Number(deal.value || 0) * Math.max(0, Math.min(100, prob))) / 100;
  const contact = (db.contacts || []).find(c => c.id === deal.contactId) || null;
  const linkedQuotes = (db.quotes || []).filter(q => q.dealId === deal.id);
  const notes = getNotesForEntity(db.notes || [], 'deal', deal.id);

  return `<div class="drawer-head">
    <div>
      <h2 style="margin:0">${escapeHtml(deal.title)}</h2>
      <small style="color:var(--muted)">Owner: ${escapeHtml(deal.owner || 'Unassigned')}${deal.closeDate ? ` • Target Close: ${escapeHtml(formatDate(deal.closeDate))}` : ''}</small>
    </div>
    <button type="button" class="btn sm" data-close-drawer="true" aria-label="Close drawer">✕</button>
  </div>
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
    ${badge(deal.stage)}
    <span class="badge blue">Value: ${escapeHtml(formatCurrency(deal.value, currency))}</span>
    <span class="badge green">Weighted: ${escapeHtml(formatCurrency(weighted, currency))} (${prob}%)</span>
  </div>
  <h3>Stage Progression</h3>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:16px">
    ${DEAL_STAGE_CONFIG.map(s => `<button type="button" class="btn sm ${deal.stage === s.key ? 'primary' : ''}" data-action="moveDealStage" data-id="${escapeHtml(deal.id)}" data-stage="${s.key}">${escapeHtml(s.label)}</button>`).join('')}
  </div>
  ${deal.stage === 'Lost' || deal.lossReason ? `<div class="card" style="padding:12px;margin-bottom:14px">
    <strong>Loss Reason:</strong> ${escapeHtml(deal.lossReason || 'No reason captured')}
  </div>` : `<form data-action-form="markDealLost" data-id="${escapeHtml(deal.id)}" style="display:flex;gap:8px;margin-bottom:16px">
    <input type="text" name="lossReason" aria-label="Win or loss reason" placeholder="Capture win/loss note or competitor..." style="flex:1;padding:7px 10px;border:1px solid var(--border);border-radius:8px;background:var(--card);color:var(--text)">
    <button type="submit" class="btn sm danger">Mark Lost</button>
  </form>`}
  <h3>Primary Contact</h3>
  <div class="card" style="padding:12px;margin-bottom:14px">
    ${contact
      ? `<div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${escapeHtml(contact.name)}</strong><br><small style="color:var(--muted)">${escapeHtml(contact.company || '')} • ${escapeHtml(contact.email || '')}</small></div>
          <button type="button" class="btn sm" data-action="inspectContact" data-id="${escapeHtml(contact.id)}">Open Contact</button>
        </div>`
      : '<small style="color:var(--muted)">No primary contact linked.</small>'}
  </div>
  <h3>Linked Quotes (${linkedQuotes.length})</h3>
  <div style="margin-bottom:16px">
    ${linkedQuotes.length
      ? linkedQuotes.map(q => `<div class="deal"><strong>${escapeHtml(q.number || q.id)}</strong> — ${escapeHtml(formatCurrency(q.total, currency))} ${badge(q.status)}</div>`).join('')
      : '<small style="color:var(--muted)">No quotes generated for this deal yet.</small>'}
  </div>
  ${renderNotesSection(notes, 'deal', deal.id)}`;
}
