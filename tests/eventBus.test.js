import { describe, it, expect, jest } from '@jest/globals';
import { createEventBus } from '../assets/core/eventBus.js';

describe('NovaCRM EventBus', () => {
  it('subscribes, emits payloads with metadata, and unsubscribes', () => {
    const bus = createEventBus();
    const received = [];
    const unsub = bus.on('contact:created', (data, meta) => received.push({ data, event: meta.event }));

    expect(bus.listenerCount('contact:created')).toBe(1);
    expect(bus.emit('contact:created', { id: 1 })).toBe(1);
    expect(received).toEqual([{ data: { id: 1 }, event: 'contact:created' }]);

    unsub();
    expect(bus.listenerCount('contact:created')).toBe(0);
    expect(bus.emit('contact:created', { id: 2 })).toBe(0);
  });

  it('supports once listeners and wildcard subscriptions', () => {
    const bus = createEventBus();
    const onceCalls = [];
    const wildCalls = [];

    bus.once('deal:won', d => onceCalls.push(d.id));
    bus.on('*', (d, meta) => wildCalls.push(`${meta.event}:${d.id}`));

    bus.emit('deal:won', { id: 10 });
    bus.emit('deal:won', { id: 11 });

    expect(onceCalls).toEqual([10]);
    expect(wildCalls).toEqual(['deal:won:10', 'deal:won:11']);
  });

  it('isolates listener errors and invokes onError hook', () => {
    const onError = jest.fn();
    const bus = createEventBus({ onError });
    const healthy = jest.fn();

    bus.on('task:done', () => {
      throw new Error('boom');
    });
    bus.on('task:done', healthy);

    const delivered = bus.emit('task:done', { ok: true });
    expect(delivered).toBe(1);
    expect(healthy).toHaveBeenCalledWith({ ok: true }, expect.objectContaining({ event: 'task:done' }));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('validates inputs and supports clear()', () => {
    const bus = createEventBus();
    expect(() => bus.on('', () => {})).toThrow(TypeError);
    expect(() => bus.on('x', 'not-fn')).toThrow(TypeError);
    expect(() => bus.once('x', null)).toThrow(TypeError);
    expect(() => bus.emit('')).toThrow(TypeError);

    bus.on('a', () => {});
    bus.on('b', () => {});
    expect(bus.listenerCount()).toBe(2);
    bus.clear('a');
    expect(bus.listenerCount()).toBe(1);
    bus.clear();
    expect(bus.listenerCount()).toBe(0);
  });
});
