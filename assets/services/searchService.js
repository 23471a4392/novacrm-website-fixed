/** NovaCRM Global Cross-Entity Search Service */

const ENTITY_CONFIG = [
  { key: 'contacts', type: 'Contact', titleField: 'name', subtitleField: 'company' },
  { key: 'deals', type: 'Deal', titleField: 'name', altTitle: 'title', subtitleField: 'company' },
  { key: 'tasks', type: 'Task', titleField: 'title', subtitleField: 'owner' },
  { key: 'accounts', type: 'Account', titleField: 'name', subtitleField: 'industry' },
  { key: 'products', type: 'Product', titleField: 'name', subtitleField: 'sku' },
  { key: 'campaigns', type: 'Campaign', titleField: 'name', subtitleField: 'channel' },
  { key: 'quotes', type: 'Quote', titleField: 'title', subtitleField: 'quoteNumber' },
  { key: 'tickets', type: 'Ticket', titleField: 'subject', subtitleField: 'severity' }
];

function scoreMatch(text, query) {
  const hay = String(text || '').toLowerCase();
  if (!hay.includes(query)) return 0;
  if (hay === query) return 100;
  if (hay.startsWith(query)) return 80;
  return 50;
}

export function globalSearch(db = {}, query = '', { limit = 25, types = null } = {}) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const allowedTypes = Array.isArray(types) && types.length ? new Set(types) : null;
  const results = [];

  for (const cfg of ENTITY_CONFIG) {
    if (allowedTypes && !allowedTypes.has(cfg.key)) continue;
    const rows = Array.isArray(db[cfg.key]) ? db[cfg.key] : [];
    for (const item of rows) {
      const title = item[cfg.titleField] ?? (cfg.altTitle ? item[cfg.altTitle] : '') ?? '';
      const subtitle = item[cfg.subtitleField] ?? '';
      const primaryScore = scoreMatch(title, q);
      const secondaryScore = scoreMatch(subtitle, q) * 0.6;
      const bodyScore = primaryScore === 0 && secondaryScore === 0 && JSON.stringify(item).toLowerCase().includes(q) ? 25 : 0;
      const score = Math.max(primaryScore, secondaryScore, bodyScore);
      if (score > 0) {
        results.push({
          id: item.id,
          entityKey: cfg.key,
          type: cfg.type,
          title: String(title),
          subtitle: String(subtitle),
          route: `#${cfg.key}/${encodeURIComponent(String(item.id))}`,
          score
        });
      }
    }
  }

  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title)).slice(0, limit);
}
