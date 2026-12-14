import { describe, it, expect } from '@jest/globals';
import crypto from 'node:crypto';
import { hashPassword, verifyPassword, createTokenManager } from '../server/auth.js';

describe('NovaCRM Server Auth & Token Manager', () => {
  it('hashes and verifies passwords using scrypt and constant-time compare', () => {
    const hash = hashPassword('SuperSecret123');
    expect(verifyPassword('SuperSecret123', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);
    expect(verifyPassword('SuperSecret123', 'malformed')).toBe(false);
    expect(() => hashPassword('123')).toThrow(/at least 6/);
  });

  it('signs, verifies, rejects tampered/expired tokens, and parses Bearer headers', () => {
    const tm = createTokenManager({ signingKey: crypto.randomBytes(16).toString('hex') });
    const token = tm.signToken({ sub: 'user-1', role: 'Admin', name: 'Priya' }, 60);
    const verified = tm.verifyToken(token);
    expect(verified.sub).toBe('user-1');
    expect(verified.role).toBe('Admin');

    const [body, sig] = token.split('.');
    const tampered = `${body}.${sig.slice(0, -1)}X`;
    expect(tm.verifyToken(tampered)).toBeNull();

    const expired = tm.signToken({ sub: 'user-1' }, -5);
    expect(tm.verifyToken(expired)).toBeNull();

    expect(tm.extractBearer({ authorization: `Bearer ${token}` }).name).toBe('Priya');
    expect(tm.extractBearer({})).toBeNull();
  });
});
