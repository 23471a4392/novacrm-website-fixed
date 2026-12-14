/** NovaCRM Unified HTTP REST API & Static Frontend Server */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createJsonDb } from './db.js';
import { createTokenManager } from './auth.js';
import { applySecurityHeaders, createRateLimiter, sendJson } from './middleware.js';
import { createApiRouter } from './router.js';
import { registerContactRoutes } from './routes/contacts.js';
import { registerDealRoutes } from './routes/deals.js';
import { registerTaskRoutes } from './routes/tasks.js';
import { registerAccountRoutes } from './routes/accounts.js';
import { registerProductRoutes } from './routes/products.js';
import { registerCampaignRoutes } from './routes/campaigns.js';
import { registerQuoteRoutes } from './routes/quotes.js';
import { registerTicketRoutes } from './routes/tickets.js';
import { registerNoteRoutes } from './routes/notes.js';
import { registerActivityRoutes } from './routes/activities.js';
import { registerImportExportRoutes } from './routes/importExport.js';
import { registerSystemRoutes } from './routes/system.js';
import { ROLES } from '../assets/core/rbac.js';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

export function createAppServer(options = {}) {
  const rootDir = path.resolve(options.rootDir || process.cwd());
  const dbPath = options.dbPath || path.join(rootDir, 'data', 'novacrm.json');
  const db = createJsonDb(dbPath);
  const tokenManager = createTokenManager({ signingKey: options.signingKey || options.authSecret });
  const rateLimit = createRateLimiter({ windowMs: 60000, maxRequests: options.rateLimitMax || 300 });
  const router = createApiRouter();

  registerContactRoutes(router);
  registerDealRoutes(router);
  registerTaskRoutes(router);
  registerAccountRoutes(router);
  registerProductRoutes(router);
  registerCampaignRoutes(router);
  registerQuoteRoutes(router);
  registerTicketRoutes(router);
  registerNoteRoutes(router);
  registerActivityRoutes(router);
  registerImportExportRoutes(router);
  registerSystemRoutes(router, { tokenManager });

  const server = http.createServer(async (req, res) => {
    applySecurityHeaders(res, { corsOrigin: options.corsOrigin || '*' });
    if ((req.method || 'GET').toUpperCase() === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    const clientIp = req.socket?.remoteAddress || 'local';
    if (!rateLimit(clientIp).allowed) {
      sendJson(res, 429, { error: 'Too many requests' });
      return;
    }

    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath.startsWith('/api/')) {
      const claims = tokenManager.extractBearer(req.headers);
      const headerRole = req.headers['x-novacrm-role'];
      const role = claims?.role || (ROLES.includes(headerRole) ? headerRole : 'Admin');
      const actor = claims?.name || req.headers['x-novacrm-actor'] || 'WebUser';
      const handled = await router.handle(req, res, { db, role, actor, claims });
      if (!handled && !res.writableEnded) {
        sendJson(res, 404, { error: 'API endpoint not found' });
      }
      return;
    }

    const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const safeFile = path.resolve(rootDir, rel);
    if (!safeFile.startsWith(rootDir + path.sep) && safeFile !== rootDir) {
      sendJson(res, 403, { error: 'Forbidden path' });
      return;
    }
    if (safeFile.includes(`${path.sep}server${path.sep}`) || safeFile.endsWith('.json') && safeFile.includes(`${path.sep}data${path.sep}`)) {
      sendJson(res, 403, { error: 'Forbidden path' });
      return;
    }
    if (!fs.existsSync(safeFile) || fs.statSync(safeFile).isDirectory()) {
      sendJson(res, 404, { error: 'Not found' });
      return;
    }
    const ext = path.extname(safeFile).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    fs.createReadStream(safeFile).pipe(res);
  });

  return { server, db, tokenManager };
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isEntry) {
  const port = Number(process.env.PORT) || 8080;
  const { server } = createAppServer();
  server.listen(port, () => {
    console.log(`NovaCRM API & Web server listening at http://localhost:${port}`);
  });
}
