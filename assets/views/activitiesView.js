/** NovaCRM Activity Timeline & RBAC Audit Trail View */
import { escapeHtml } from '../utils/security.js';
import { formatRelativeTime } from '../utils/formatters.js';
import { paginate } from '../utils/query.js';
import { filterAuditLog } from '../services/auditService.js';
import { can } from '../core/rbac.js';
import { badge, emptyState, paginationBar, statCard } from '../ui/components.js';

/** Render activity timeline and role-guarded immutable audit log inspector. */
export function renderActivitiesView(db = {}, filterState = {}) {
  const {
    tab = 'timeline',
    search = '',
    entityType = '',
    action = '',
    page = 1,
    pageSize = 20
  } = filterState;

  const role = db.settings?.role || 'Admin';
  const canAudit = can(role, 'audit', 'read');
  const activeTab = tab === 'audit' && canAudit ? 'audit' : 'timeline';
  const activities = Array.isArray(db.activities) ? db.activities : [];
  const auditRows = filterAuditLog(db.auditLog || [], { entityType, action, actor: '' });

  let tabBody = '';
  if (activeTab === 'timeline') {
    const q = search.trim().toLowerCase();
    const filtered = activities.filter(a => !q || `${a.text || ''} ${a.type || ''} ${a.time || ''}`.toLowerCase().includes(q));
    const paged = paginate(filtered, page, pageSize);

    tabBody = `<div class="card" style="margin-bottom:16px">
      <h3>Log Activity</h3>
      <form id="activityLogForm" data-action-form="logActivity" class="toolbar" style="margin-top:10px;margin-bottom:0">
        <select name="actType" aria-label="Activity type">
          <option value="Call">Call</option>
          <option value="Meeting">Meeting</option>
          <option value="Email">Email</option>
          <option value="Demo">Demo</option>
        </select>
        <input type="text" name="actSummary" aria-label="Activity summary" placeholder="Log call note, discovery takeaway, or follow-up..." required style="flex:1">
        <button type="submit" class="btn primary">Log Activity</button>
      </form>
    </div>
    <div class="card">
      <div class="toolbar">
        <input type="search" aria-label="Filter activities" placeholder="Search activity timeline..." value="${escapeHtml(search)}" data-filter="activities.search">
      </div>
      <div class="activity">
        ${paged.items.length
          ? paged.items.map(a => `<div class="activity-item">
              <span class="dot"></span>
              <div style="flex:1">
                <div><strong>${escapeHtml(a.type || 'Event')}</strong> — ${escapeHtml(a.text || '')}</div>
                <small style="color:var(--muted)">${escapeHtml(a.time || '')}</small>
              </div>
            </div>`).join('')
          : emptyState('No activity history recorded yet')}
      </div>
      ${paginationBar(paged)}
    </div>`;
  } else {
    const pagedAudit = paginate(auditRows, page, pageSize);
    const entityOptions = [{ value: '', label: 'All entities' }, 'contacts', 'deals', 'tasks', 'accounts', 'products', 'quotes', 'campaigns', 'tickets', 'settings'];
    const actionOptions = [{ value: '', label: 'All actions' }, 'create', 'update', 'delete', 'bulk_update', 'bulk_delete', 'import'];

    tabBody = `<div class="card">
      <div class="toolbar">
        <select aria-label="Filter audit entity" data-filter="activities.entityType">
          ${entityOptions.map(opt => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const label = typeof opt === 'object' ? opt.label : opt;
            return `<option value="${escapeHtml(val)}" ${entityType === val ? 'selected' : ''}>${escapeHtml(label)}</option>`;
          }).join('')}
        </select>
        <select aria-label="Filter audit action" data-filter="activities.action">
          ${actionOptions.map(opt => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const label = typeof opt === 'object' ? opt.label : opt;
            return `<option value="${escapeHtml(val)}" ${action === val ? 'selected' : ''}>${escapeHtml(label)}</option>`;
          }).join('')}
        </select>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr>
          <th scope="col">Time</th>
          <th scope="col">Actor</th>
          <th scope="col">Action</th>
          <th scope="col">Entity</th>
          <th scope="col">Summary</th>
          <th scope="col">Fields Changed</th>
        </tr></thead>
        <tbody>
          ${pagedAudit.items.length
            ? pagedAudit.items.map(entry => {
              const fieldsChanged = Object.keys(entry.diff || {}).join(', ') || '—';
              return `<tr>
                <td><small>${escapeHtml(formatRelativeTime(entry.timestamp))}</small></td>
                <td>${escapeHtml(entry.actor)} <small class="muted">(${escapeHtml(entry.role)})</small></td>
                <td>${badge(entry.action)}</td>
                <td><code>${escapeHtml(entry.entityType)}${entry.entityId ? ` #${escapeHtml(entry.entityId)}` : ''}</code></td>
                <td>${escapeHtml(entry.summary)}</td>
                <td><small class="muted">${escapeHtml(fieldsChanged)}</small></td>
              </tr>`;
            }).join('')
            : emptyState('No audit records match these filters', 6)}
        </tbody>
      </table></div>
      ${paginationBar(pagedAudit)}
    </div>`;
  }

  return `<div class="page-head">
    <div><h1>Activities &amp; Audit</h1><p>Chronological customer touchpoints and RBAC-protected change telemetry</p></div>
  </div>
  <div class="grid stats">
    ${statCard('Timeline Events', activities.length)}
    ${statCard('Audit Trail Entries', canAudit ? (db.auditLog || []).length : 'Restricted')}
    ${statCard('Active Role', role)}
    ${statCard('Audit Access', canAudit ? 'Authorized' : 'Read-Only Denied')}
  </div>
  <br>
  <div class="tabs" role="tablist">
    <button type="button" class="tab ${activeTab === 'timeline' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'timeline'}" data-filter-set="activities.tab" data-value="timeline">Timeline</button>
    ${canAudit ? `<button type="button" class="tab ${activeTab === 'audit' ? 'active' : ''}" role="tab" aria-selected="${activeTab === 'audit'}" data-filter-set="activities.tab" data-value="audit">RBAC Audit Log</button>` : ''}
  </div>
  ${tabBody}`;
}
