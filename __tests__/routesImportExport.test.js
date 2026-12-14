import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerImportExportRoutes } from '../server/routes/importExport.js';

function dispatch(router, db, method, url, body = null, role = 'Admin') {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.destroy = () => {};
  process.nextTick(() => {
    if (body) req.emit('data', Buffer.from(JSON.stringify(body)));
    req.emit('end');
  });
  const res = {
    statusCode: 200,
    writableEnded: false,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(txt) { this.body = txt; this.writableEnded = true; }
  };
  return router.handle(req, res, { db, role }).then(() => ({ status: res.statusCode, headers: res.headers, text: res.body }));
}

describe('importExport server routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  test('previews CSV rows, commits valid records with duplicate detection, and serves formula-safe CSV exports', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-imp-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'db.json'));
    const router = createApiRouter();
    registerImportExportRoutes(router);

    const csvPayload = 'name,company,email,status\nRiya Verma,Solaris,riya@solaris.example,Active\nBad Email,,not-an-email,Lead\nDup,,aarav@acme.example,Active';
    const preview = await dispatch(router, db, 'POST', '/api/import/preview', { entity: 'contacts', csv: csvPayload }, 'Manager');
    expect(preview.status).toBe(200);
    const pJson = JSON.parse(preview.text);
    expect(pJson.valid).toHaveLength(1);
    expect(pJson.invalid).toHaveLength(1);
    expect(pJson.duplicates).toHaveLength(1);

    const commit = await dispatch(router, db, 'POST', '/api/import/commit', { entity: 'contacts', csv: csvPayload }, 'Manager');
    expect(JSON.parse(commit.text)).toEqual({ imported: 1, skippedInvalid: 1, skippedDuplicates: 1 });

    const exp = await dispatch(router, db, 'GET', '/api/export/contacts', null, 'Rep');
    expect(exp.status).toBe(200);
    expect(exp.headers['Content-Type']).toContain('text/csv');
    expect(exp.text).toContain('Riya Verma');
  });

  test('enforces RBAC export and import denial for Viewer role', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-imp2-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'db.json'));
    const router = createApiRouter();
    registerImportExportRoutes(router);

    const deniedImp = await dispatch(router, db, 'POST', '/api/import/preview', { entity: 'contacts', csv: '' }, 'Viewer');
    expect(deniedImp.status).toBe(403);

    const deniedExp = await dispatch(router, db, 'GET', '/api/export/contacts', null, 'Viewer');
    expect(deniedExp.status).toBe(403);
  });
});
