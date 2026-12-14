/** NovaCRM Deals Pipeline Kanban & Stage View */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { byStage, pipelineValue, weightedPipelineValue, computeWinRate, dealsClosingSoon, stageCounts } from '../modules/deals.js';
import { TEAM_OWNERS, getStageProbability } from '../core/config.js';
import { badge, emptyState, formField, selectField, statCard, textareaField } from '../ui/components.js';

const ACTIVE_STAGES = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

/** Render deals Kanban board with weighted forecasts, Lost toggle, and drag-and-drop hooks. */
export function renderDealsView(db = {}, filterState = {}) {
  const { search = '', owner = 'All', showLost = false } = filterState;
  const currency = db.settings?.currency || 'INR';
  const contacts = db.contacts || [];
  const contactMap = new Map(contacts.map(c => [c.id, c]));

  const allDeals = db.deals || [];
  const filtered = allDeals.filter(d => {
    if (owner !== 'All' && d.owner !== owner) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    const contactName = (contactMap.get(d.contactId)?.name || '').toLowerCase();
    return `${d.title || ''} ${d.owner || ''} ${d.stage || ''} ${contactName}`.toLowerCase().includes(q);
  });

  const visibleStages = showLost ? [...ACTIVE_STAGES, 'Lost'] : ACTIVE_STAGES;
  const counts = stageCounts(filtered);
  const totalOpenVal = pipelineValue(filtered.filter(d => d.stage !== 'Lost' && d.stage !== 'Won'));
  const weightedVal = weightedPipelineValue(filtered);
  const winRatePct = formatPercent(computeWinRate(filtered));
  const closingSoonCount = dealsClosingSoon(filtered, 14).length;

  return `<div class="page-head">
    <div><h1>Deals Pipeline</h1><p>Track opportunities by stage, drag cards across columns, and monitor weighted forecasts</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="deals">Export CSV</button>
      <button type="button" class="btn primary" data-action="openDeal">+ New Deal</button>
    </div>
  </div>
  <div class="kpis">
    ${statCard('Open Pipeline', formatCurrency(totalOpenVal, currency))}
    ${statCard('Weighted Forecast', formatCurrency(weightedVal, currency))}
    ${statCard('Win Rate', winRatePct)}
    ${statCard('Closing in 14d', closingSoonCount, closingSoonCount > 0 ? 'Attention' : 'On track')}
  </div>
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter deals" placeholder="Search deals or contact..." value="${escapeHtml(search)}" data-filter="deals.search">
      <select aria-label="Deal owner filter" data-filter="deals.owner">
        ${['All', ...TEAM_OWNERS].map(o => `<option value="${escapeHtml(o)}" ${owner === o ? 'selected' : ''}>${o === 'All' ? 'All owners' : escapeHtml(o)}</option>`).join('')}
      </select>
      <label class="badge" style="cursor:pointer;gap:6px">
        <input type="checkbox" data-filter="deals.showLost" ${showLost ? 'checked' : ''}> Show Lost (${counts.Lost || 0})
      </label>
    </div>
    <div class="kanban">
      ${visibleStages.map(stage => {
        const list = byStage(filtered, stage);
        const stageSum = pipelineValue(list);
        return `<section class="col" data-stage="${stage}" data-drop-stage="${stage}" aria-label="${stage} deals column">
          <h4><span>${stage}</span><span>${list.length} · ${formatCurrency(stageSum, currency)}</span></h4>
          ${list.length
            ? list.map(d => {
              const cname = contactMap.get(d.contactId)?.name || '';
              const prob = d.probability ?? getStageProbability(d.stage);
              return `<article class="deal" draggable="true" data-drag-deal="${escapeHtml(d.id)}" data-action="inspectDeal" data-id="${escapeHtml(d.id)}">
                <div class="row"><strong>${escapeHtml(d.title)}</strong>${badge(stage)}</div>
                <div class="muted" style="margin:6px 0">${formatCurrency(d.value, currency)} · ${Number(prob)}%</div>
                ${cname ? `<div class="muted">${escapeHtml(cname)}</div>` : ''}
                <div class="row" style="margin-top:8px">
                  <span class="muted">${escapeHtml(d.owner || 'Unassigned')}${d.closeDate ? ` · ${escapeHtml(d.closeDate)}` : ''}</span>
                  <span class="top-actions" style="gap:4px">
                    <button type="button" class="btn sm" data-action="openDeal" data-id="${escapeHtml(d.id)}">Edit</button>
                  </span>
                </div>
              </article>`;
            }).join('')
            : emptyState(`No ${stage} deals`)}
        </section>`;
      }).join('')}
    </div>
  </div>`;
}

/** Render deal create/edit modal form with contact association and inline validation errors. */
export function renderDealFormModal(deal = null, contacts = [], errors = {}) {
  const d = deal || { title: '', contactId: '', value: 50000, stage: 'Lead', probability: 10, owner: 'Priya', closeDate: '', lossReason: '', notes: '' };
  const isEdit = Boolean(deal && deal.id);
  const contactOptions = [{ value: '', label: '-- Unlinked --' }, ...contacts.map(c => ({ value: c.id, label: c.name }))];

  return `<h2>${isEdit ? 'Edit' : 'New'} Deal</h2>
    <form id="dealForm" data-entity-form="deals" data-id="${isEdit ? escapeHtml(d.id) : ''}">
      <div class="form-grid">
        ${formField('dTitle', 'Title', d.title, { required: true, error: errors.title, full: true })}
        ${selectField('dContact', 'Contact', contactOptions, d.contactId)}
        ${formField('dValue', 'Value', d.value ?? 0, { type: 'number', error: errors.value })}
        ${selectField('dStage', 'Stage', ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'], d.stage)}
        ${formField('dProb', 'Probability (%)', d.probability ?? 10, { type: 'number', error: errors.probability })}
        ${selectField('dOwner', 'Owner', TEAM_OWNERS, d.owner)}
        ${formField('dClose', 'Target Close Date', d.closeDate || '', { type: 'date', error: errors.closeDate })}
        ${formField('dLost', 'Lost Reason', d.lossReason || '', { error: errors.lossReason, full: true })}
        ${textareaField('dNotes', 'Deal Notes', d.notes || '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-action="closeModal">Cancel</button>
        <button type="submit" class="btn primary">Save Deal</button>
      </div>
    </form>`;
}
