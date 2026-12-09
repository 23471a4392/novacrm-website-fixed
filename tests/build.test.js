import { describe, it, expect } from '@jest/globals';
import { extractHtmlAssets, sha256, verifyBuild } from '../scripts/build.mjs';

describe('NovaCRM Static Build Validator', () => {
  it('extracts local asset references from HTML', () => {
    const html = '<link rel="stylesheet" href="styles.css"><script src="app.js"></script><a href="https://example.com">ext</a>';
    expect(extractHtmlAssets(html)).toEqual(['styles.css', 'app.js']);
  });

  it('computes deterministic SHA-256 digests', () => {
    expect(sha256('novacrm')).toHaveLength(64);
    expect(sha256('novacrm')).toBe(sha256('novacrm'));
  });

  it('verifies project entry build and generates manifest', () => {
    const manifest = verifyBuild(process.cwd());
    expect(manifest.assetCount).toBeGreaterThanOrEqual(3);
    expect(manifest.totalBytes).toBeGreaterThan(1000);
    expect(manifest.assets.map(a => a.path)).toContain('index.html');
    expect(manifest.assets.map(a => a.path)).toContain('styles.css');
    expect(manifest.assets.map(a => a.path)).toContain('app.js');
  });
});
