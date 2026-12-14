import fs from 'node:fs';
import path from 'node:path';
import { escapeHtml, sanitizeUrl, sanitizeCsvCell, sanitizeRecord } from '../assets/utils/security.js';

const SECRET_REGEXES = [
  /AKIA[0-9A-Z]{16}/,
  /gh[pou]_[0-9a-zA-Z]{36}/,
  /xox[baprs]-[0-9a-zA-Z-]{10,48}/,
  /AIza[0-9A-Za-z\-_]{35}/,
  /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /(password|passwd|pwd)\s*[=:]\s*['"][^'"]{6,}['"]/i,
  /(api_key|apikey|api-key)\s*[=:]\s*['"][^'"]{8,}['"]/i,
  /(secret|token)\s*[=:]\s*['"][^'"]{8,}['"]/i,
  /(mongodb|postgres|mysql|redis):\/\/[^\s'"]{10,}/i
];

function collectRepoFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'coverage', 'data'].includes(entry.name)) continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) collectRepoFiles(p, out);
    else if (/\.(js|mjs|json|yml|yaml|html|css)$/i.test(entry.name) && !p.includes(`${path.sep}assets${path.sep}data${path.sep}`)) {
      out.push(p);
    }
  }
  return out;
}

describe('security regression & secret hygiene', () => {
  test('sanitizes XSS, javascript URLs, CSV formulas, and prototype pollution keys', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;&#x2F;script&gt;');
    expect(sanitizeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeUrl('https://novacrm.example/deals')).toBe('https://novacrm.example/deals');
    expect(sanitizeCsvCell('=CMD|"/c calc"!A0')).toBe("'=CMD|\"/c calc\"!A0");

    const clean = sanitizeRecord(JSON.parse('{"name":"Test","__proto__":{"polluted":true},"constructor":"bad"}'));
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'constructor')).toBe(false);
  });

  test('contains zero hardcoded credential or secret literals across source and test files', () => {
    const files = collectRepoFiles(process.cwd());
    const hits = [];
    for (const file of files) {
      const text = fs.readFileSync(file, 'utf8');
      text.split(/\r?\n/).forEach((line, i) => {
        if (file.endsWith('securityRegression.test.js')) return;
        for (const rx of SECRET_REGEXES) {
          if (rx.test(line)) hits.push(`${path.relative(process.cwd(), file)}:${i + 1}`);
        }
      });
    }
    expect(hits).toEqual([]);
  });
});
