/** NovaCRM Default Demo Seed Dataset (Schema v2) */
import { migrateWorkspace } from '../utils/storage.js';
import { getDefaultSettings } from './config.js';
import { computeSlaDueDate } from '../modules/tickets.js';

/** Build a clean starter CRM workspace for first-time boot or demo reset. */
export function createSeedWorkspace() {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10);

  return migrateWorkspace({
    settings: getDefaultSettings(),
    contacts: [
      { id: 'c1', name: 'Asha Rao', company: 'Vanguard Logistics', email: 'asha.rao@vanguard.example', phone: '+91-9876543210', status: 'Active', owner: 'Priya', source: 'Referral', tags: ['Enterprise', 'VIP'], score: 88 },
      { id: 'c2', name: 'Kabir Mehta', company: 'Northstar FinTech', email: 'kabir.m@northstar.example', phone: '+91-9811122233', status: 'Lead', owner: 'Rahul', source: 'Website', tags: ['Inbound', 'Fintech'], score: 74 },
      { id: 'c3', name: 'Elena Rostova', company: 'Beacon Health', email: 'elena@beaconhealth.example', phone: '+1-415-555-0192', status: 'Active', owner: 'Ananya', source: 'Webinar', tags: ['Healthcare', 'DecisionMaker'], score: 91 },
      { id: 'c4', name: 'Devika Nair', company: 'Orchid Retail', email: 'devika@orchidretail.example', phone: '+91-9900088776', status: 'Inactive', owner: 'Arjun', source: 'Event', tags: ['Retail'], score: 45 }
    ],
    accounts: [
      { id: 'a1', name: 'Vanguard Logistics', industry: 'Logistics', region: 'APAC', revenue: 2400000, employees: 850, website: 'https://vanguard.example', owner: 'Priya', notes: 'Multi-region rollout' },
      { id: 'a2', name: 'Northstar FinTech', industry: 'FinTech', region: 'APAC', revenue: 650000, employees: 180, website: 'https://northstar.example', owner: 'Rahul', notes: 'Series B growth' },
      { id: 'a3', name: 'Beacon Health', industry: 'Healthcare', region: 'NA', revenue: 4100000, employees: 1200, website: 'https://beaconhealth.example', owner: 'Ananya', notes: 'HIPAA compliant deployment' }
    ],
    deals: [
      { id: 'd1', title: 'Vanguard Fleet Suite', contactId: 'c1', company: 'Vanguard Logistics', value: 480000, stage: 'Proposal', probability: 50, owner: 'Priya', closeDate: nextWeek, notes: 'Security review completed' },
      { id: 'd2', title: 'Northstar Revenue Ops', contactId: 'c2', company: 'Northstar FinTech', value: 210000, stage: 'Qualified', probability: 25, owner: 'Rahul', closeDate: nextMonth, notes: 'Discovery call scheduled' },
      { id: 'd3', title: 'Beacon Clinical CRM', contactId: 'c3', company: 'Beacon Health', value: 920000, stage: 'Won', probability: 100, owner: 'Ananya', closeDate: today, notes: 'Signed annual agreement' },
      { id: 'd4', title: 'Orchid POS Sync', contactId: 'c4', company: 'Orchid Retail', value: 95000, stage: 'Negotiation', probability: 75, owner: 'Vikram', closeDate: nextWeek, notes: 'Procurement redlines in review' }
    ],
    tasks: [
      { id: 't1', title: 'Send revised MSA redlines to Vanguard', priority: 'Urgent', status: 'Open', due: nextWeek, owner: 'Priya', relatedTo: 'Vanguard Fleet Suite' },
      { id: 't2', title: 'Prepare technical sandbox for Northstar', priority: 'High', status: 'In Progress', due: nextMonth, owner: 'Rahul', relatedTo: 'Northstar Revenue Ops' },
      { id: 't3', title: 'Complete Beacon onboarding handoff', priority: 'Medium', status: 'Done', due: today, owner: 'Ananya', relatedTo: 'Beacon Clinical CRM' }
    ],
    products: [
      { id: 'p1', sku: 'NOVA-ENT', name: 'NovaCRM Enterprise Seat', category: 'Software', price: 4500, active: true, description: 'Full CRM, CPQ, RBAC & Audit Logs' },
      { id: 'p2', sku: 'NOVA-API', name: 'Realtime Sync Connector', category: 'Add-On', price: 18000, active: true, description: 'Bi-directional REST & Webhook connector' },
      { id: 'p3', sku: 'NOVA-ONB', name: 'Guided Deployment Package', category: 'Services', price: 35000, active: true, description: 'Migration, training & SLA setup' }
    ],
    campaigns: [
      { id: 'cp1', name: 'APAC RevOps Summit', channel: 'Event', status: 'Active', budget: 120000, leads: 64, startDate: today, goal: 'Enterprise SQL generation' },
      { id: 'cp2', name: 'Q4 Search Capture', channel: 'Search', status: 'Active', budget: 55000, leads: 48, startDate: today, goal: 'High-intent CRM switchers' }
    ],
    quotes: [
      {
        id: 'q1',
        quoteNumber: 'QT-2026-01',
        title: 'Vanguard Enterprise Rollout Quote',
        dealId: 'd1',
        company: 'Vanguard Logistics',
        owner: 'Priya',
        status: 'Sent',
        discountPercent: 10,
        taxPercent: 18,
        validUntil: nextMonth,
        items: [{ name: 'NovaCRM Enterprise Seat', qty: 80, unitPrice: 4500 }, { name: 'Guided Deployment Package', qty: 1, unitPrice: 35000 }],
        subtotal: 395000,
        discountAmount: 39500,
        taxAmount: 63990,
        total: 419490
      }
    ],
    tickets: [
      { id: 'tk1', subject: 'SSO metadata certificate rotation guidance', company: 'Vanguard Logistics', severity: 'High', status: 'Open', assignee: 'Priya', slaDue: computeSlaDueDate('High', today) },
      { id: 'tk2', subject: 'CSV bulk export formula check', company: 'Beacon Health', severity: 'Low', status: 'Resolved', assignee: 'Ananya', slaDue: computeSlaDueDate('Low', today), resolutionNote: 'Verified formula escaping active' }
    ],
    notes: [
      { id: 'n1', entityType: 'contact', entityId: 'c1', author: 'Priya', body: 'Requested 80-seat volume tier breakdown before Friday board call.', pinned: true, createdAt: new Date().toISOString() },
      { id: 'n2', entityType: 'deal', entityId: 'd1', author: 'Priya', body: 'Legal approved indemnification clause; awaiting VP signoff.', pinned: false, createdAt: new Date().toISOString() }
    ],
    activities: [
      { type: 'Deal', text: 'Beacon Clinical CRM marked Won ($920K equivalent)', time: 'Today' },
      { type: 'Quote', text: 'Sent QT-2026-01 to Vanguard Logistics', time: 'Today' },
      { type: 'Call', text: 'Discovery debrief completed with Kabir Mehta', time: 'Yesterday' }
    ],
    auditLog: []
  });
}
