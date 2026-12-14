import { describe, it, expect } from '@jest/globals';
import { EventEmitter } from 'node:events';
import { compileRoute, createApiRouter } from '../server/router.js';

function createReq(method, url, bodyStr = '') {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.destroy = () => {};
  process.nextTick(() => {
    if (bodyStr) req.emit('data', Buffer.from(bodyStr));
    req.emit('end');
  });
  return req;
}

function createRes() {
  return {
    statusCode: 200,
    writableEnded: false,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(txt) {
      this.body = txt;
      this.writableEnded = true;
    }
  };
}

describe('NovaCRM Server REST Router', () => {
  it('compiles parameterized routes and dispatches GET/POST with error handling', async () => {
    const compiled = compileRoute('/api/contacts/:id');
    expect(compiled.keys).toEqual(['id']);

    const router = createApiRouter();
    router.get('/api/contacts/:id', ({ params, query }) => ({
      status: 200,
      data: { id: params.id, q: query.q || '' }
    }));
    router.post('/api/fail', () => {
      const e = new Error('Forbidden');
      e.statusCode = 403;
      throw e;
    });

    const res1 = createRes();
    const matched1 = await router.handle(createReq('GET', '/api/contacts/42?q=acme'), res1);
    expect(matched1).toBe(true);
    expect(JSON.parse(res1.body)).toEqual({ id: '42', q: 'acme' });

    const res2 = createRes();
    await router.handle(createReq('POST', '/api/fail', '{}'), res2);
    expect(res2.statusCode).toBe(403);
    expect(JSON.parse(res2.body)).toEqual({ error: 'Forbidden' });

    const res3 = createRes();
    expect(await router.handle(createReq('GET', '/api/unknown'), res3)).toBe(false);
  });
});
