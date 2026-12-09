import { describe, it, expect } from '@jest/globals';
import {
  required,
  isEmail,
  isPhone,
  isUrl,
  isIsoDate,
  hasErrors,
  validateContact,
  validateDeal,
  validateTask,
  validateAccount,
  validateProduct,
  validateCampaign,
  validateQuote,
  validateTicket,
  validateSettings
} from '../assets/utils/validators.js';

describe('NovaCRM validators', () => {
  it('required works', () => {
    expect(required('')).toBe(false);
    expect(required('ok')).toBe(true);
  });

  it('email, phone, url, and ISO date validation', () => {
    expect(isEmail('a@b.com')).toBe(true);
    expect(isEmail('x')).toBe(false);
    expect(isPhone('+91 98765 10001')).toBe(true);
    expect(isPhone('123')).toBe(false);
    expect(isUrl('https://acme.example')).toBe(true);
    expect(isUrl('javascript:alert(1)')).toBe(false);
    expect(isIsoDate('2026-09-20')).toBe(true);
    expect(isIsoDate('2026-02-31')).toBe(false);
  });

  it('validateContact checks name, email, phone, and status', () => {
    const e = validateContact({ name: '', email: 'bad', phone: '12', status: 'Bogus' });
    expect(e.name).toBeTruthy();
    expect(e.email).toBeTruthy();
    expect(e.phone).toBeTruthy();
    expect(e.status).toBeTruthy();
    expect(hasErrors(e)).toBe(true);
    expect(hasErrors(validateContact({ name: 'Aarav', email: 'a@b.com', status: 'Active' }))).toBe(false);
  });

  it('validateDeal supports title or name, value, stage, probability, and closeDate', () => {
    expect(validateDeal({ title: 'Deal', value: 100 })).toEqual({});
    expect(validateDeal({ name: 'Acme', value: 5000, stage: 'Proposal', close: '2026-09-20' })).toEqual({});
    const e = validateDeal({ title: '', value: -1, stage: 'Unknown', probability: 150, closeDate: 'bad' });
    expect(e.title).toBeTruthy();
    expect(e.value).toBeTruthy();
    expect(e.stage).toBeTruthy();
    expect(e.probability).toBeTruthy();
    expect(e.closeDate).toBeTruthy();
  });

  it('validateTask checks title, priority, status, and dueDate', () => {
    expect(validateTask({ title: '' }).title).toBeTruthy();
    const e = validateTask({ title: 'Call', priority: 'Extreme', status: 'Nope', dueDate: '2026-13-01' });
    expect(e.priority).toBeTruthy();
    expect(e.status).toBeTruthy();
    expect(e.dueDate).toBeTruthy();
  });

  it('validates accounts, products, campaigns, quotes, tickets, and settings', () => {
    expect(validateAccount({ name: 'Acme', website: 'https://acme.com', employees: 50, revenue: 1000 })).toEqual({});
    expect(validateAccount({ name: '', website: 'ftp://bad', employees: -1 }).website).toBeTruthy();

    expect(validateProduct({ name: 'Pro', sku: 'SKU-1', price: 99 })).toEqual({});
    expect(validateProduct({ name: '', sku: '', price: -5 }).price).toBeTruthy();

    expect(validateCampaign({ name: 'Q4', budget: 1000, leads: 10 })).toEqual({});
    expect(validateCampaign({ name: '', budget: -1 }).budget).toBeTruthy();

    expect(validateQuote({ title: 'Q-1', items: [{ sku: 'A', qty: 1 }], discountPercent: 10 })).toEqual({});
    expect(validateQuote({ title: '', items: [], discountPercent: 120 }).items).toBeTruthy();

    expect(validateTicket({ subject: 'Login issue', severity: 'High' })).toEqual({});
    expect(validateTicket({ subject: '', severity: 'Invalid' }).severity).toBeTruthy();

    expect(validateSettings({ company: 'NovaCRM', currency: 'USD', theme: 'dark' })).toEqual({});
    expect(validateSettings({ company: '', currency: 'BTC', theme: 'neon' }).theme).toBeTruthy();
  });
});
