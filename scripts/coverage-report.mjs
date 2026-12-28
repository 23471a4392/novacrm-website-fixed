/**
 * NovaCRM Coverage Verification & Layer Breakdown Reporter
 * Generates coverage/coverage-summary.json via Jest and summarizes coverage per architectural layer.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const quickMode = process.argv.includes('--quick');
const summaryPath = path.join(ROOT, 'coverage', 'coverage-summary.json');

const jestArgs = [
  '--experimental-vm-modules',
  'node_modules/jest/bin/jest.js',
  '--coverage',
  '--coverageReporters=json-summary',
  '--coverageReporters=text'
];
if (quickMode) jestArgs.push('--testPathIgnorePatterns=catalogs');

execFileSync(process.execPath, jestArgs, { stdio: 'inherit', cwd: ROOT });

if (!fs.existsSync(summaryPath)) {
  console.error('Coverage summary not generated:', summaryPath);
  process.exit(1);
}

const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
const total = summary.total || {};
const layers = {};

for (const [absFile, metrics] of Object.entries(summary)) {
  if (absFile === 'total') continue;
  const rel = path.relative(ROOT, absFile).replace(/\\/g, '/');
  const layer = rel.split('/').slice(0, 2).join('/');
  if (!layers[layer]) layers[layer] = { files: 0, linesTotal: 0, linesCovered: 0, stmtsTotal: 0, stmtsCovered: 0 };
  layers[layer].files++;
  layers[layer].linesTotal += metrics.lines?.total || 0;
  layers[layer].linesCovered += metrics.lines?.covered || 0;
  layers[layer].stmtsTotal += metrics.statements?.total || 0;
  layers[layer].stmtsCovered += metrics.statements?.covered || 0;
}

console.log('\nLayer Coverage Summary:');
for (const [layer, d] of Object.entries(layers).sort(([a], [b]) => a.localeCompare(b))) {
  const linePct = d.linesTotal ? ((d.linesCovered / d.linesTotal) * 100).toFixed(2) : '100.00';
  const stmtPct = d.stmtsTotal ? ((d.stmtsCovered / d.stmtsTotal) * 100).toFixed(2) : '100.00';
  console.log(`  ${layer.padEnd(20)} files=${String(d.files).padStart(2)}  lines=${linePct}%  statements=${stmtPct}%`);
}

console.log(
  `\nGlobal Total: lines=${total.lines?.pct}%  statements=${total.statements?.pct}%  functions=${total.functions?.pct}%  branches=${total.branches?.pct}%`
);
