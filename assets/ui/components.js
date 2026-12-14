/** NovaCRM Reusable Accessible UI Component Renderers */
import { escapeHtml } from '../utils/security.js';
import { formatRelativeTime, getInitials } from '../utils/formatters.js';

const BADGE_CLASSES = {
  Active: 'green',
  Won: 'green',
  Done: 'green',
  Low: 'green',
  Accepted: 'green',
  Resolved: 'green',
  Lead: 'blue',
  Open: 'blue',
  Qualified: 'blue',
  Sent: 'blue',
  Proposal: 'yellow',
  Medium: 'yellow',
  'In Progress': 'yellow',
  Waiting: 'yellow',
  Negotiation: 'red',
  High: 'red',
  Urgent: 'red',
  Critical: 'red',
  Lost: 'red',
  Declined: 'red',
  Inactive: 'gray',
  Draft: 'gray',
  Closed: 'gray'
};

export function badge(label) {
  const text = String(label ?? '');
  const cls = BADGE_CLASSES[text] || 'gray';
  return `<span class="badge ${cls}">${escapeHtml(text)}</span>`;
}

export function statCard(label, value, trend = '') {
  return `<div class="card"><div class="stat-label">${escapeHtml(label)}</div><div class="stat-value">${escapeHtml(value)}</div>${trend ? `<div class="trend">${escapeHtml(trend)}</div>` : ''}</div>`;
}

export function avatarPerson(name) {
  return `<div class="person"><span class="avatar" aria-hidden="true">${escapeHtml(getInitials(name))}</span><span>${escapeHtml(name)}</span></div>`;
}

export function tagChips(tags = []) {
  if (!Array.isArray(tags) || !tags.length) return '';
  return tags.map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('');
}

export function emptyState(message = 'No records found', colSpan = null) {
  if (colSpan) {
    return `<tr><td colspan="${colSpan}" class="empty">${escapeHtml(message)}</td></tr>`;
  }
  return `<div class="empty">${escapeHtml(message)}</div>`;
}

export function paginationBar({ page, totalPages, totalItems, onActionAttr = 'data-page' }) {
  if (totalItems === 0) return '';
  return `<div class="pagination" role="navigation" aria-label="Pagination">
    <span>Page <strong>${page}</strong> of <strong>${totalPages}</strong> (${totalItems} items)</span>
    <div class="top-actions">
      <button type="button" class="btn sm" ${onActionAttr}="${Math.max(1, page - 1)}" ${page <= 1 ? 'disabled' : ''}>Prev</button>
      <button type="button" class="btn sm" ${onActionAttr}="${Math.min(totalPages, page + 1)}" ${page >= totalPages ? 'disabled' : ''}>Next</button>
    </div>
  </div>`;
}

export function formField(id, label, value = '', { type = 'text', error = '', required = false, full = false } = {}) {
  return `<div class="field${full ? ' full' : ''}">
    <label for="${escapeHtml(id)}">${escapeHtml(label)}${required ? ' *' : ''}</label>
    <input id="${escapeHtml(id)}" name="${escapeHtml(id)}" type="${escapeHtml(type)}" value="${escapeHtml(value)}" ${required ? 'required' : ''} ${error ? 'aria-invalid="true"' : ''}>
    ${error ? `<span class="field-error" role="alert">${escapeHtml(error)}</span>` : ''}
  </div>`;
}

export function selectField(id, label, options = [], value = '', { full = false } = {}) {
  const optsHtml = options
    .map(opt => {
      const val = typeof opt === 'object' ? opt.value : opt;
      const text = typeof opt === 'object' ? opt.label : opt;
      return `<option value="${escapeHtml(val)}" ${String(val) === String(value) ? 'selected' : ''}>${escapeHtml(text)}</option>`;
    })
    .join('');
  return `<div class="field${full ? ' full' : ''}">
    <label for="${escapeHtml(id)}">${escapeHtml(label)}</label>
    <select id="${escapeHtml(id)}" name="${escapeHtml(id)}">${optsHtml}</select>
  </div>`;
}

export function textareaField(id, label, value = '', { placeholder = '' } = {}) {
  return `<div class="field full">
    <label for="${escapeHtml(id)}">${escapeHtml(label)}</label>
    <textarea id="${escapeHtml(id)}" name="${escapeHtml(id)}" placeholder="${escapeHtml(placeholder)}">${escapeHtml(value)}</textarea>
  </div>`;
}

/** Render a shared threaded notes form + timeline shared across entity detail drawers. */
export function renderNotesSection(notes = [], entityType, entityId) {
  const safeType = escapeHtml(entityType);
  const safeId = escapeHtml(entityId);
  return `<h3>Notes (${notes.length})</h3>
  <form data-note-form="${safeType}" data-entity-id="${safeId}" style="margin-bottom:12px">
    <div class="field"><textarea name="noteBody" placeholder="Add a call summary or next step..." required></textarea></div>
    <button type="submit" class="btn sm primary" style="margin-top:8px">Add Note</button>
  </form>
  <div class="activity">
    ${notes.map(n => `<div class="card" style="padding:10px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <strong>${escapeHtml(n.author)} ${n.pinned ? '📌' : ''}</strong>
        <div class="top-actions">
          <button type="button" class="btn sm" data-action="togglePinNote" data-id="${escapeHtml(n.id)}" data-entity-type="${safeType}" data-entity-id="${safeId}">${n.pinned ? 'Unpin' : 'Pin'}</button>
          <button type="button" class="btn sm danger" data-action="deleteNote" data-id="${escapeHtml(n.id)}" data-entity-type="${safeType}" data-entity-id="${safeId}">×</button>
        </div>
      </div>
      <p style="margin:6px 0 4px">${escapeHtml(n.body)}</p>
      <small style="color:var(--muted)">${escapeHtml(formatRelativeTime(n.createdAt))}</small>
    </div>`).join('')}
  </div>`;
}
