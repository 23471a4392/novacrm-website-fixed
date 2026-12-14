import { createLruCache, memoizeSelector, debounce, throttle } from '../assets/utils/perf.js';

describe('perf utilities', () => {
  test('LRU cache evicts least recently used key and tracks hit rate', () => {
    const cache = createLruCache(2);
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('c', 3);
    expect(cache.has('b')).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.stats().hits).toBe(1);
    expect(cache.stats().misses).toBe(0);
  });

  test('memoizeSelector caches derived values and supports debounce cancel/flush', () => {
    let calls = 0;
    const sumFn = memoizeSelector((a, b) => {
      calls++;
      return a + b;
    });
    expect(sumFn(2, 3)).toBe(5);
    expect(sumFn(2, 3)).toBe(5);
    expect(calls).toBe(1);

    let fired = 0;
    const db = debounce(() => { fired++; }, 50);
    db();
    db.cancel();
    expect(fired).toBe(0);
    db();
    db.flush();
    expect(fired).toBe(1);

    let thCalls = 0;
    const th = throttle(() => { thCalls++; }, 1000);
    th();
    th();
    expect(thCalls).toBe(1);
  });
});
