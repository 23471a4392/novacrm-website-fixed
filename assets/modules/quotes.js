/** NovaCRM CPQ Quotes Domain Module */

export const moduleKey = 'quotes';
export const moduleTitle = 'Quotes';
export const QUOTE_STATUSES = ['Draft', 'Sent', 'Accepted', 'Declined'];

export function calculateQuoteTotals(items = [], discountPercent = 0, taxPercent = 18) {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.qty ?? item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice ?? item.price) || 0);
    return sum + qty * price;
  }, 0);
  const discRate = Math.max(0, Math.min(100, Number(discountPercent) || 0));
  const taxRate = Math.max(0, Math.min(100, Number(taxPercent) || 0));
  const discountAmount = Number(((subtotal * discRate) / 100).toFixed(2));
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxAmount = Number(((taxable * taxRate) / 100).toFixed(2));
  const total = Number((taxable + taxAmount).toFixed(2));
  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount,
    taxAmount,
    total
  };
}

export function createQuoteRecord(input = {}) {
  const totals = calculateQuoteTotals(input.items, input.discountPercent, input.taxPercent ?? 18);
  return {
    id: input.id || Date.now(),
    quoteNumber: input.quoteNumber || `QT-${String(Date.now()).slice(-6)}`,
    title: String(input.title || 'Untitled Quote').trim(),
    dealId: input.dealId ?? null,
    company: String(input.company || '').trim(),
    owner: String(input.owner || 'Priya').trim(),
    status: QUOTE_STATUSES.includes(input.status) ? input.status : 'Draft',
    items: Array.isArray(input.items) ? input.items : [],
    discountPercent: Number(input.discountPercent) || 0,
    taxPercent: input.taxPercent != null ? Number(input.taxPercent) : 18,
    validUntil: input.validUntil || '',
    ...totals
  };
}

export function transitionQuoteStatus(list, id, nextStatus) {
  if (!QUOTE_STATUSES.includes(nextStatus)) return list;
  return (Array.isArray(list) ? list : []).map(q => (q.id === id ? { ...q, status: nextStatus } : q));
}
