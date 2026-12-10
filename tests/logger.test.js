import { describe, it, expect, jest } from '@jest/globals';
import { createLogger } from '../assets/core/logger.js';

describe('NovaCRM Structured Logger', () => {
  it('filters below minLevel and records structured entries', () => {
    const sink = jest.fn();
    const log = createLogger({ level: 'warn', sink });

    expect(log.debug('ignored')).toBeNull();
    expect(log.info('ignored')).toBeNull();
    const warnEntry = log.warn('Slow query', { ms: 250 });
    const errEntry = log.error('Save failed', { entity: 'contact' });

    expect(warnEntry.level).toBe('warn');
    expect(errEntry.context.entity).toBe('contact');
    expect(sink).toHaveBeenCalledTimes(2);
    expect(log.getEntries('error')).toHaveLength(1);
  });

  it('bounds ring buffer size and exports JSON', () => {
    const log = createLogger({ level: 'debug', maxEntries: 2 });
    log.info('one');
    log.info('two');
    log.info('three');

    const all = log.getEntries();
    expect(all.map(e => e.message)).toEqual(['two', 'three']);
    expect(JSON.parse(log.exportJson())).toHaveLength(2);

    log.clear();
    expect(log.getEntries()).toHaveLength(0);
  });
});
