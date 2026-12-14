import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { computeLeadScore } from '../assets/modules/contacts.js';
import { moveDealStage } from '../assets/modules/deals.js';
import { createQuoteRecord, transitionQuoteStatus } from '../assets/modules/quotes.js';
import { previewCsvImport, exportWorkspaceJson, importWorkspaceJson } from '../assets/services/importExportService.js';
import { mergeContactsInWorkspace } from '../assets/services/dedupeMergeService.js';
import { computeExecutiveKpis } from '../assets/services/analyticsService.js';
import { computeQuotaAttainment } from '../assets/services/pipelineForecastService.js';
import { buildExecutiveMarkdown } from '../assets/services/reportingExportService.js';
import { createAppServer } from '../server/index.js';

function httpCall(port, method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers: { 'Content-Type': 'application/json', ...headers } },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch { /* csv or text */ }
          resolve({ status: res.statusCode, text, json });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('end-to-end CRM business and HTTP journeys', () => {
  const servers = [];
  const dirs = [];

  afterEach(async () => {
    while (servers.length) await new Promise(r => servers.pop().close(r));
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  test('executes CSV lead intake, dedupe merge, deal win, CPQ quote, forecast, and checksummed backup round-trip', () => {
    const csv = 'name,company,email,status\nSana Malik,Orbit Tech,sana@orbit.example,Lead\nSana M,Orbit Tech,sana@orbit.example,Active';
    const preview = previewCsvImport('contacts', csv, []);
    expect(preview.valid).toHaveLength(1);
    expect(preview.duplicates).toHaveLength(1);

    const lead = { ...preview.valid[0], id: 'c-orbit', phone: '+91-9876543211', score: computeLeadScore({ ...preview.valid[0], phone: '+91-9876543211' }) };
    let db = {
      settings: { company: 'NovaCRM', currency: 'USD', role: 'Admin' },
      contacts: [lead, { id: 'c-dup', name: 'Sana Secondary', tags: ['VIP'] }],
      deals: [{ id: 'd-orbit', title: 'Orbit Enterprise', contactId: 'c-dup', value: 150000, stage: 'Proposal', owner: 'Priya' }],
      quotes: [],
      notes: [{ id: 'n-1', entityType: 'contact', entityId: 'c-dup', body: 'VP intro' }]
    };

    db = mergeContactsInWorkspace(db, 'c-orbit', 'c-dup');
    expect(db.contacts).toHaveLength(1);
    expect(db.deals[0].contactId).toBe('c-orbit');

    const quote = createQuoteRecord({ id: 'q-1', title: 'Orbit Annual', dealId: 'd-orbit', items: [{ name: 'Seats', qty: 50, unitPrice: 3000 }], discountPercent: 10, taxPercent: 18 });
    db.quotes = transitionQuoteStatus([quote], 'q-1', 'Accepted');
    expect(db.quotes[0].status).toBe('Accepted');

    db.deals = moveDealStage(db.deals, 'd-orbit', 'Won');
    const kpis = computeExecutiveKpis(db);
    expect(kpis.wonRevenue).toBe(150000);
    expect(kpis.winRate).toBe(1);

    const quota = computeQuotaAttainment(db.deals, { Priya: 300000 });
    expect(quota[0].closedAttainmentPct).toBe(50);

    const backup = exportWorkspaceJson(db);
    const restored = importWorkspaceJson(backup);
    expect(restored.deals[0].stage).toBe('Won');
    expect(buildExecutiveMarkdown(restored)).toContain('$150,000');
  });

  test('executes live multi-route HTTP workflow including notes, activities, CSV import/export, and audit log', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-e2e-'));
    dirs.push(dir);
    const { server } = createAppServer({ dbPath: path.join(dir, 'db.json'), signingKey: crypto.randomBytes(16).toString('hex') });
    servers.push(server);
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    const tokenRes = await httpCall(port, 'POST', '/api/auth/token', { name: 'Priya', role: 'Admin' });
    expect(tokenRes.status).toBe(200);
    const authHdr = { Authorization: `Bearer ${tokenRes.json.token}` };

    const cRes = await httpCall(port, 'POST', '/api/contacts', { name: 'Rohan Das', email: 'rohan@pulse.example', status: 'Active' }, authHdr);
    expect(cRes.status).toBe(201);

    const nRes = await httpCall(port, 'POST', '/api/notes', { entityType: 'contact', entityId: cRes.json.id, body: 'Initial discovery' }, authHdr);
    expect(nRes.status).toBe(201);

    const aRes = await httpCall(port, 'POST', '/api/activities', { type: 'Call', text: 'Spoke with Rohan' }, authHdr);
    expect(aRes.status).toBe(201);

    const impRes = await httpCall(port, 'POST', '/api/import/commit', { entity: 'tasks', csv: 'title,owner,priority,status\nSend Deck,Priya,High,Open' }, authHdr);
    expect(impRes.json.imported).toBe(1);

    const expRes = await httpCall(port, 'GET', '/api/export/contacts', null, authHdr);
    expect(expRes.status).toBe(200);
    expect(expRes.text).toContain('Rohan Das');

    const auditRes = await httpCall(port, 'GET', '/api/audit', null, authHdr);
    expect(auditRes.status).toBe(200);
    expect(auditRes.json.total).toBeGreaterThanOrEqual(2);
  });
});
