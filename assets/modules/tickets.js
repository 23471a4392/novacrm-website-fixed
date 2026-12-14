/** NovaCRM Support Tickets & SLA Domain Module */
import { addBusinessDays, isOverdue } from '../utils/dates.js';

export const moduleKey = 'tickets';
export const moduleTitle = 'Tickets';
export const TICKET_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const TICKET_STATUSES = ['Open', 'In Progress', 'Waiting', 'Resolved', 'Closed'];

const SLA_BUSINESS_DAYS = { Critical: 1, High: 2, Medium: 4, Low: 7 };

export function computeSlaDueDate(severity = 'Medium', createdDate = new Date().toISOString().slice(0, 10)) {
  const days = SLA_BUSINESS_DAYS[severity] || 4;
  return addBusinessDays(createdDate, days);
}

export function isSlaBreached(ticket = {}, referenceDate = new Date()) {
  if (!ticket || ticket.status === 'Resolved' || ticket.status === 'Closed') return false;
  return isOverdue(ticket.slaDue, referenceDate);
}

export function filterTickets(list, { severity = '', status = '', search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return (Array.isArray(list) ? list : []).filter(t => {
    if (severity && severity !== 'All' && t.severity !== severity) return false;
    if (status && status !== 'All' && t.status !== status) return false;
    if (q) {
      const hay = `${t.subject || ''} ${t.company || ''} ${t.assignee || ''} ${t.severity || ''} ${t.status || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function resolveTicket(list, id, resolutionNote = '') {
  return (Array.isArray(list) ? list : []).map(t =>
    t.id === id
      ? { ...t, status: 'Resolved', resolutionNote: resolutionNote || t.resolutionNote || 'Resolved' }
      : t
  );
}
