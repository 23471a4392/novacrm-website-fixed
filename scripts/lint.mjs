/**
 * NovaCRM Static Linter & Security Code Analyzer
 * Runs zero-dependency syntax, code quality, and security hygiene checks across source files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', 'coverage', 'dist']);

function collectFiles(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, exts, out);
    } else if (exts.some(ext => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

const jsFiles = collectFiles(ROOT, ['.js', '.mjs']).filter(
  f => !f.includes(`${path.sep}assets${path.sep}data${path.sep}`)
);

const errors = [];
const warnings = [];

for (const file of jsFiles) {
  const rel = path.relative(ROOT, file);
  const src = fs.readFileSync(file, 'utf8');

  // 1. Node syntax check
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`${rel}: Syntax check failed -> ${err.stderr?.toString().trim() || err.message}`);
  }

  // 2. Security & quality rules (skip linter itself for pattern definitions)
  if (rel !== path.join('scripts', 'lint.mjs')) {
    const lines = src.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const lineNum = idx + 1;
      const trimmed = line.trim();
      if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;
      if (/\beval\s*\(/.test(line)) {
        errors.push(`${rel}:${lineNum}: Disallowed use of eval()`);
      }
      if (/\bnew\s+Function\s*\(/.test(line)) {
        errors.push(`${rel}:${lineNum}: Disallowed use of new Function()`);
      }
      if (/\bdocument\.write\s*\(/.test(line)) {
        errors.push(`${rel}:${lineNum}: Disallowed use of document.write()`);
      }
      if (/^\s*var\s+/.test(line)) {
        warnings.push(`${rel}:${lineNum}: Prefer let/const over var`);
      }
      if (/\bdebugger\b/.test(line)) {
        errors.push(`${rel}:${lineNum}: Leftover debugger statement`);
      }
    });
  }
}

// 3. Check JSON manifests
for (const jsonName of ['package.json']) {
  const full = path.join(ROOT, jsonName);
  if (fs.existsSync(full)) {
    try {
      JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (err) {
      errors.push(`${jsonName}: Invalid JSON -> ${err.message}`);
    }
  }
}

if (warnings.length) {
  console.warn(`Lint warnings (${warnings.length}):`);
  warnings.forEach(w => console.warn(`  WARN  ${w}`));
}

if (errors.length) {
  console.error(`Lint errors (${errors.length}):`);
  errors.forEach(e => console.error(`  ERR   ${e}`));
  process.exit(1);
}

console.log(`Lint passed: ${jsFiles.length} JS/MJS source files checked, 0 errors, ${warnings.length} warnings.`);
