import { evaluateRepoHealth } from '../scripts/repo-health.mjs';

describe('repository health and policy compliance', () => {
  test('satisfies documentation, proprietary policy, authored source counts, test discovery, and route wiring', () => {
    const result = evaluateRepoHealth(process.cwd());
    expect(result.passed).toBe(true);
    expect(result.metrics.readmeChars).toBeGreaterThanOrEqual(2000);
    expect(result.metrics.eligibleSourceFiles).toBeGreaterThanOrEqual(20);
    expect(result.metrics.authoredSourceLoc).toBeGreaterThanOrEqual(5000);
    expect(result.metrics.visibleTestFiles).toBeGreaterThanOrEqual(20);
  });
});
