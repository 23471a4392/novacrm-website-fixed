/** NovaCRM In-App Notification Service */
import { overdueTasks } from '../modules/tasks.js';
import { dealsClosingSoon } from '../modules/deals.js';
import { isSlaBreached } from '../modules/tickets.js';

export function buildAlerts(db = {}, referenceDate = new Date()) {
  const alerts = [];

  for (const t of overdueTasks(db.tasks || [], referenceDate)) {
    alerts.push({
      id: `alert-task-${t.id}`,
      type: 'task',
      severity: t.priority === 'Urgent' || t.priority === 'High' ? 'danger' : 'warning',
      title: `Overdue task: ${t.title}`,
      meta: `${t.owner || 'Unassigned'} • Due ${t.due || t.dueDate}`,
      route: `#tasks/${t.id}`,
      read: false
    });
  }

  for (const d of dealsClosingSoon(db.deals || [], 7, referenceDate)) {
    alerts.push({
      id: `alert-deal-${d.id}`,
      type: 'deal',
      severity: 'info',
      title: `Closing soon: ${d.name || d.title}`,
      meta: `${d.stage} • Close ${d.close || d.closeDate}`,
      route: `#deals/${d.id}`,
      read: false
    });
  }

  for (const tk of Array.isArray(db.tickets) ? db.tickets : []) {
    if (isSlaBreached(tk, referenceDate)) {
      alerts.push({
        id: `alert-ticket-${tk.id}`,
        type: 'ticket',
        severity: 'danger',
        title: `SLA breached: ${tk.subject}`,
        meta: `${tk.severity} • SLA ${tk.slaDue}`,
        route: `#tickets/${tk.id}`,
        read: false
      });
    }
  }

  return alerts;
}

export function markAllRead(alerts = []) {
  return alerts.map(a => ({ ...a, read: true }));
}

export function unreadCount(alerts = []) {
  return (Array.isArray(alerts) ? alerts : []).filter(a => !a.read).length;
}
