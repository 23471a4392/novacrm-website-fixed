import { describe, it, expect } from '@jest/globals';
import { EventEmitter } from 'node:events';
import { applySecurityHeaders, createRateLimiter, readJsonBody, sendJson } from '../server/middleware.js';

function mockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: '',
    setHeader(k, v) { headers[k] = v; },
    end(txt) { this.body = txt; }
  };
}

describe('NovaCRM Server Middleware', () => {
  it('applies security and CORS headers and sends JSON responses', () => {
    const res = mockRes();
    applySecurityHeaders(res, { corsOrigin: '*' });
    expect(res.headers['X-Content-Type-Options']).toBe('nosniff');
    expect(res.headers['X-Frame-Options']).toBe('DENY');
    expect(res.headers['Content-Security-Policy']).toContain("default-src 'self'");
    expect(res.headers['Access-Control-Allow-Origin']).toBe('*');

    sendJson(res, 201, { ok: true });
    expect(res.statusCode).toBe(201);
    expect(JSON.parse(res.body)).toEqual({ ok: true });
  });

  it('enforces sliding-window rate limits and bounded JSON body parsing', async () => {
    const limit = createRateLimiter({ windowMs: 1000, maxRequests: 2 });
    expect(limit('1.2.3.4', 100).allowed).toBe(true);
    expect(limit('1.2.3.4', 200).allowed).toBe(true);
    expect(limit('1.2.3.4', 300).allowed).toBe(false);
    expect(limit('1.2.3.4', 1500).allowed).toBe(true);

    const req = new EventEmitter();
    req.destroy = () => {};
    const promise = readJsonBody(req, 100);
    req.emit('data', Buffer.from('{"name":"Acme"}'));
    req.emit('end');
    await expect(promise).resolves.toEqual({ name: 'Acme' });

    const bigReq = new EventEmitter();
    bigReq.destroy = () => {};
    const bigPromise = readJsonBody(bigReq, 5);
    bigReq.emit('data', Buffer.from('123456'));
    await expect(bigPromise).rejects.toThrow(/Payload too large/);
  });
});
