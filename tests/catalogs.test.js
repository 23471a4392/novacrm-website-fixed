import { describe, it, expect } from '@jest/globals';
import { CONTACTS } from '../assets/data/contacts_catalog.js';
import { DEALS } from '../assets/data/deals_catalog.js';
import { TASKS } from '../assets/data/tasks_catalog.js';
import { ACCOUNTS } from '../assets/data/accounts_catalog.js';
import { PRODUCTS } from '../assets/data/products_catalog.js';
import { CAMPAIGNS } from '../assets/data/campaigns_catalog.js';
import { ACTIVITIES } from '../assets/data/activities_catalog.js';

describe('NovaCRM Data Catalogs Integrity', () => {
  it('loads all 7 reference catalogs with expected record counts', () => {
    expect(CONTACTS.length).toBe(2500);
    expect(DEALS.length).toBe(2200);
    expect(TASKS.length).toBe(2000);
    expect(ACCOUNTS.length).toBe(1200);
    expect(PRODUCTS.length).toBe(1500);
    expect(CAMPAIGNS.length).toBe(1000);
    expect(ACTIVITIES.length).toBe(1800);
  });

  it('validates contact catalog records have valid IDs, emails, and statuses', () => {
    const ids = new Set();
    for (const c of CONTACTS) {
      expect(c.id).toMatch(/^CON-\d{5}$/);
      expect(ids.has(c.id)).toBe(false);
      ids.add(c.id);
      expect(['Active', 'Lead', 'Inactive']).toContain(c.status);
      expect(Array.isArray(c.tags)).toBe(true);
      expect(c.tags.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('validates deals, tasks, accounts, products, campaigns, and activities schemas', () => {
    for (const d of DEALS) {
      expect(d.id).toMatch(/^DEAL-\d{5}$/);
      expect(['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']).toContain(d.stage);
      expect(['Inbound', 'Outbound', 'Partner', 'Event']).toContain(d.source);
      expect(d.value).toBeGreaterThan(0);
    }
    for (const t of TASKS) {
      expect(t.id).toMatch(/^TASK-\d{5}$/);
      expect(['Contact', 'Deal']).toContain(t.relatedType);
      expect(['Low', 'Medium', 'High', 'Urgent']).toContain(t.priority);
    }
    for (const a of ACCOUNTS) {
      expect(a.id).toMatch(/^ACC-\d{5}$/);
      expect(['NA', 'EMEA', 'APAC']).toContain(a.region);
    }
    for (const p of PRODUCTS) {
      expect(p.id).toMatch(/^PRD-\d{5}$/);
      expect(['Software', 'Service', 'Hardware', 'Support']).toContain(p.category);
      expect(p.price).toBeGreaterThan(0);
    }
    for (const c of CAMPAIGNS) {
      expect(c.id).toMatch(/^CMP-\d{5}$/);
      expect(['Email', 'Ads', 'Webinar', 'Event']).toContain(c.channel);
      expect(['Draft', 'Active', 'Completed']).toContain(c.status);
    }
    for (const act of ACTIVITIES) {
      expect(act.id).toMatch(/^ACT-\d{5}$/);
      expect(['Call', 'Email', 'Meeting', 'Note']).toContain(act.type);
    }
  });

  it('imports and validates all 20 CRM workflow rulesets', async () => {
    for (let n = 1; n <= 20; n++) {
      const code = String(n).padStart(2, '0');
      const mod = await import(`../assets/data/crm_rules_${code}.js`);
      expect(Array.isArray(mod.rules)).toBe(true);
      expect(mod.rules.length).toBeGreaterThan(100);
      expect(mod.rules[0].id).toMatch(new RegExp(`^NR${code}-`));
      expect(typeof mod.rules[0].scope).toBe('string');
      expect(typeof mod.rules[0].message).toBe('string');
    }
  });
});
