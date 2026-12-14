/** NovaCRM Executive Dashboard View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { computeExecutiveKpis, computeStageFunnel } from '../services/analyticsService.js';
import { overdueTasks, sortByPriority } from '../modules/tasks.js';
import { dealsClosingSoon } from '../modules/deals.js';
import { statCard, badge, emptyState } from '../ui/components.js';

export function renderDashboardView(db = {}, settings = {}) {
  const currency = settings.currency || 'INR';
  const kpis = computeExecutiveKpis(db);
  const funnel = computeStageFunnel(db.deals || []);
  const maxFunnel = Math.max(1, ...funnel.map(f => f.value));
  const overdue = overdueTasks(db.tasks || []);
  const closingSoon = dealsClosingSoon(db.deals || [], 14);
  const upcomingTasks = sortByPriority(db.tasks || []).slice(0, 5);
  const activities = Array.isArray(db.activities) ? db.activities.slice(0, 6) : [];

  return `<div class="page-head">
    <div><h1>Dashboard</h1><p>Executive pipeline, revenue forecast, and daily priorities</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="openDeal">+ New Deal</button>
      <button type="button" class="btn primary" data-action="openContact">+ New Contact</button>
    </div>
  </div>
  <div class="grid stats">
    ${statCard('Total Contacts', kpis.totalContacts, `${(db.accounts || []).length} accounts`)}
    ${statCard('Open Pipeline', formatCurrency(kpis.openPipeline, currency), `${kpis.openDealsCount} active deals`)}
    ${statCard('Weighted Forecast', formatCurrency(kpis.weightedForecast, currency), `Win rate ${formatPercent(kpis.winRate)}`)}
    ${statCard('Won Revenue', formatCurrency(kpis.wonRevenue, currency), `${overdue.length} overdue tasks`)}
  </div>
  <br>
  <div class="grid two">
    <div class="card">
      <h3>Pipeline Stage Distribution</h3>
      <div class="chart" role="img" aria-label="Pipeline value by stage">
        ${funnel.map(f => {
          const pct = Math.max(8, Math.round((f.value / maxFunnel) * 180));
          return `<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:end">
            <div class="bar" style="height:${pct}px" title="${escapeHtml(f.stage)}: ${escapeHtml(formatCurrency(f.value, currency))}"></div>
            <div class="bar-label">${escapeHtml(f.stage)} (${f.count})</div>
          </div>`;
        }).join('')}
      </div>
    </div>
    <div class="card">
      <h3>Recent Activity</h3>
      <div class="activity">
        ${activities.length
          ? activities.map(a => `<div class="activity-item"><span class="dot"></span><div>${escapeHtml(a.text)}<br><small>${escapeHtml(a.time)}</small></div></div>`).join('')
          : emptyState('No activity recorded yet')}
      </div>
    </div>
  </div>
  <br>
  <div class="grid two">
    <div class="card">
      <h3>Priority Tasks</h3>
      <div class="table-wrap"><table class="table">
        <thead><tr><th scope="col">Task</th><th scope="col">Owner</th><th scope="col">Due</th><th scope="col">Priority</th><th scope="col">Status</th></tr></thead>
        <tbody>
          ${upcomingTasks.length
            ? upcomingTasks.map(t => `<tr><td>${escapeHtml(t.title)}</td><td>${escapeHtml(t.owner)}</td><td>${escapeHtml(t.due)}</td><td>${badge(t.priority)}</td><td>${badge(t.status)}</td></tr>`).join('')
            : emptyState('No upcoming tasks', 5)}
        </tbody>
      </table></div>
    </div>
    <div class="card">
      <h3>Deals Closing Within 14 Days</h3>
      <div class="activity">
        ${closingSoon.length
          ? closingSoon.slice(0, 5).map(d => `<div class="activity-item"><span class="dot"></span><div><strong>${escapeHtml(d.name || d.title)}</strong> (${escapeHtml(formatCurrency(d.value, currency))})<br><small>${escapeHtml(d.stage)} • Close ${escapeHtml(d.close || d.closeDate)}</small></div></div>`).join('')
          : emptyState('No deals closing in the next 14 days')}
      </div>
    </div>
  </div>`;
}
