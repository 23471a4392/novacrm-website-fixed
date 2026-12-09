/**
 * NovaCRM Event Bus
 * Lightweight pub/sub dispatcher with wildcard listeners, once-subscriptions, and safe error isolation.
 */

export function createEventBus(options = {}) {
  const listeners = new Map();
  const onError = typeof options.onError === 'function' ? options.onError : null;

  function on(event, handler) {
    if (typeof event !== 'string' || !event.trim()) {
      throw new TypeError('Event name must be a non-empty string');
    }
    if (typeof handler !== 'function') {
      throw new TypeError('Event handler must be a function');
    }
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event).add(handler);
    return () => off(event, handler);
  }

  function once(event, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('Event handler must be a function');
    }
    const wrapper = (payload, meta) => {
      off(event, wrapper);
      handler(payload, meta);
    };
    return on(event, wrapper);
  }

  function off(event, handler) {
    const bucket = listeners.get(event);
    if (!bucket) return false;
    const removed = bucket.delete(handler);
    if (bucket.size === 0) {
      listeners.delete(event);
    }
    return removed;
  }

  function emit(event, payload) {
    if (typeof event !== 'string' || !event.trim()) {
      throw new TypeError('Event name must be a non-empty string');
    }
    const meta = { event, timestamp: Date.now() };
    let delivered = 0;

    const dispatch = (set) => {
      if (!set) return;
      for (const fn of [...set]) {
        try {
          fn(payload, meta);
          delivered++;
        } catch (err) {
          if (onError) onError(err, event, payload);
        }
      }
    };

    dispatch(listeners.get(event));
    if (event !== '*') {
      dispatch(listeners.get('*'));
    }
    return delivered;
  }

  function listenerCount(event) {
    if (event) {
      return listeners.get(event)?.size || 0;
    }
    let total = 0;
    for (const set of listeners.values()) {
      total += set.size;
    }
    return total;
  }

  function clear(event) {
    if (event) {
      listeners.delete(event);
    } else {
      listeners.clear();
    }
  }

  return { on, once, off, emit, listenerCount, clear };
}

export const bus = createEventBus();
