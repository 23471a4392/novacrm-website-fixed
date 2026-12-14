import { renderCampaignsView, renderCampaignFormModal } from '../assets/views/campaignsView.js';

describe('campaignsView', () => {
  test('renders campaign metrics, CPL, ROI badge, and channel filters', () => {
    const html = renderCampaignsView(
      {
        settings: { currency: 'USD' },
        campaigns: [
          { id: 'cp1', name: 'Q4 Search Blitz', channel: 'Search', status: 'Active', budget: 10000, leads: 20, startDate: '2026-10-01' },
          { id: 'cp2', name: 'APAC Webinar', channel: 'Webinar', status: 'Planned', budget: 4000, leads: 0 }
        ]
      },
      { channel: 'Search' }
    );
    expect(html).toContain('Q4 Search Blitz');
    expect(html).toContain('$500');
    expect(html).toContain('+200%');
    expect(html).not.toContain('APAC Webinar');
  });

  test('renders validation errors in campaign modal', () => {
    const modal = renderCampaignFormModal(null, { name: 'Campaign name is required', budget: 'Budget must be >= 0' });
    expect(modal).toContain('Campaign name is required');
    expect(modal).toContain('Budget must be &gt;= 0');
  });
});
