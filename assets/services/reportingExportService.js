/** NovaCRM Executive Reporting Export Service (Markdown, Standalone Print HTML, CSV Bundles) */
import { escapeHtml } from '../utils/security.js';
import { formatCurrency, formatPercent } from '../utils/formatters.js';
import { computeExecutiveKpis, computeOwnerLeaderboard, computeStageFunnel } from './analyticsService.js';
import { exportEntitiesCsv } from './importExportService.js';

/** Build a structured Markdown executive pipeline and revenue report. */
export function buildExecutiveMarkdown(db = {}, options = {}) {
  const currency = options.currency || db.settings?.currency || 'INR';
  const company = options.company || db.settings?.company || 'NovaCRM';
  const kpis = computeExecutiveKpis(db);
  const funnel = computeStageFunnel(db.deals || []);
  const leaderboard = computeOwnerLeaderboard(db.deals || []);

  const lines = [
    `# ${company} — Executive Pipeline Summary`,
    '',
    `- **Generated:** ${options.generatedAt || new Date().toISOString().slice(0, 10)}`,
    `- **Total Contacts:** ${kpis.totalContacts}`,
    `- **Open Pipeline:** ${formatCurrency(kpis.openPipeline, currency)} (${kpis.openDealsCount} active deals)`,
    `- **Weighted Forecast:** ${formatCurrency(kpis.weightedForecast, currency)}`,
    `- **Won Revenue:** ${formatCurrency(kpis.wonRevenue, currency)} (Win Rate ${formatPercent(kpis.winRate)})`,
    '',
    '## Pipeline Funnel by Stage',
    '| Stage | Count | Value |',
    '|---|---:|---:|',
    ...funnel.map(f => `| ${f.stage} | ${f.count} | ${formatCurrency(f.value, currency)} |`),
    '',
    '## Owner Revenue Leaderboard',
    '| Owner | Total Deals | Won Deals | Won Revenue | Open Pipeline |',
    '|---|---:|---:|---:|---:|',
    ...(leaderboard.length
      ? leaderboard.map(o => `| ${o.owner} | ${o.totalDeals} | ${o.wonDeals} | ${formatCurrency(o.wonRevenue, currency)} | ${formatCurrency(o.openPipeline, currency)} |`)
      : ['| Unassigned | 0 | 0 | 0 | 0 |'])
  ];
  return lines.join('\n');
}

/** Build a standalone escaped HTML printable executive brief document. */
export function buildPrintableHtmlBrief(db = {}, options = {}) {
  const currency = options.currency || db.settings?.currency || 'INR';
  const company = options.company || db.settings?.company || 'NovaCRM';
  const kpis = computeExecutiveKpis(db);
  const leaderboard = computeOwnerLeaderboard(db.deals || []);

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(company)} Executive Brief</title></head>
<body>
  <h1>${escapeHtml(company)} Executive Report</h1>
  <ul>
    <li>Contacts: ${kpis.totalContacts}</li>
    <li>Open Pipeline: ${escapeHtml(formatCurrency(kpis.openPipeline, currency))}</li>
    <li>Weighted Forecast: ${escapeHtml(formatCurrency(kpis.weightedForecast, currency))}</li>
    <li>Won Revenue: ${escapeHtml(formatCurrency(kpis.wonRevenue, currency))}</li>
  </ul>
  <table><thead><tr><th>Owner</th><th>Won Revenue</th><th>Open Pipeline</th></tr></thead><tbody>
    ${leaderboard.map(r => `<tr><td>${escapeHtml(r.owner)}</td><td>${escapeHtml(formatCurrency(r.wonRevenue, currency))}</td><td>${escapeHtml(formatCurrency(r.openPipeline, currency))}</td></tr>`).join('')}
  </tbody></table>
</body></html>`;
}

/** Generate formula-safe CSV strings across selected CRM collections. */
export function buildCsvBundle(db = {}, entities = ['contacts', 'deals', 'tasks']) {
  const bundle = {};
  for (const entity of Array.isArray(entities) ? entities : []) {
    bundle[entity] = exportEntitiesCsv(entity, db[entity] || []);
  }
  return bundle;
}
