/** NovaCRM Tasks Domain Module */
import { TASK_PRIORITY_WEIGHTS } from '../core/config.js';
import { isOverdue } from '../utils/dates.js';

export const moduleKey = 'tasks';
export const moduleTitle = 'Tasks';

export function byPriority(list, priority) {
  if (!priority || priority === 'All') return list;
  return (Array.isArray(list) ? list : []).filter(t => t.priority === priority);
}

export function openTasks(list) {
  return (Array.isArray(list) ? list : []).filter(t => t.status !== 'Done' && t.status !== 'Cancelled');
}

export function overdueTasks(list, referenceDate = new Date()) {
  return openTasks(list).filter(t => isOverdue(t.due ?? t.dueDate, referenceDate));
}

export function sortByPriority(list) {
  return (Array.isArray(list) ? [...list] : []).sort(
    (a, b) => (TASK_PRIORITY_WEIGHTS[b.priority] || 0) - (TASK_PRIORITY_WEIGHTS[a.priority] || 0)
  );
}

export function toggleTaskDone(list, id) {
  return (Array.isArray(list) ? list : []).map(t => {
    if (t.id !== id) return t;
    return { ...t, status: t.status === 'Done' ? 'Open' : 'Done' };
  });
}

export function taskSummary(list, referenceDate = new Date()) {
  const items = Array.isArray(list) ? list : [];
  return {
    total: items.length,
    open: openTasks(items).length,
    done: items.filter(t => t.status === 'Done').length,
    overdue: overdueTasks(items, referenceDate).length
  };
}
