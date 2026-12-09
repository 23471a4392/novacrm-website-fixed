import { describe, it, expect, jest } from '@jest/globals';
import { createStore } from '../assets/core/store.js';

describe('NovaCRM State Store', () => {
  it('initializes with cloned state and updates immutably', () => {
    const seed = { page: 'dashboard', count: 1 };
    const store = createStore(seed);
    seed.count = 999;

    expect(store.getState()).toEqual({ page: 'dashboard', count: 1 });
    store.setState(s => ({ count: s.count + 1 }), 'increment');
    expect(store.getState().count).toBe(2);
  });

  it('notifies subscribers and selector listeners only when slice changes', () => {
    const store = createStore({ page: 'dashboard', search: '' });
    const allSpy = jest.fn();
    const pageSpy = jest.fn();

    store.subscribe(allSpy);
    store.select(s => s.page, pageSpy);

    store.setState({ search: 'acme' });
    expect(allSpy).toHaveBeenCalledTimes(1);
    expect(pageSpy).not.toHaveBeenCalled();

    store.setState({ page: 'contacts' });
    expect(allSpy).toHaveBeenCalledTimes(2);
    expect(pageSpy).toHaveBeenCalledWith('contacts', 'dashboard', expect.any(Object));
  });

  it('supports undo, redo, history limits, batching, and reset', () => {
    const store = createStore({ step: 0 }, { maxHistory: 2 });
    store.setState({ step: 1 }, 's1');
    store.setState({ step: 2 }, 's2');
    store.setState({ step: 3 }, 's3');

    expect(store.getHistory().pastCount).toBe(2);
    expect(store.canUndo()).toBe(true);
    expect(store.undo()).toBe(true);
    expect(store.getState().step).toBe(2);
    expect(store.canRedo()).toBe(true);
    expect(store.redo()).toBe(true);
    expect(store.getState().step).toBe(3);

    const batchSpy = jest.fn();
    store.subscribe(batchSpy);
    store.batch(() => {
      store.setState({ step: 4 }, 'b1');
      store.setState({ step: 5 }, 'b2');
    });
    expect(batchSpy).toHaveBeenCalledTimes(1);
    expect(store.getState().step).toBe(5);

    store.reset({ step: 0 });
    expect(store.canUndo()).toBe(false);
    expect(store.getState().step).toBe(0);
  });
});
