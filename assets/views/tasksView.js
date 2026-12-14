/** NovaCRM Follow-Up Tasks Checklist & SLA View */
import { escapeHtml } from '../utils/security.js';
import { formatDate } from '../utils/formatters.js';
import { isOverdue } from '../utils/dates.js';
import { paginate } from '../utils/query.js';
import { byPriority, sortByPriority, taskSummary } from '../modules/tasks.js';
import { TEAM_OWNERS } from '../core/config.js';
import { VALID_TASK_PRIORITIES, VALID_TASK_STATUSES } from '../utils/validators.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard, textareaField } from '../ui/components.js';

/** Render tasks table with priority/status/owner filters, overdue indicator, and quick-complete checkbox. */
export function renderTasksView(db = {}, filterState = {}) {
  const {
    search = '',
    priority = 'All',
    status = 'All',
    owner = 'All',
    page = 1,
    pageSize = 15,
    referenceDate = new Date()
  } = filterState;

  const summary = taskSummary(db.tasks || [], referenceDate);
  const byPrio = byPriority(db.tasks || [], priority);
  const filtered = byPrio.filter(t => {
    if (status !== 'All' && t.status !== status) return false;
    if (owner !== 'All' && t.owner !== owner) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return `${t.title || ''} ${t.owner || ''} ${t.relatedTo || ''} ${t.priority || ''}`.toLowerCase().includes(q);
  });

  const sorted = sortByPriority(filtered);
  const paged = paginate(sorted, page, pageSize);

  return `<div class="page-head">
    <div><h1>Tasks</h1><p>Track follow-ups, call reminders, and SLA deadlines</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="tasks">Export CSV</button>
      <button type="button" class="btn primary" data-action="openTask">+ New Task</button>
    </div>
  </div>
  <div class="kpis">
    ${statCard('Total Tasks', summary.total)}
    ${statCard('Open', summary.open)}
    ${statCard('Completed', summary.done)}
    ${statCard('Overdue', summary.overdue, summary.overdue > 0 ? 'Action required' : 'On schedule')}
  </div>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter tasks" placeholder="Search tasks..." value="${escapeHtml(search)}" data-filter="tasks.search">
      <select aria-label="Priority filter" data-filter="tasks.priority">
        ${['All', ...VALID_TASK_PRIORITIES].map(p => `<option value="${p}" ${priority === p ? 'selected' : ''}>${p === 'All' ? 'All priorities' : p}</option>`).join('')}
      </select>
      <select aria-label="Status filter" data-filter="tasks.status">
        ${['All', ...VALID_TASK_STATUSES].map(s => `<option value="${s}" ${status === s ? 'selected' : ''}>${s === 'All' ? 'All statuses' : s}</option>`).join('')}
      </select>
      <select aria-label="Task owner filter" data-filter="tasks.owner">
        ${['All', ...TEAM_OWNERS].map(o => `<option value="${escapeHtml(o)}" ${owner === o ? 'selected' : ''}>${o === 'All' ? 'All owners' : escapeHtml(o)}</option>`).join('')}
      </select>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col">Done</th>
        <th scope="col">Task</th>
        <th scope="col">Priority</th>
        <th scope="col">Status</th>
        <th scope="col">Due Date</th>
        <th scope="col">Owner</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(t => {
            const dueVal = t.due ?? t.dueDate;
            const late = t.status !== 'Done' && t.status !== 'Cancelled' && isOverdue(dueVal, referenceDate);
            const checked = t.status === 'Done' ? 'checked' : '';
            return `<tr>
              <td><input type="checkbox" aria-label="Complete ${escapeHtml(t.title)}" data-action="toggleTask" data-id="${escapeHtml(t.id)}" ${checked}></td>
              <td><strong>${escapeHtml(t.title)}</strong>${t.relatedTo ? `<br><small class="muted">${escapeHtml(t.relatedTo)}</small>` : ''}</td>
              <td>${badge(t.priority || 'Medium')}</td>
              <td>${badge(t.status || 'Open')}</td>
              <td>${dueVal ? escapeHtml(formatDate(dueVal)) : '—'} ${late ? '<span class="badge red">Overdue</span>' : ''}</td>
              <td>${escapeHtml(t.owner || 'Unassigned')}</td>
              <td>
                <button type="button" class="btn sm" data-action="openTask" data-id="${escapeHtml(t.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="tasks" data-id="${escapeHtml(t.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No tasks match the current filters', 7)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render task create/edit modal form with priority, status, due date, and notes. */
export function renderTaskFormModal(task = null, errors = {}) {
  const t = task || { title: '', priority: 'Medium', status: 'Open', dueDate: '', owner: 'Priya', relatedTo: '', notes: '' };
  const isEdit = Boolean(task && task.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Task</h2>
    <form id="taskForm" data-entity-form="tasks" data-id="${isEdit ? escapeHtml(t.id) : ''}">
      <div class="form-grid">
        ${formField('tTitle', 'Title', t.title, { required: true, error: errors.title, full: true })}
        ${selectField('tPriority', 'Priority', VALID_TASK_PRIORITIES, t.priority || 'Medium')}
        ${selectField('tStatus', 'Status', VALID_TASK_STATUSES, t.status || 'Open')}
        ${formField('tDue', 'Due Date', t.due ?? t.dueDate ?? '', { type: 'date', error: errors.dueDate })}
        ${selectField('tOwner', 'Owner', TEAM_OWNERS, t.owner || 'Priya')}
        ${formField('tRelated', 'Related Contact / Deal', t.relatedTo || '', { full: true })}
        ${textareaField('tNotes', 'Notes', t.notes || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Task</button>
      </div>
    </form>`;
}
