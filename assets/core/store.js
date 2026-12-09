/**
 * NovaCRM Reactive State Store
 * Centralized immutable-snapshot store with selector subscriptions, batching, and undo/redo history.
 */

function deepClone(value) {
  if (value === null || typeof value !== 'object') return value;
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

export function createStore(initialState = {}, options = {}) {
  const maxHistory = Number.isInteger(options.maxHistory) && options.maxHistory > 0 ? options.maxHistory : 30;
  let state = deepClone(initialState);
  let past = [];
  let future = [];
  let batchDepth = 0;
  let dirtyInBatch = false;
  const listeners = new Set();

  function getState() {
    return deepClone(state);
  }

  function notify(meta) {
    if (batchDepth > 0) {
      dirtyInBatch = true;
      return;
    }
    const snapshot = getState();
    for (const fn of [...listeners]) {
      fn(snapshot, meta);
    }
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('Store listener must be a function');
    }
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function select(selectorFn, listener, eq = Object.is) {
    if (typeof selectorFn !== 'function' || typeof listener !== 'function') {
      throw new TypeError('Selector and listener must be functions');
    }
    let prev = selectorFn(state);
    return subscribe((nextState, meta) => {
      const next = selectorFn(nextState);
      if (!eq(prev, next)) {
        const oldVal = prev;
        prev = next;
        listener(next, oldVal, meta);
      }
    });
  }

  function setState(updater, action = 'update', recordHistory = true) {
    const prevSnapshot = deepClone(state);
    const patch = typeof updater === 'function' ? updater(deepClone(state)) : updater;
    if (!patch || typeof patch !== 'object') return getState();

    const nextState = Array.isArray(state) ? deepClone(patch) : { ...deepClone(state), ...deepClone(patch) };
    if (recordHistory) {
      past.push({ state: prevSnapshot, action });
      if (past.length > maxHistory) past.shift();
      future = [];
    }
    state = nextState;
    notify({ action, timestamp: Date.now() });
    return getState();
  }

  function batch(fn) {
    batchDepth++;
    try {
      fn();
    } finally {
      batchDepth--;
      if (batchDepth === 0 && dirtyInBatch) {
        dirtyInBatch = false;
        notify({ action: 'batch', timestamp: Date.now() });
      }
    }
  }

  function canUndo() {
    return past.length > 0;
  }

  function canRedo() {
    return future.length > 0;
  }

  function undo() {
    if (!past.length) return false;
    const prev = past.pop();
    future.push({ state: deepClone(state), action: prev.action });
    state = prev.state;
    notify({ action: `undo:${prev.action}`, timestamp: Date.now() });
    return true;
  }

  function redo() {
    if (!future.length) return false;
    const next = future.pop();
    past.push({ state: deepClone(state), action: next.action });
    state = next.state;
    notify({ action: `redo:${next.action}`, timestamp: Date.now() });
    return true;
  }

  function reset(nextInitial = initialState) {
    past = [];
    future = [];
    state = deepClone(nextInitial);
    notify({ action: 'reset', timestamp: Date.now() });
    return getState();
  }

  function getHistory() {
    return {
      pastCount: past.length,
      futureCount: future.length,
      actions: past.map(p => p.action)
    };
  }

  return { getState, setState, subscribe, select, batch, undo, redo, canUndo, canRedo, reset, getHistory };
}
