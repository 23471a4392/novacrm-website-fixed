/** NovaCRM Accounts & Company Health Directory View */
import { escapeHtml } from '../utils/security.js';
import { formatCompactCurrency } from '../utils/formatters.js';
import { paginate, sortItems } from '../utils/query.js';
import { filterAccounts, classifyAccountTier, computeAccountHealth, summarizeAccounts } from '../modules/accounts.js';
import { TEAM_OWNERS } from '../core/config.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard, textareaField } from '../ui/components.js';

/** Render customer accounts table with industry/region filtering, tier badges, and health bars. */
export function renderAccountsView(db = {}, filterState = {}) {
  const {
    search = '',
    industry = 'All',
    region = 'All',
    sortBy = 'name',
    sortDir = 'asc',
    page = 1,
    pageSize = 15
  } = filterState;

  const currency = db.settings?.currency || 'INR';
  const allAccounts = db.accounts || [];
  const filtered = filterAccounts(allAccounts, { industry, region, search });
  const sorted = sortItems(filtered, sortBy, sortDir);
  const paged = paginate(sorted, page, pageSize);
  const summary = summarizeAccounts(filtered);

  const industries = ['All', ...new Set(allAccounts.map(a => a.industry).filter(Boolean)).values()];
  const regions = ['All', ...new Set(allAccounts.map(a => a.region).filter(Boolean)).values()];

  return `<div class="page-head">
    <div><h1>Accounts</h1><p>Track B2B customer tiers, revenue footprints, and relationship health</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="accounts">Export CSV</button>
      <button type="button" class="btn primary" data-action="openAccount">+ New Account</button>
    </div>
  </div>
  <div class="kpis">
    ${statCard('Matching Accounts', summary.count)}
    ${statCard('Total Annual Revenue', formatCompactCurrency(summary.totalRevenue, currency))}
    ${statCard('Total Employees', summary.totalEmployees.toLocaleString('en-US'))}
    ${statCard('Active Regions', Object.keys(summary.byRegion).length)}
  </div>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter accounts" placeholder="Search accounts or website..." value="${escapeHtml(search)}" data-filter="accounts.search">
      <select aria-label="Industry filter" data-filter="accounts.industry">
        ${industries.map(ind => `<option value="${escapeHtml(ind)}" ${industry === ind ? 'selected' : ''}>${ind === 'All' ? 'All industries' : escapeHtml(ind)}</option>`).join('')}
      </select>
      <select aria-label="Region filter" data-filter="accounts.region">
        ${regions.map(reg => `<option value="${escapeHtml(reg)}" ${region === reg ? 'selected' : ''}>${reg === 'All' ? 'All regions' : escapeHtml(reg)}</option>`).join('')}
      </select>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col"><button type="button" class="btn sm" data-sort="name">Account</button></th>
        <th scope="col">Tier</th>
        <th scope="col">Industry</th>
        <th scope="col">Region</th>
        <th scope="col"><button type="button" class="btn sm" data-sort="revenue">Revenue</button></th>
        <th scope="col">Health</th>
        <th scope="col">Owner</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(acc => {
            const tier = classifyAccountTier(acc);
            const health = computeAccountHealth(acc, { deals: db.deals || [], contacts: db.contacts || [] });
            const healthColor = health >= 80 ? 'var(--ok)' : health >= 60 ? 'var(--warn)' : 'var(--bad)';
            return `<tr>
              <td><strong>${escapeHtml(acc.name)}</strong>${acc.website ? `<br><small class="muted">${escapeHtml(acc.website)}</small>` : ''}</td>
              <td>${badge(tier)}</td>
              <td>${escapeHtml(acc.industry || '—')}</td>
              <td>${escapeHtml(acc.region || '—')}</td>
              <td>${escapeHtml(formatCompactCurrency(acc.revenue || 0, currency))}</td>
              <td>
                <div style="display:flex;align-items:center;gap:8px;min-width:110px">
                  <div style="flex:1;height:7px;background:var(--border);border-radius:999px;overflow:hidden"><div style="width:${health}%;height:100%;background:${healthColor}"></div></div>
                  <small>${health}</small>
                </div>
              </td>
              <td>${escapeHtml(acc.owner || 'Unassigned')}</td>
              <td>
                <button type="button" class="btn sm" data-action="openAccount" data-id="${escapeHtml(acc.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="accounts" data-id="${escapeHtml(acc.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No accounts match the selected criteria', 8)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render account create/edit modal form with website URL and firmographic validation. */
export function renderAccountFormModal(account = null, errors = {}) {
  const a = account || { name: '', industry: 'SaaS', region: 'APAC', revenue: 0, employees: 50, website: '', owner: 'Priya', notes: '' };
  const isEdit = Boolean(account && account.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Account</h2>
    <form id="accountForm" data-entity-form="accounts" data-id="${isEdit ? escapeHtml(a.id) : ''}">
      <div class="form-grid">
        ${formField('aName', 'Account Name', a.name, { required: true, error: errors.name, full: true })}
        ${formField('aIndustry', 'Industry', a.industry || '', { error: errors.industry })}
        ${selectField('aRegion', 'Region', ['APAC', 'EMEA', 'NA', 'LATAM'], a.region || 'APAC')}
        ${formField('aRevenue', 'Annual Revenue', a.revenue ?? 0, { type: 'number', error: errors.revenue })}
        ${formField('aEmployees', 'Employees', a.employees ?? 0, { type: 'number', error: errors.employees })}
        ${formField('aWebsite', 'Website URL', a.website || '', { type: 'url', error: errors.website })}
        ${selectField('aOwner', 'Owner', TEAM_OWNERS, a.owner || 'Priya')}
        ${textareaField('aNotes', 'Account Notes', a.notes || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Account</button>
      </div>
    </form>`;
}
