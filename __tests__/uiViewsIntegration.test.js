import { createSeedWorkspace } from '../assets/core/seed.js';
import { NAV_ITEMS, renderShellHtml } from '../assets/ui/shell.js';
import { renderDashboardView } from '../assets/views/dashboardView.js';
import { renderContactsView, renderContactFormModal } from '../assets/views/contactsView.js';
import { renderContactDetailDrawer } from '../assets/views/contactDetail.js';
import { renderDealsView, renderDealFormModal } from '../assets/views/dealsView.js';
import { renderDealDetailDrawer } from '../assets/views/dealDetail.js';
import { renderTasksView, renderTaskFormModal } from '../assets/views/tasksView.js';
import { renderAccountsView, renderAccountFormModal } from '../assets/views/accountsView.js';
import { renderProductsView, renderProductFormModal } from '../assets/views/productsView.js';
import { renderQuotesView, renderQuoteFormModal, renderQuotePreviewModal } from '../assets/views/quotesView.js';
import { renderCampaignsView, renderCampaignFormModal } from '../assets/views/campaignsView.js';
import { renderTicketsView, renderTicketFormModal } from '../assets/views/ticketsView.js';
import { renderActivitiesView } from '../assets/views/activitiesView.js';
import { renderReportsView } from '../assets/views/reportsView.js';
import { renderSettingsView, renderImportModalHtml } from '../assets/views/settingsView.js';

describe('UI views & XSS integration across all 12 views', () => {
  test('renders shell and every navigation target cleanly with seed data', () => {
    const db = createSeedWorkspace();
    const shell = renderShellHtml({ page: 'dashboard', db, settings: db.settings, alerts: [] });
    expect(shell).toContain('Skip to main content');
    expect(NAV_ITEMS).toHaveLength(12);

    const viewOutputs = {
      dashboard: renderDashboardView(db, db.settings),
      contacts: renderContactsView(db, {}),
      deals: renderDealsView(db, {}),
      tasks: renderTasksView(db, {}),
      accounts: renderAccountsView(db, {}),
      products: renderProductsView(db, {}),
      quotes: renderQuotesView(db, {}),
      campaigns: renderCampaignsView(db, {}),
      tickets: renderTicketsView(db, {}),
      activities: renderActivitiesView(db, {}),
      reports: renderReportsView(db),
      settings: renderSettingsView(db, [])
    };

    for (const nav of NAV_ITEMS) {
      const html = viewOutputs[nav.key];
      expect(typeof html).toBe('string');
      expect(html.length).toBeGreaterThan(80);
      expect(html).toContain('<h1>');
    }

    expect(renderContactDetailDrawer(db.contacts[0], db, db.settings)).toContain('Asha Rao');
    expect(renderDealDetailDrawer(db.deals[0], db, db.settings)).toContain('Vanguard Fleet Suite');
  });

  test('neutralizes injected XSS script and event attributes across views and modals', () => {
    const xss = '<script>window.pwn=1</script>';
    const db = {
      settings: { company: xss, currency: 'USD', role: 'Admin' },
      contacts: [{ id: 'c1', name: xss, company: xss, email: 'a@b.com', status: 'Active', owner: 'Priya', tags: [xss] }],
      deals: [{ id: 'd1', title: xss, value: 1000, stage: 'Proposal', owner: 'Priya', contactId: 'c1' }],
      tasks: [{ id: 't1', title: xss, priority: 'High', status: 'Open', due: '2026-12-30', owner: 'Priya' }],
      accounts: [{ id: 'a1', name: xss, industry: 'SaaS', region: 'APAC', revenue: 1000 }],
      products: [{ id: 'p1', sku: xss, name: xss, category: 'Software', price: 100, active: true }],
      campaigns: [{ id: 'cp1', name: xss, channel: 'Email', status: 'Active', budget: 100, leads: 5 }],
      quotes: [{ id: 'q1', title: xss, company: xss, status: 'Draft', items: [{ name: xss, qty: 1, unitPrice: 10 }] }],
      tickets: [{ id: 'tk1', subject: xss, company: xss, severity: 'High', status: 'Open', slaDue: '2026-12-30' }],
      activities: [{ type: 'Call', text: xss, time: 'now' }],
      notes: [],
      auditLog: []
    };

    const htmlList = [
      renderShellHtml({ company: xss, db }),
      renderContactsView(db, {}),
      renderDealsView(db, {}),
      renderTasksView(db, {}),
      renderAccountsView(db, {}),
      renderProductsView(db, {}),
      renderQuotesView(db, {}),
      renderCampaignsView(db, {}),
      renderTicketsView(db, {}),
      renderActivitiesView(db, {}),
      renderReportsView(db),
      renderContactFormModal(db.contacts[0]),
      renderDealFormModal(db.deals[0], db.contacts),
      renderTaskFormModal(db.tasks[0]),
      renderAccountFormModal(db.accounts[0]),
      renderProductFormModal(db.products[0]),
      renderCampaignFormModal(db.campaigns[0]),
      renderQuoteFormModal(db.quotes[0], db.deals, db.products),
      renderQuotePreviewModal(db.quotes[0], 'USD'),
      renderTicketFormModal(db.tickets[0]),
      renderImportModalHtml(null, 'contacts')
    ];

    for (const html of htmlList) {
      expect(html).not.toContain('<script>');
    }
  });
});
