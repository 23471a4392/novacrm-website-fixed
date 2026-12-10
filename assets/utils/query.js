/**
 * NovaCRM Query, Multi-Facet Filtering, Sorting, and Pagination Engine
 */

export function matchesQuery(record, query, fields = null) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  if (!record || typeof record !== 'object') return false;
  const targetKeys = Array.isArray(fields) && fields.length ? fields : Object.keys(record);
  return targetKeys.some(k => {
    const val = record[k];
    if (val == null) return false;
    if (Array.isArray(val)) return val.some(item => String(item).toLowerCase().includes(q));
    return String(val).toLowerCase().includes(q);
  });
}

export function applyFacets(items, facets = {}) {
  if (!Array.isArray(items)) return [];
  const active = Object.entries(facets || {}).filter(([, val]) => val != null && val !== '' && val !== 'All');
  if (!active.length) return items;

  return items.filter(item =>
    active.every(([key, expected]) => {
      const val = item?.[key];
      if (Array.isArray(val)) {
        return val.map(v => String(v).toLowerCase()).includes(String(expected).toLowerCase());
      }
      return String(val ?? '').toLowerCase() === String(expected).toLowerCase();
    })
  );
}

export function sortItems(items, sortBy = '', sortDir = 'asc') {
  if (!Array.isArray(items) || !sortBy) return [...(items || [])];
  const dir = String(sortDir).toLowerCase() === 'desc' ? -1 : 1;
  return [...items].sort((a, b) => {
    const av = a?.[sortBy];
    const bv = b?.[sortBy];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') {
      return (av - bv) * dir;
    }
    return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
  });
}

export function paginate(items, page = 1, pageSize = 20) {
  const list = Array.isArray(items) ? items : [];
  const size = Math.max(1, Math.floor(Number(pageSize) || 20));
  const totalItems = list.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / size));
  const currentPage = Math.min(totalPages, Math.max(1, Math.floor(Number(page) || 1)));
  const start = (currentPage - 1) * size;
  return {
    items: list.slice(start, start + size),
    page: currentPage,
    pageSize: size,
    totalItems,
    totalPages,
    hasPrev: currentPage > 1,
    hasNext: currentPage < totalPages
  };
}

export function queryCollection(items, options = {}) {
  const { search = '', searchFields = null, facets = {}, sortBy = '', sortDir = 'asc', page = 1, pageSize = 20 } = options;
  const filtered = applyFacets(items, facets).filter(item => matchesQuery(item, search, searchFields));
  const sorted = sortItems(filtered, sortBy, sortDir);
  return paginate(sorted, page, pageSize);
}
