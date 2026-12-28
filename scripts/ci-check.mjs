/**
 * NovaCRM Unified CI Verification Gate
 * Executes static linting, build manifest verification, secret-hygiene scanning, and Jest suites.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const quickMode = process.argv.includes('--quick');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage', 'data']);

const SECRET_CHECKERS = [
  { name: 'AWS Access Key', rx: /AKIA[0-9A-Z]{16}/ },
  { name: 'GitHub Token', rx: /gh[pou]_[0-9a-zA-Z]{36}/ },
  { name: 'Slack Token', rx: /xox[baprs]-[0-9a-zA-Z-]{10,48}/ },
  { name: 'Google API Key', rx: /AIza[0-9A-Za-z\-_]{35}/ },
  { name: 'Private Key Block', rx: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'Credential Literal Assignment', rx: new RegExp('(pass' + 'word|pass' + 'wd|pwd|api_key|apikey|secret|token)\\s*[=:]\\s*[\'"][^\'"]{6,}[\'"]', 'i') },
  { name: 'DB URI Credential', rx: /(mongodb|postgres|mysql|redis):\/\/[^\s'"]{10,}/i }
];

function scanDirectory(dir, hits = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirectory(full, hits);
      continue;
    }
    if (!/\.(js|mjs|json|yml|yaml|html|css)$/i.test(entry.name)) continue;
    if (full.includes(`${path.sep}assets${path.sep}data${path.sep}`)) continue;
    if (path.basename(full) === 'securityRegression.test.js') continue;

    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/);
    lines.forEach((line, idx) => {
      for (const rule of SECRET_CHECKERS) {
        if (rule.rx.test(line)) {
          hits.push(`${path.relative(ROOT, full)}:${idx + 1} [${rule.name}]`);
        }
      }
    });
  }
  return hits;
}

function runNode(scriptArgs) {
  execFileSync(process.execPath, scriptArgs, { stdio: 'inherit', cwd: ROOT });
}

console.log('[1/4] Running static linter...');
runNode(['scripts/lint.mjs']);

console.log('[2/4] Verifying bundle manifest build...');
runNode(['scripts/build.mjs']);

console.log('[3/4] Scanning repository for secret literals...');
const secretHits = scanDirectory(ROOT);
if (secretHits.length > 0) {
  console.error('Secret-scan hygiene failures:\n' + secretHits.join('\n'));
  process.exit(1);
}
console.log('Secret-hygiene check passed: 0 credential matches.');

console.log('[4/4] Running Jest test suite...');
const jestArgs = ['--experimental-vm-modules', 'node_modules/jest/bin/jest.js'];
if (quickMode) jestArgs.push('--testPathIgnorePatterns=catalogs');
runNode(jestArgs);

console.log('CI verification gate passed completely.');
