import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  calculateQuoteTotals,
  createQuoteRecord,
  transitionQuoteStatus
} from '../assets/modules/quotes.js';

describe('NovaCRM Quotes (CPQ) Module', () => {
  it('calculates line item subtotal, discount, tax, and grand total', () => {
    expect(moduleKey).toBe('quotes');
    expect(moduleTitle).toBe('Quotes');
    const totals = calculateQuoteTotals(
      [
        { sku: 'SKU-1', qty: 2, unitPrice: 500 },
        { sku: 'SKU-2', qty: 1, unitPrice: 1000 }
      ],
      10,
      18
    );
    expect(totals).toEqual({
      subtotal: 2000,
      discountAmount: 200,
      taxAmount: 324,
      total: 2124
    });
  });

  it('creates quote records with defaults and transitions statuses safely', () => {
    const q = createQuoteRecord({
      id: 101,
      title: 'Acme Enterprise Quote',
      company: 'Acme Technologies',
      items: [{ sku: 'SKU-1', qty: 5, unitPrice: 100 }],
      discountPercent: 0,
      taxPercent: 10
    });
    expect(q.status).toBe('Draft');
    expect(q.total).toBe(550);

    const updated = transitionQuoteStatus([q], 101, 'Accepted');
    expect(updated[0].status).toBe('Accepted');
    expect(transitionQuoteStatus([q], 101, 'Invalid')[0].status).toBe('Draft');
  });
});
