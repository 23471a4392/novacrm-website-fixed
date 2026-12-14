import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  filterProducts,
  findBySku,
  computeTieredUnitPrice,
  summarizeProducts
} from '../assets/modules/products.js';

const products = [
  { id: 'PRD-1', name: 'NovaCRM Enterprise Seat', sku: 'SKU-ENT-01', price: 100, category: 'Software', active: true },
  { id: 'PRD-2', name: 'Onboarding Package', sku: 'SKU-SVC-02', price: 500, category: 'Service', active: true },
  { id: 'PRD-3', name: 'Legacy Connector', sku: 'SKU-LEG-03', price: 200, category: 'Hardware', active: false }
];

describe('NovaCRM Products Module', () => {
  it('filters by category, active status, search, and SKU lookup', () => {
    expect(moduleKey).toBe('products');
    expect(moduleTitle).toBe('Products');
    expect(filterProducts(products, { activeOnly: true })).toHaveLength(2);
    expect(filterProducts(products, { category: 'Service', search: 'onboarding' })).toHaveLength(1);
    expect(findBySku(products, 'sku-ent-01').id).toBe('PRD-1');
    expect(findBySku(products, 'missing')).toBeNull();
  });

  it('calculates volume tier discounts and catalog summaries', () => {
    expect(computeTieredUnitPrice(100, 1)).toBe(100);
    expect(computeTieredUnitPrice(100, 15)).toBe(92);
    expect(computeTieredUnitPrice(100, 50)).toBe(85);
    expect(summarizeProducts(products)).toEqual({
      total: 3,
      activeCount: 2,
      avgPrice: 266.67,
      byCategory: { Software: 1, Service: 1, Hardware: 1 }
    });
  });
});
