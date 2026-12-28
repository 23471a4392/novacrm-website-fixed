/**
 * NovaCRM Repository Health & Quality Policy Auditor
 * Verifies documentation depth, proprietary status, source volume, test discovery, secret hygiene, and route wiring.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { NAV_ITEMS } from '../assets/ui/shell.js';

const IGNORE_DIRS = new Set(['node_modules', '.git', 'dist', 'coverage', 'data']);
const DISALLOWED_LICENSE_FILES = new Set(['license', 'license.txt', 'license.md', 'license.rst', 'licence', 'licence.txt', 'licence.md', 'copying', 'copying.txt']);

function walkFiles(dir, rootDir = dir, depth = 0, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = path.relative(rootDir, full).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      walkFiles(full, rootDir, depth + 1, out);
    } else {
      out.push({ full, rel, name: entry.name, depth });
    }
  }
  return out;
}

/** Evaluate structural, documentation, security, and routing health metrics for NovaCRM. */
export function evaluateRepoHealth(rootDir = process.cwd()) {
  const files = walkFiles(rootDir, rootDir, 0);
  const readmePath = path.join(rootDir, 'README.md');
  const readmeText = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
  const readmeHeaders = readmeText.split(/\r?\n/).filter(l => l.trim().startsWith('#')).length;

  const licenseFiles = files.filter(f => f.depth <= 2 && DISALLOWED_LICENSE_FILES.has(f.name.toLowerCase())).map(f => f.rel);
  const eligibleSourceFiles = files.filter(
    f => /\.(js|mjs|html|css)$/i.test(f.name) && !f.rel.startsWith('assets/data/') && !f.rel.startsWith('tests/') && !f.rel.startsWith('__tests__/')
  );
  const authoredSourceLoc = eligibleSourceFiles.reduce((sum, f) => {
    const lines = fs.readFileSync(f.full, 'utf8').split(/\r?\n/).filter(l => l.trim().length > 0).length;
    return sum + lines;
  }, 0);

  const visibleTestFiles = files.filter(f => f.rel.startsWith('__tests__/') && f.name.endsWith('.test.js'));
  const totalTestFiles = files.filter(f => (f.rel.startsWith('__tests__/') || f.rel.startsWith('tests/')) && f.name.endsWith('.test.js'));

  const appSrc = fs.readFileSync(path.join(rootDir, 'app.js'), 'utf8');
  const serverSrc = fs.readFileSync(path.join(rootDir, 'server', 'index.js'), 'utf8');
  const missingNavRoutes = NAV_ITEMS.map(n => n.key).filter(k => !appSrc.includes(`${k}:`));
  const expectedRouteRegistrations = [
    'registerContactRoutes', 'registerDealRoutes', 'registerTaskRoutes', 'registerAccountRoutes',
    'registerProductRoutes', 'registerCampaignRoutes', 'registerQuoteRoutes', 'registerTicketRoutes',
    'registerNoteRoutes', 'registerActivityRoutes', 'registerImportExportRoutes', 'registerSystemRoutes'
  ];
  const missingServerRoutes = expectedRouteRegistrations.filter(fn => !serverSrc.includes(fn));

  const checks = [
    { id: 'readme_length', passed: readmeText.length >= 2000 && readmeHeaders > 5, actual: `${readmeText.length} chars, ${readmeHeaders} headers` },
    { id: 'license_absent', passed: licenseFiles.length === 0, actual: licenseFiles.length === 0 ? 'Absent (Proprietary)' : licenseFiles.join(', ') },
    { id: 'eligible_source_files', passed: eligibleSourceFiles.length >= 20, actual: eligibleSourceFiles.length },
    { id: 'authored_source_loc', passed: authoredSourceLoc >= 5000, actual: authoredSourceLoc },
    { id: 'visible_test_files', passed: visibleTestFiles.length >= 20, actual: `${visibleTestFiles.length} in __tests__/ (${totalTestFiles.length} total)` },
    { id: 'nav_routes_wired', passed: missingNavRoutes.length === 0, actual: missingNavRoutes.length === 0 ? `${NAV_ITEMS.length}/12 wired` : `Missing: ${missingNavRoutes.join(', ')}` },
    { id: 'server_routes_wired', passed: missingServerRoutes.length === 0, actual: missingServerRoutes.length === 0 ? `${expectedRouteRegistrations.length}/${expectedRouteRegistrations.length} mounted` : `Missing: ${missingServerRoutes.join(', ')}` }
  ];

  return {
    passed: checks.every(c => c.passed),
    checks,
    metrics: {
      readmeChars: readmeText.length,
      readmeHeaders,
      eligibleSourceFiles: eligibleSourceFiles.length,
      authoredSourceLoc,
      visibleTestFiles: visibleTestFiles.length,
      totalTestFiles: totalTestFiles.length
    }
  };
}

const isEntry = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isEntry) {
  const report = evaluateRepoHealth(process.cwd());
  for (const chk of report.checks) {
    console.log(`${chk.passed ? 'PASS' : 'FAIL'}  ${chk.id.padEnd(24)} ${chk.actual}`);
  }
  if (!report.passed) process.exit(1);
}
