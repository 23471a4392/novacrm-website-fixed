import { describe, it, expect } from '@jest/globals';
import { normalizeCatalogRecord, loadCatalogSlice, loadStarterPack } from '../assets/services/catalogService.js';

describe('NovaCRM Catalog Service', () => {
  it('normalizes catalog records and loads sliced reference data lazily', async () => {
    expect(normalizeCatalogRecord('deals', { title: 'Opp 1', closeDate: '2026-09-01' })).toMatchObject({
      name: 'Opp 1',
      close: '2026-09-01'
    });

    const slice = await loadCatalogSlice('products', 10, 5);
    expect(slice.totalAvailable).toBe(1500);
    expect(slice.items).toHaveLength(10);
    expect(slice.items[0].id).toBe('PRD-00006');
  });

  it('loads starter pack across 6 CRM collections and rejects unknown types', async () => {
    const pack = await loadStarterPack(5);
    expect(pack.contacts).toHaveLength(5);
    expect(pack.deals[0].name).toBeTruthy();
    expect(pack.tasks[0].due).toBeTruthy();
    expect(pack.accounts).toHaveLength(5);
    expect(pack.products).toHaveLength(5);
    expect(pack.campaigns).toHaveLength(5);
    await expect(loadCatalogSlice('unknown')).rejects.toThrow(/Unknown catalog/);
  });
});
