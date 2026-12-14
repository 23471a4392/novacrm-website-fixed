/** NovaCRM Settings, RBAC Roles, Data Management, & Rules Inspector View */
import { escapeHtml } from '../utils/security.js';
import { CURRENCIES } from '../core/config.js';
import { ROLES, getRoleCapabilities } from '../core/rbac.js';
import { summarizeRuleset, evaluateEntityPolicies } from '../services/rulesEngine.js';
import { badge, formField, selectField, statCard } from '../ui/components.js';

/** Render workspace settings, catalog import controls, RBAC matrix, and active policy summary. */
export function renderSettingsView(db = {}, rulesList = []) {
  const settings = db.settings || {};
  const role = settings.role || 'Admin';
  const roleCaps = getRoleCapabilities(role);
  const rulesSummary = summarizeRuleset(rulesList);

  const sampleDealCheck = (db.deals || []).slice(0, 1).map(d => evaluateEntityPolicies(d, 'deal', rulesList))[0] || {
    passed: true,
    findings: [],
    evaluatedRulesCount: rulesSummary.enabledCount
  };

  const currencyOpts = Object.values(CURRENCIES).map(c => ({ value: c.code, label: c.label }));
  const themeOpts = [{ value: 'light', label: 'Light Mode' }, { value: 'dark', label: 'Dark Mode' }];
  const pageSizeOpts = ['10', '15', '25', '50'].map(v => ({ value: v, label: `${v} rows / page` }));

  return `<div class="page-head">
    <div><h1>Settings &amp; Governance</h1><p>Configure workspace defaults, RBAC access controls, CSV/JSON import, and policy rules</p></div>
  </div>
  <div class="grid stats">
    ${statCard('Active Currency', settings.currency || 'INR')}
    ${statCard('Theme', settings.theme === 'dark' ? 'Dark' : 'Light')}
    ${statCard('Current Role', role)}
    ${statCard('Policy Rules', rulesSummary.enabledCount, `${rulesSummary.total} loaded`)}
  </div>
  <br>
  <div class="grid two">
    <div class="card">
      <h3>Workspace Preferences</h3>
      <form id="settingsForm" data-action-form="saveSettings" style="margin-top:12px">
        <div class="form-grid">
          ${formField('setCompany', 'Company Name', settings.company || 'NovaCRM', { required: true })}
          ${selectField('setCurrency', 'Currency', currencyOpts, settings.currency || 'INR')}
          ${selectField('setTheme', 'Interface Theme', themeOpts, settings.theme || 'light')}
          ${selectField('setRole', 'Active RBAC Role', ROLES, role)}
          ${selectField('setPageSize', 'Table Page Size', pageSizeOpts, String(settings.pageSize || 15))}
        </div>
        <div class="modal-foot">
          <button type="submit" class="btn primary">Save Preferences</button>
        </div>
      </form>
    </div>
    <div class="card">
      <h3>Catalog &amp; Backup Tools</h3>
      <p class="muted">Seed realistic sample records from NovaCRM catalogs or export verified JSON backups.</p>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
        <button type="button" class="btn primary" data-action="loadStarterPack">Load 25-Record Starter Pack</button>
        <button type="button" class="btn" data-action="openImportModal">Import CSV / Workspace JSON</button>
        <button type="button" class="btn" data-action="exportWorkspace">Download Checksummed JSON Backup</button>
        <button type="button" class="btn danger" data-action="resetDemo">Reset to Demo Seed</button>
      </div>
    </div>
  </div>
  <br>
  <div class="grid two">
    <div class="card">
      <h3>RBAC Role Capabilities (${escapeHtml(role)})</h3>
      <div class="table-wrap" style="margin-top:10px"><table class="table">
        <thead><tr><th scope="col">Resource</th><th scope="col">Allowed Actions</th></tr></thead>
        <tbody>
          ${Object.entries(roleCaps).map(([res, actions]) => `<tr>
            <td><strong>${escapeHtml(res)}</strong></td>
            <td>${actions.map(act => `${badge(act)} `).join('')}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>
    </div>
    <div class="card">
      <h3>Workflow Rules Inspector</h3>
      <p class="muted">Enabled scopes: ${Object.keys(rulesSummary.byScope).length ? escapeHtml(Object.keys(rulesSummary.byScope).join(', ')) : 'Default Built-in Policies'}</p>
      <div style="margin-top:12px">
        <strong>Pipeline Sanity Check:</strong> ${sampleDealCheck.passed ? '<span class="badge green">Passed</span>' : '<span class="badge red">Attention</span>'}
        <ul style="margin:10px 0 0;padding-left:18px;color:var(--muted)">
          ${sampleDealCheck.findings.length
            ? sampleDealCheck.findings.map(f => `<li><strong>${escapeHtml(f.code)}:</strong> ${escapeHtml(f.message)}</li>`).join('')
            : '<li>No policy violations on inspected records.</li>'}
        </ul>
      </div>
    </div>
  </div>`;
}

/** Render CSV/JSON dry-run import wizard modal with validation & duplicate breakdown. */
export function renderImportModalHtml(preview = null, entityType = 'contacts') {
  return `<h2>Import Data (CSV or JSON Backup)</h2>
    <form id="importPreviewForm" data-action-form="previewImport">
      <div class="form-grid">
        ${selectField('impEntity', 'Target Entity (for CSV)', ['contacts', 'deals', 'tasks'], entityType)}
        ${selectField('impFormat', 'Input Format', [{ value: 'csv', label: 'CSV Rows' }, { value: 'json', label: 'Workspace JSON Backup' }], 'csv')}
        <div class="field full">
          <label for="impPayload">Paste CSV text or Workspace JSON</label>
          <textarea id="impPayload" name="payload" placeholder="name,company,email,status&#10;Jane Doe,Acme,jane@acme.example,Lead" required></textarea>
        </div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal="true">Cancel</button>
        <button type="submit" class="btn primary">Preview Import</button>
      </div>
    </form>
    ${preview ? `<div class="card" style="margin-top:14px;padding:12px">
      <strong>Dry-Run Summary:</strong> Valid: ${preview.valid.length} • Invalid: ${preview.invalid.length} • Duplicates Skipped: ${preview.duplicates.length}
      ${preview.valid.length ? `<div style="margin-top:10px"><button type="button" class="btn primary sm" data-action="commitImport">Commit ${preview.valid.length} Valid Record(s)</button></div>` : ''}
    </div>` : ''}`;
}
