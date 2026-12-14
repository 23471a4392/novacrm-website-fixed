/** NovaCRM Server HTTP Security Headers, CORS, Body Parser & Rate Limiter */

export function applySecurityHeaders(res, options = {}) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:;"
  );
  if (options.corsOrigin) {
    res.setHeader('Access-Control-Allow-Origin', options.corsOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-NovaCRM-Role');
  }
}

export function createRateLimiter({ windowMs = 60000, maxRequests = 120 } = {}) {
  const buckets = new Map();
  return function check(ipKey = 'local', now = Date.now()) {
    const bucket = buckets.get(ipKey);
    if (!bucket || now - bucket.windowStart >= windowMs) {
      buckets.set(ipKey, { windowStart: now, count: 1 });
      return { allowed: true, remaining: maxRequests - 1 };
    }
    bucket.count++;
    const allowed = bucket.count <= maxRequests;
    return { allowed, remaining: Math.max(0, maxRequests - bucket.count) };
  };
}

export async function readJsonBody(req, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error('Payload too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        const err = new Error('Invalid JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(body);
}
