import { describe, it, expect, jest } from '@jest/globals';
import { parseHash, buildHash, createRouter } from '../assets/core/router.js';

describe('NovaCRM SPA Router', () => {
  it('parses hash paths, entity IDs, and query parameters', () => {
    expect(parseHash('#contacts/CON-001?status=Active')).toEqual({
      page: 'contacts',
      id: 'CON-001',
      query: { status: 'Active' },
      raw: '#contacts/CON-001?status=Active'
    });
    expect(parseHash('#unknown/123').page).toBe('dashboard');
    expect(parseHash('').page).toBe('dashboard');
  });

  it('builds normalized hash URLs', () => {
    expect(buildHash('deals', 11, { stage: 'Proposal', empty: '' })).toBe('#deals/11?stage=Proposal');
    expect(buildHash('reports')).toBe('#reports');
  });

  it('navigates, falls back for invalid routes, and notifies subscribers', () => {
    const router = createRouter({ initialHash: '#dashboard' });
    const spy = jest.fn();
    const unsub = router.onChange(spy);

    const route = router.navigate('accounts', 'ACC-5', { region: 'EMEA' });
    expect(route.page).toBe('accounts');
    expect(route.id).toBe('ACC-5');
    expect(spy).toHaveBeenCalledTimes(1);

    router.syncFromHash('#tickets/T-9');
    expect(router.getCurrent().page).toBe('tickets');
    expect(router.getCurrent().id).toBe('T-9');

    unsub();
    router.navigate('invalid-page');
    expect(router.getCurrent().page).toBe('dashboard');
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
