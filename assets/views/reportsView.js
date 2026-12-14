/** NovaCRM Executive Reports, SVG Charts, & Leaderboard View */
import { escapeHtml } from '../utils/security.js';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../utils/formatters.js';
import { computeStageFunnel, computeOwnerLeaderboard, forecastByQuarter, computeExecutiveKpis } from '../services/analyticsService.js';
import { summarizeAccounts } from '../modules/accounts.js';
import { summarizeCampaigns } from '../modules/campaigns.js';
import { avatarPerson, emptyState, statCard } from '../ui/components.js';

/** Render inline SVG horizontal funnel chart for deal stage conversion. */
export function renderFunnelSvg(funnel = [], currency = 'INR') {
  const maxVal = Math.max(1, ...funnel.map(f => Number(f.value) || 0));
  const rowH = 34;
  const height = Math.max(80, funnel.length * rowH + 16);
  return `<svg viewBox="0 0 540 ${height}" width="100%" height="${height}" role="img" aria-label="Pipeline conversion funnel chart" style="overflow:visible">
    ${funnel.map((row, idx) => {
      const y = idx * rowH + 8;
      const barW = Math.max(6, Math.round(((Number(row.value) || 0) / maxVal) * 290));
      const fill = row.stage === 'Won' ? '#16a34a' : row.stage === 'Lost' ? '#dc2626' : '#4f46e5';
      return `<g>
        <text x="0" y="${y + 17}" fill="currentColor" font-size="12" font-weight="600">${escapeHtml(row.stage)} (${row.count})</text>
        <rect x="135" y="${y + 4}" width="${barW}" height="18" rx="4" fill="${fill}" opacity="0.88"></rect>
        <text x="${142 + barW}" y="${y + 17}" fill="var(--muted)" font-size="12">${escapeHtml(formatCompactCurrency(row.value, currency))}</text>
      </g>`;
    }).join('')}
  </svg>`;
}

/** Render inline SVG vertical bar chart for quarterly raw vs weighted forecast. */
export function renderForecastSvg(quarters = [], currency = 'INR') {
  if (!quarters.length) return emptyState('No scheduled deals to forecast');
  const slice = quarters.slice(0, 6);
  const maxRaw = Math.max(1, ...slice.map(q => Number(q.raw) || 0));
  const chartH = 140;
  const colW = Math.floor(480 / slice.length);

  return `<svg viewBox="0 0 520 190" width="100%" height="190" role="img" aria-label="Quarterly revenue forecast chart">
    ${slice.map((q, idx) => {
      const x = 20 + idx * colW;
      const rawH = Math.max(4, Math.round(((Number(q.raw) || 0) / maxRaw) * chartH));
      const wH = Math.max(4, Math.round(((Number(q.weighted) || 0) / maxRaw) * chartH));
      return `<g>
        <rect x="${x}" y="${chartH - rawH + 12}" width="24" height="${rawH}" rx="4" fill="#a5b4fc"><title>Raw ${escapeHtml(q.quarter)}: ${escapeHtml(formatCurrency(q.raw, currency))}</title></rect>
        <rect x="${x + 26}" y="${chartH - wH + 12}" width="24" height="${wH}" rx="4" fill="#4f46e5"><title>Weighted ${escapeHtml(q.quarter)}: ${escapeHtml(formatCurrency(q.weighted, currency))}</title></rect>
        <text x="${x + 25}" y="175" text-anchor="middle" fill="var(--muted)" font-size="11">${escapeHtml(q.quarter)}</text>
      </g>`;
    }).join('')}
  </svg>`;
}

/** Render Executive Reports page with SVG visualizations, owner leaderboard, and export triggers. */
export function renderReportsView(db = {}) {
  const currency = db.settings?.currency || 'INR';
  const deals = db.deals || [];
  const kpis = computeExecutiveKpis(db);
  const funnel = computeStageFunnel(deals);
  const quarters = forecastByQuarter(deals);
  const owners = computeOwnerLeaderboard(deals);
  const accSummary = summarizeAccounts(db.accounts || []);
  const cmpSummary = summarizeCampaigns(db.campaigns || []);

  return `<div class="page-head">
    <div><h1>Executive Reports</h1><p>Pipeline conversion, quarterly revenue projections, rep leaderboard, and backups</p></div>
    <div class="top-actions no-print">
      <button type="button" class="btn" data-action="exportCsv" data-entity="deals">Deals CSV</button>
      <button type="button" class="btn" data-action="exportCsv" data-entity="contacts">Contacts CSV</button>
      <button type="button" class="btn" data-action="exportWorkspace">Workspace JSON</button>
      <button type="button" class="btn primary" data-action="printPage">Print Brief</button>
    </div>
  </div>
  <div class="grid stats">
    ${statCard('Won Revenue', formatCurrency(kpis.wonRevenue, currency), `Win rate ${formatPercent(kpis.winRate)}`)}
    ${statCard('Weighted Forecast', formatCurrency(kpis.weightedForecast, currency), `${kpis.openDealsCount} open deals`)}
    ${statCard('Avg Deal Size', formatCurrency(kpis.avgDealSize, currency), `${accSummary.count} accounts tracked`)}
    ${statCard('Marketing Leads', cmpSummary.totalLeads, `Avg CPL ${formatCurrency(cmpSummary.avgCpl, currency)}`)}
  </div>
  <br>
  <div class="grid two">
    <div class="card">
      <h3>Stage Conversion Funnel</h3>
      ${renderFunnelSvg(funnel, currency)}
    </div>
    <div class="card">
      <h3>Quarterly Forecast (Raw vs Weighted)</h3>
      ${renderForecastSvg(quarters, currency)}
    </div>
  </div>
  <br>
  <div class="card">
    <h3>Owner Revenue Leaderboard</h3>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col">Owner</th>
        <th scope="col">Total Deals</th>
        <th scope="col">Won Deals</th>
        <th scope="col">Won Revenue</th>
        <th scope="col">Open Pipeline</th>
      </tr></thead>
      <tbody>
        ${owners.length
          ? owners.map(row => `<tr>
              <td>${avatarPerson(row.owner)}</td>
              <td>${row.totalDeals}</td>
              <td>${row.wonDeals}</td>
              <td><strong>${escapeHtml(formatCurrency(row.wonRevenue, currency))}</strong></td>
              <td>${escapeHtml(formatCurrency(row.openPipeline, currency))}</td>
            </tr>`).join('')
          : emptyState('No owner attribution data available', 5)}
      </tbody>
    </table></div>
  </div>`;
}
