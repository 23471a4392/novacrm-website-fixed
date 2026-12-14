import { renderQuotesView, renderQuoteFormModal, renderQuotePreviewModal } from '../assets/views/quotesView.js';

describe('quotesView', () => {
  const quote = {
    id: 'q1',
    quoteNumber: 'QT-1042',
    title: 'Annual Enterprise Subscription',
    company: 'Zenith Labs',
    owner: 'Priya',
    status: 'Sent',
    discountPercent: 10,
    taxPercent: 18,
    validUntil: '2026-12-31',
    items: [{ name: 'CRM Seats', qty: 10, unitPrice: 100 }]
  };

  test('renders quotes table and calculated totals', () => {
    const html = renderQuotesView({ settings: { currency: 'USD' }, quotes: [quote] }, {});
    expect(html).toContain('QT-1042');
    expect(html).toContain('Annual Enterprise Subscription');
    expect(html).toContain('Zenith Labs');
    expect(html).toContain('Sent');
  });

  test('renders CPQ quote modal and printable quote preview', () => {
    const modal = renderQuoteFormModal(quote, [{ id: 'd1', title: 'Zenith Expansion' }], [], {});
    expect(modal).toContain('Edit CPQ Quote');
    expect(modal).toContain('Subtotal:');

    const preview = renderQuotePreviewModal(quote, 'USD');
    expect(preview).toContain('Print Proposal');
    expect(preview).toContain('$1,062');
  });
});
