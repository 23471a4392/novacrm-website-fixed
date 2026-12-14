/** NovaCRM Lightweight HTTP REST Router */
import { sendJson, readJsonBody } from './middleware.js';

export function compileRoute(pattern) {
  const keys = [];
  const escaped = pattern.replace(/:([a-zA-Z0-9_]+)/g, (_, key) => {
    keys.push(key);
    return '([^/]+)';
  });
  return { regex: new RegExp(`^${escaped}/?$`), keys };
}

export function createApiRouter() {
  const routes = [];

  function register(method, pattern, handler) {
    const compiled = compileRoute(pattern);
    routes.push({ method: method.toUpperCase(), ...compiled, handler });
  }

  async function handle(req, res, ctx = {}) {
    const method = (req.method || 'GET').toUpperCase();
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathname = urlObj.pathname;
    const query = Object.fromEntries(urlObj.searchParams.entries());

    for (const r of routes) {
      if (r.method !== method) continue;
      const m = r.regex.exec(pathname);
      if (!m) continue;
      const params = {};
      r.keys.forEach((k, idx) => {
        params[k] = decodeURIComponent(m[idx + 1]);
      });

      try {
        const body = ['POST', 'PUT', 'PATCH'].includes(method) ? await readJsonBody(req) : {};
        const result = await r.handler({ req, res, params, query, body, ...ctx });
        if (!res.writableEnded && result !== undefined) {
          sendJson(res, result.status || 200, result.data !== undefined ? result.data : result);
        }
        return true;
      } catch (err) {
        const status = err.statusCode || 500;
        sendJson(res, status, { error: err.message || 'Internal Server Error' });
        return true;
      }
    }
    return false;
  }

  return {
    get: (p, h) => register('GET', p, h),
    post: (p, h) => register('POST', p, h),
    put: (p, h) => register('PUT', p, h),
    patch: (p, h) => register('PATCH', p, h),
    delete: (p, h) => register('DELETE', p, h),
    handle
  };
}
