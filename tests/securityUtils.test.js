import { describe, it, expect } from '@jest/globals';
import {
  escapeHtml,
  stripHtml,
  sanitizeText,
  sanitizeUrl,
  sanitizeCsvCell,
  sanitizeRecord
} from '../assets/utils/security.js';

describe('NovaCRM Security Utilities', () => {
  it('escapes HTML entities and strips tags safely', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
    );
    expect(stripHtml('  <b>Hello</b> <i>World</i> ')).toBe('Hello World');
  });

  it('blocks unsafe URL protocols while allowing safe URLs', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeUrl('data:text/html,<script>1</script>')).toBe('');
    expect(sanitizeUrl('//evil.example/steal')).toBe('');
    expect(sanitizeUrl('https://novacrm.example/deals')).toBe('https://novacrm.example/deals');
    expect(sanitizeUrl('mailto:sales@acme.example')).toBe('mailto:sales@acme.example');
    expect(sanitizeUrl('#contacts/12')).toBe('#contacts/12');
  });

  it('neutralizes CSV formula injection payloads', () => {
    expect(sanitizeCsvCell('=CMD|"/C calc"!A0')).toBe("'=CMD|\"/C calc\"!A0");
    expect(sanitizeCsvCell('+1-555-1001')).toBe("'+1-555-1001");
    expect(sanitizeCsvCell('@SUM(1,2)')).toBe("'@SUM(1,2)");
    expect(sanitizeCsvCell('Acme Corp')).toBe('Acme Corp');
  });

  it('sanitizes text control characters and strips prototype pollution keys', () => {
    expect(sanitizeText('Hello\u0000\u0007 World', 5)).toBe('Hello');
    const malicious = JSON.parse('{"name":"  Diya\\u0000 ","__proto__":{"admin":true},"tags":[" VIP "]}');
    const clean = sanitizeRecord(malicious);
    expect(clean.name).toBe('Diya');
    expect(clean.tags).toEqual(['VIP']);
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(({}).admin).toBeUndefined();
  });
});
