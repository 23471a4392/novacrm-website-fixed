/** NovaCRM Support Tickets & SLA Compliance View */
import { escapeHtml } from '../utils/security.js';
import { formatDate } from '../utils/formatters.js';
import { paginate } from '../utils/query.js';
import { TICKET_SEVERITIES, TICKET_STATUSES, computeSlaDueDate, isSlaBreached, filterTickets } from '../modules/tickets.js';
import { TEAM_OWNERS } from '../core/config.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard, textareaField } from '../ui/components.js';

/** Render support ticket queue with severity/status filters, SLA breach detection, and resolve triggers. */
export function renderTicketsView(db = {}, filterState = {}) {
  const { search = '', severity = 'All', status = 'All', page = 1, pageSize = 15, referenceDate = new Date() } = filterState;
  const allTickets = db.tickets || [];
  const filtered = filterTickets(allTickets, { severity, status, search });
  const paged = paginate(filtered, page, pageSize);

  const openCount = allTickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length;
  const criticalCount = allTickets.filter(t => t.severity === 'Critical' && t.status !== 'Resolved' && t.status !== 'Closed').length;
  const breachedCount = allTickets.filter(t => isSlaBreached(t, referenceDate)).length;
  const resolvedCount = allTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;

  return `<div class="page-head">
    <div><h1>Support Tickets</h1><p>Manage customer escalations, severity SLAs, and resolution notes</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="tickets">Export CSV</button>
      <button type="button" class="btn primary" data-action="openTicket">+ New Ticket</button>
    </div>
  </div>
  <div class="grid stats">
    ${statCard('Open Queue', openCount)}
    ${statCard('Critical Active', criticalCount)}
    ${statCard('SLA Breached', breachedCount, breachedCount > 0 ? 'Escalate' : 'Within SLA')}
    ${statCard('Resolved / Closed', resolvedCount)}
  </div>
  <br>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter tickets" placeholder="Search subject, company, or assignee..." value="${escapeHtml(search)}" data-filter="tickets.search">
      <select aria-label="Severity filter" data-filter="tickets.severity">
        ${['All', ...TICKET_SEVERITIES].map(sv => `<option value="${sv}" ${severity === sv ? 'selected' : ''}>${sv === 'All' ? 'All severities' : sv}</option>`).join('')}
      </select>
      <select aria-label="Ticket status filter" data-filter="tickets.status">
        ${['All', ...TICKET_STATUSES].map(st => `<option value="${st}" ${status === st ? 'selected' : ''}>${st === 'All' ? 'All statuses' : st}</option>`).join('')}
      </select>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col">Ticket</th>
        <th scope="col">Company</th>
        <th scope="col">Severity</th>
        <th scope="col">Status</th>
        <th scope="col">SLA Due</th>
        <th scope="col">Assignee</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(t => {
            const slaDate = t.slaDue || computeSlaDueDate(t.severity || 'Medium');
            const breached = isSlaBreached({ ...t, slaDue: slaDate }, referenceDate);
            const isClosed = t.status === 'Resolved' || t.status === 'Closed';
            return `<tr>
              <td><strong>${escapeHtml(t.subject)}</strong>${t.resolutionNote ? `<br><small class="muted">${escapeHtml(t.resolutionNote)}</small>` : ''}</td>
              <td>${escapeHtml(t.company || '—')}</td>
              <td>${badge(t.severity || 'Medium')}</td>
              <td>${badge(t.status || 'Open')}</td>
              <td>${escapeHtml(formatDate(slaDate))} ${breached ? '<span class="badge red">SLA Breached</span>' : ''}</td>
              <td>${escapeHtml(t.assignee || 'Unassigned')}</td>
              <td>
                ${isClosed ? '' : `<button type="button" class="btn sm success" data-action="resolveTicket" data-id="${escapeHtml(t.id)}">Resolve</button>`}
                <button type="button" class="btn sm" data-action="openTicket" data-id="${escapeHtml(t.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="tickets" data-id="${escapeHtml(t.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No tickets match the current queue filters', 7)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render support ticket create/edit modal form with severity and SLA due date fields. */
export function renderTicketFormModal(ticket = null, errors = {}) {
  const t = ticket || {
    subject: '',
    company: '',
    severity: 'Medium',
    status: 'Open',
    assignee: 'Priya',
    slaDue: computeSlaDueDate('Medium'),
    resolutionNote: ''
  };
  const isEdit = Boolean(ticket && ticket.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Support Ticket</h2>
    <form id="ticketForm" data-entity-form="tickets" data-id="${isEdit ? escapeHtml(t.id) : ''}">
      <div class="form-grid">
        ${formField('tkSubject', 'Subject', t.subject, { required: true, error: errors.subject, full: true })}
        ${formField('tkCompany', 'Customer Company', t.company || '')}
        ${selectField('tkSeverity', 'Severity', TICKET_SEVERITIES, t.severity || 'Medium')}
        ${selectField('tkStatus', 'Status', TICKET_STATUSES, t.status || 'Open')}
        ${selectField('tkAssignee', 'Assignee', TEAM_OWNERS, t.assignee || 'Priya')}
        ${formField('tkSlaDue', 'SLA Due Date', t.slaDue || '', { type: 'date' })}
        ${textareaField('tkResolution', 'Notes / Resolution Summary', t.resolutionNote || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal="true">Cancel</button>
        <button type="submit" class="btn primary">Save Ticket</button>
      </div>
    </form>`;
}
