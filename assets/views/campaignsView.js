/** NovaCRM Marketing Campaigns & ROI View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatDate } from '../utils/formatters.js';
import { paginate } from '../utils/query.js';
import { filterCampaigns, costPerLead, estimateCampaignRoi, summarizeCampaigns } from '../modules/campaigns.js';
import { badge, emptyState, formField, paginationBar, selectField, statCard, textareaField } from '../ui/components.js';

const CHANNELS = ['Email', 'Search', 'Social', 'Webinar', 'Event', 'Outbound'];
const STATUSES = ['Planned', 'Active', 'Paused', 'Completed'];

/** Render campaigns table with channel/status filters, CPL calculations, and ROI estimates. */
export function renderCampaignsView(db = {}, filterState = {}) {
  const { search = '', channel = 'All', status = 'All', page = 1, pageSize = 15 } = filterState;
  const currency = db.settings?.currency || 'INR';
  const allCampaigns = db.campaigns || [];
  const filtered = filterCampaigns(allCampaigns, { channel, status, search });
  const paged = paginate(filtered, page, pageSize);
  const summary = summarizeCampaigns(filtered);

  return `<div class="page-head">
    <div><h1>Campaigns</h1><p>Track marketing channels, spend efficiency, cost per lead, and estimated ROI</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="campaigns">Export CSV</button>
      <button type="button" class="btn primary" data-action="openCampaign">+ New Campaign</button>
    </div>
  </div>
  <div class="grid stats">
    ${statCard('Active Campaigns', summary.activeCount, `${summary.total} matching`)}
    ${statCard('Total Budget', formatCurrency(summary.totalBudget, currency))}
    ${statCard('Generated Leads', summary.totalLeads)}
    ${statCard('Avg Cost / Lead', formatCurrency(summary.avgCpl, currency))}
  </div>
  <br>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter campaigns" placeholder="Search campaigns..." value="${escapeHtml(search)}" data-filter="campaigns.search">
      <select aria-label="Channel filter" data-filter="campaigns.channel">
        ${['All', ...CHANNELS].map(ch => `<option value="${ch}" ${channel === ch ? 'selected' : ''}>${ch === 'All' ? 'All channels' : ch}</option>`).join('')}
      </select>
      <select aria-label="Campaign status filter" data-filter="campaigns.status">
        ${['All', ...STATUSES].map(st => `<option value="${st}" ${status === st ? 'selected' : ''}>${st === 'All' ? 'All statuses' : st}</option>`).join('')}
      </select>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col">Campaign</th>
        <th scope="col">Channel</th>
        <th scope="col">Status</th>
        <th scope="col">Budget</th>
        <th scope="col">Leads</th>
        <th scope="col">CPL</th>
        <th scope="col">Est. ROI</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(c => {
            const cpl = costPerLead(c);
            const roi = estimateCampaignRoi(c);
            const roiClass = roi >= 0 ? 'green' : 'red';
            return `<tr>
              <td><strong>${escapeHtml(c.name)}</strong>${c.startDate ? `<br><small class="muted">Starts ${escapeHtml(formatDate(c.startDate))}</small>` : ''}</td>
              <td>${escapeHtml(c.channel || 'Other')}</td>
              <td>${badge(c.status || 'Planned')}</td>
              <td>${escapeHtml(formatCurrency(c.budget || 0, currency))}</td>
              <td>${Number(c.leads || 0)}</td>
              <td>${cpl != null ? escapeHtml(formatCurrency(cpl, currency)) : '—'}</td>
              <td><span class="badge ${roiClass}">${roi >= 0 ? '+' : ''}${roi}%</span></td>
              <td>
                <button type="button" class="btn sm" data-action="openCampaign" data-id="${escapeHtml(c.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="campaigns" data-id="${escapeHtml(c.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No campaigns match the active filters', 8)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

/** Render marketing campaign create/edit modal form with budget and lead validation. */
export function renderCampaignFormModal(campaign = null, errors = {}) {
  const c = campaign || { name: '', channel: 'Email', status: 'Active', budget: 5000, leads: 0, startDate: '', goal: '' };
  const isEdit = Boolean(campaign && campaign.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Campaign</h2>
    <form id="campaignForm" data-entity-form="campaigns" data-id="${isEdit ? escapeHtml(c.id) : ''}">
      <div class="form-grid">
        ${formField('cpName', 'Campaign Name', c.name, { required: true, error: errors.name, full: true })}
        ${selectField('cpChannel', 'Channel', CHANNELS, c.channel || 'Email')}
        ${selectField('cpStatus', 'Status', STATUSES, c.status || 'Active')}
        ${formField('cpBudget', 'Budget', c.budget ?? 0, { type: 'number', error: errors.budget })}
        ${formField('cpLeads', 'Leads Generated', c.leads ?? 0, { type: 'number', error: errors.leads })}
        ${formField('cpStart', 'Start Date', c.startDate || '', { type: 'date' })}
        ${textareaField('cpGoal', 'Campaign Goal / Target Audience', c.goal || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Campaign</button>
      </div>
    </form>`;
}
