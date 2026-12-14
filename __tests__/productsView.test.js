import { renderProductsView, renderProductFormModal } from '../assets/views/productsView.js';

describe('productsView', () => {
  test('renders SKU catalog, tiered volume discount pricing, and filters active products', () => {
    const db = {
      settings: { currency: 'USD' },
      products: [
        { id: 'pr1', sku: 'NOVA-PRO', name: 'Nova Pro Seat', category: 'Software', price: 1000, active: true, description: 'Core license' },
        { id: 'pr2', sku: 'NOVA-OLD', name: 'Legacy Pack', category: 'Software', price: 500, active: false }
      ]
    };
    const activeHtml = renderProductsView(db, { activeOnly: true });
    expect(activeHtml).toContain('NOVA-PRO');
    expect(activeHtml).toContain('$920');
    expect(activeHtml).toContain('$850');
    expect(activeHtml).not.toContain('NOVA-OLD');
  });

  test('renders validation errors and SKU fields in product modal', () => {
    const modal = renderProductFormModal(null, { sku: 'SKU is required', price: 'Price must be >= 0' });
    expect(modal).toContain('SKU is required');
    expect(modal).toContain('Price must be &gt;= 0');
  });
});
