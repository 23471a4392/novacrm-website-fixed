/** NovaCRM Performance Utilities: LRU Cache, Selector Memoization, Debounce & Throttle */

/** Create a bounded LRU cache tracking hit/miss telemetry. */
export function createLruCache(maxSize = 100) {
  const limit = Math.max(1, Number(maxSize) || 100);
  const map = new Map();
  let hits = 0;
  let misses = 0;

  function get(key) {
    if (!map.has(key)) {
      misses++;
      return undefined;
    }
    const val = map.get(key);
    map.delete(key);
    map.set(key, val);
    hits++;
    return val;
  }

  function set(key, value) {
    if (map.has(key)) {
      map.delete(key);
    } else if (map.size >= limit) {
      const oldestKey = map.keys().next().value;
      map.delete(oldestKey);
    }
    map.set(key, value);
    return value;
  }

  function has(key) {
    return map.has(key);
  }

  function remove(key) {
    return map.delete(key);
  }

  function clear() {
    map.clear();
    hits = 0;
    misses = 0;
  }

  function stats() {
    const total = hits + misses;
    return {
      size: map.size,
      capacity: limit,
      hits,
      misses,
      hitRate: total ? Number((hits / total).toFixed(4)) : 0
    };
  }

  return { get, set, has, delete: remove, clear, stats };
}

/** Memoize a pure derivation function keyed by custom cacheKey builder or identity args. */
export function memoizeSelector(fn, keyFn = (...args) => JSON.stringify(args), maxEntries = 50) {
  const cache = createLruCache(maxEntries);
  const wrapped = (...args) => {
    const key = keyFn(...args);
    const cached = cache.get(key);
    if (cached !== undefined) return cached;
    const computed = fn(...args);
    cache.set(key, computed);
    return computed;
  };
  wrapped.clear = () => cache.clear();
  wrapped.stats = () => cache.stats();
  return wrapped;
}

/** Debounce frequent UI callbacks with cancel() and flush() lifecycle helpers. */
export function debounce(fn, waitMs = 150) {
  let timer = null;
  let lastArgs = null;

  function debounced(...args) {
    lastArgs = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      const runArgs = lastArgs;
      lastArgs = null;
      fn(...(runArgs || []));
    }, waitMs);
  }

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    lastArgs = null;
  };

  debounced.flush = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    const runArgs = lastArgs;
    lastArgs = null;
    fn(...(runArgs || []));
  };

  return debounced;
}

/** Throttle high-frequency callbacks such as drag feedback or resize listeners. */
export function throttle(fn, intervalMs = 100) {
  let lastRun = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastRun >= intervalMs) {
      lastRun = now;
      return fn(...args);
    }
    return undefined;
  };
}
