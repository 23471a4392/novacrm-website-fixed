/** NovaCRM Products & Pricing Domain Module */

export const moduleKey = 'products';
export const moduleTitle = 'Products';

export function filterProducts(list, { category = '', activeOnly = false, search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return (Array.isArray(list) ? list : []).filter(p => {
    if (activeOnly && p.active === false) return false;
    if (category && category !== 'All' && p.category !== category) return false;
    if (q) {
      const hay = `${p.name || ''} ${p.sku || ''} ${p.category || ''} ${p.description || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function findBySku(list, sku) {
  const target = String(sku || '').trim().toLowerCase();
  if (!target) return null;
  return (Array.isArray(list) ? list : []).find(p => String(p.sku || '').trim().toLowerCase() === target) || null;
}

export function computeTieredUnitPrice(basePrice, quantity = 1) {
  const price = Math.max(0, Number(basePrice) || 0);
  const qty = Math.max(1, Number(quantity) || 1);
  if (qty >= 50) return Number((price * 0.85).toFixed(2));
  if (qty >= 10) return Number((price * 0.92).toFixed(2));
  return Number(price.toFixed(2));
}

export function summarizeProducts(list) {
  const items = Array.isArray(list) ? list : [];
  const byCategory = {};
  let activeCount = 0;
  let totalListPrice = 0;
  for (const p of items) {
    if (p.active !== false) activeCount++;
    totalListPrice += Number(p.price) || 0;
    const cat = p.category || 'Uncategorized';
    byCategory[cat] = (byCategory[cat] || 0) + 1;
  }
  return {
    total: items.length,
    activeCount,
    avgPrice: items.length ? Number((totalListPrice / items.length).toFixed(2)) : 0,
    byCategory
  };
}
