/**
 * NovaCRM Structured Client Logger & Error Telemetry Ring Buffer
 */

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

export function createLogger(options = {}) {
  const minLevel = LEVELS[options.level || 'info'] || LEVELS.info;
  const maxEntries = Number.isInteger(options.maxEntries) && options.maxEntries > 0 ? options.maxEntries : 100;
  const sink = typeof options.sink === 'function' ? options.sink : null;
  const entries = [];

  function write(level, message, context = {}) {
    const num = LEVELS[level] || LEVELS.info;
    if (num < minLevel) return null;
    const entry = {
      id: entries.length + 1,
      level,
      message: String(message || ''),
      context: context && typeof context === 'object' ? { ...context } : { value: context },
      timestamp: new Date().toISOString()
    };
    entries.push(entry);
    if (entries.length > maxEntries) entries.shift();
    if (sink) sink(entry);
    return entry;
  }

  return {
    debug: (msg, ctx) => write('debug', msg, ctx),
    info: (msg, ctx) => write('info', msg, ctx),
    warn: (msg, ctx) => write('warn', msg, ctx),
    error: (msg, ctx) => write('error', msg, ctx),
    getEntries: (level = null) => (level ? entries.filter(e => e.level === level) : [...entries]),
    clear: () => { entries.length = 0; },
    exportJson: () => JSON.stringify(entries, null, 2)
  };
}

export const logger = createLogger({ level: 'info' });
