/**
 * NovaCRM Static Build Validator & Integrity Manifest Generator
 * Verifies entry HTML, stylesheets, scripts, and emits dist/build-manifest.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export function extractHtmlAssets(html) {
  const refs = [];
  const regex = /(?:src|href)=["']([^"']+)["']/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    const ref = match[1];
    if (!ref.startsWith('http://') && !ref.startsWith('https://') && !ref.startsWith('#') && !ref.startsWith('data:')) {
      refs.push(ref);
    }
  }
  return refs;
}

export function verifyBuild(rootDir = process.cwd()) {
  const indexPath = path.join(rootDir, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error('Missing entry point: index.html');
  }
  const html = fs.readFileSync(indexPath, 'utf8');
  const refs = extractHtmlAssets(html);
  const assets = [];

  for (const ref of ['index.html', ...refs]) {
    const cleanRef = ref.split('?')[0].split('#')[0];
    const abs = path.join(rootDir, cleanRef);
    if (!fs.existsSync(abs)) {
      throw new Error(`Broken asset reference in index.html: ${cleanRef}`);
    }
    const buf = fs.readFileSync(abs);
    assets.push({
      path: cleanRef,
      bytes: buf.length,
      sha256: sha256(buf)
    });
  }

  const distDir = path.join(rootDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const manifest = {
    name: 'novacrm-website',
    generatedAt: new Date().toISOString(),
    assetCount: assets.length,
    totalBytes: assets.reduce((sum, a) => sum + a.bytes, 0),
    assets
  };
  fs.writeFileSync(path.join(distDir, 'build-manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  return manifest;
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('build.mjs')) {
  const manifest = verifyBuild(process.cwd());
  console.log(`Build verified: ${manifest.assetCount} entry assets (${manifest.totalBytes} bytes) -> dist/build-manifest.json`);
}
