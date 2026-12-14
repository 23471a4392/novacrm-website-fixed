/** NovaCRM Server Authentication & Signed Session Tokens */
import crypto from 'node:crypto';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const pwd = String(password || '');
  if (pwd.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }
  const derived = crypto.scryptSync(pwd, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = String(storedHash || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(String(password || ''), salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function createTokenManager(options = {}) {
  const signingKey = options.signingKey || options.secret || process.env.NOVACRM_AUTH_SECRET || crypto.randomBytes(32).toString('hex');
  const defaultTtlSeconds = Number(options.ttlSeconds) || 3600 * 8;

  function signToken(payload, ttlSeconds = defaultTtlSeconds) {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const body = { ...payload, exp };
    const encoded = Buffer.from(JSON.stringify(body)).toString('base64url');
    const sig = crypto.createHmac('sha256', signingKey).update(encoded).digest('base64url');
    return `${encoded}.${sig}`;
  }

  function verifyToken(token) {
    const parts = String(token || '').split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', signingKey).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
      if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
        return null;
      }
      return payload;
    } catch {
      return null;
    }
  }

  function extractBearer(headers = {}) {
    const authHeader = headers.authorization || headers.Authorization || '';
    const match = /^Bearer\s+(.+)$/i.exec(String(authHeader).trim());
    return match ? verifyToken(match[1]) : null;
  }

  return { signToken, verifyToken, extractBearer };
}
