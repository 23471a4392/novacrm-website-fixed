/** NovaCRM File-Backed Atomic JSON Database Adapter */
import fs from 'node:fs';
import path from 'node:path';
import { migrateWorkspace } from '../assets/utils/storage.js';

export function createSeedData() {
  return migrateWorkspace({
    contacts: [
      { id: 1, name: 'Aarav Sharma', company: 'Acme Technologies', email: 'aarav@acme.example', phone: '+91 98765 10001', status: 'Active', owner: 'Priya', source: 'Website', tags: ['Enterprise', 'Hot'] },
      { id: 2, name: 'Diya Reddy', company: 'BlueSky Retail', email: 'diya@bluesky.example', phone: '+91 98765 10002', status: 'Active', owner: 'Rahul', source: 'Referral', tags: ['Retail'] },
      { id: 3, name: 'Kabir Khan', company: 'Vertex Labs', email: 'kabir@vertex.example', phone: '+91 98765 10003', status: 'Lead', owner: 'Priya', source: 'LinkedIn', tags: ['SaaS'] },
      { id: 4, name: 'Meera Nair', company: 'GreenLeaf Foods', email: 'meera@greenleaf.example', phone: '+91 98765 10004', status: 'Inactive', owner: 'Arjun', source: 'Campaign', tags: ['SMB'] }
    ],
    deals: [
      { id: 11, name: 'Acme Expansion', company: 'Acme Technologies', value: 125000, stage: 'Proposal', owner: 'Priya', close: '2026-09-20', probability: 50 },
      { id: 12, name: 'BlueSky Renewal', company: 'BlueSky Retail', value: 82000, stage: 'Negotiation', owner: 'Rahul', close: '2026-09-12', probability: 75 },
      { id: 13, name: 'Vertex Starter', company: 'Vertex Labs', value: 45000, stage: 'Qualified', owner: 'Priya', close: '2026-10-05', probability: 25 },
      { id: 14, name: 'GreenLeaf CRM', company: 'GreenLeaf Foods', value: 60000, stage: 'Lead', owner: 'Arjun', close: '2026-10-20', probability: 10 }
    ],
    tasks: [
      { id: 21, title: 'Call Acme decision maker', owner: 'Priya', due: '2026-09-02', priority: 'High', status: 'Open' },
      { id: 22, title: 'Send renewal proposal', owner: 'Rahul', due: '2026-09-03', priority: 'Medium', status: 'Open' },
      { id: 23, title: 'Product demo', owner: 'Arjun', due: '2026-09-05', priority: 'High', status: 'In Progress' }
    ],
    accounts: [
      { id: 301, name: 'Acme Technologies', industry: 'Tech', employees: 420, revenue: 1200000, region: 'APAC', owner: 'Priya', website: 'https://acme.example' },
      { id: 302, name: 'BlueSky Retail', industry: 'Retail', employees: 180, revenue: 450000, region: 'EMEA', owner: 'Rahul', website: 'https://bluesky.example' }
    ],
    products: [
      { id: 401, name: 'NovaCRM Enterprise Seat', sku: 'SKU-ENT-01', price: 2400, category: 'Software', active: true, description: 'Annual enterprise seat license' },
      { id: 402, name: 'Dedicated Onboarding', sku: 'SKU-ONB-02', price: 15000, category: 'Service', active: true, description: 'White-glove migration & training' }
    ],
    campaigns: [
      { id: 501, name: 'Q3 Enterprise Webinar', channel: 'Webinar', status: 'Active', budget: 45000, leads: 38, goal: 'Enterprise pipeline growth' }
    ],
    quotes: [
      { id: 601, quoteNumber: 'QT-100001', title: 'Acme Q3 Expansion Quote', dealId: 11, company: 'Acme Technologies', owner: 'Priya', status: 'Sent', items: [{ sku: 'SKU-ENT-01', qty: 25, unitPrice: 2400 }], discountPercent: 10, taxPercent: 18, subtotal: 60000, discountAmount: 6000, taxAmount: 9720, total: 63720 }
    ],
    tickets: [
      { id: 701, subject: 'SSO metadata refresh', company: 'Acme Technologies', severity: 'High', status: 'Open', assignee: 'Priya', slaDue: '2026-09-04' }
    ],
    activities: [
      { id: 31, text: 'Priya updated Acme Expansion', time: '10 minutes ago', type: 'Update' },
      { id: 32, text: 'Rahul added a new task', time: '45 minutes ago', type: 'Task' },
      { id: 33, text: 'New lead: Kabir Khan', time: '2 hours ago', type: 'Lead' }
    ]
  });
}

export function createJsonDb(filePath) {
  const absPath = path.resolve(filePath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });

  function writeAtomic(data) {
    const migrated = migrateWorkspace(data);
    const tmpPath = `${absPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(migrated, null, 2), 'utf8');
    fs.renameSync(tmpPath, absPath);
    return migrated;
  }

  function readAll() {
    if (!fs.existsSync(absPath)) {
      return writeAtomic(createSeedData());
    }
    const raw = JSON.parse(fs.readFileSync(absPath, 'utf8'));
    return migrateWorkspace(raw);
  }

  function list(collection) {
    const db = readAll();
    return Array.isArray(db[collection]) ? db[collection] : [];
  }

  function getById(collection, id) {
    return list(collection).find(item => String(item.id) === String(id)) || null;
  }

  function insert(collection, record) {
    const db = readAll();
    const arr = Array.isArray(db[collection]) ? db[collection] : [];
    const created = { id: record.id ?? Date.now(), ...record };
    db[collection] = [created, ...arr];
    writeAtomic(db);
    return created;
  }

  function update(collection, id, patch) {
    const db = readAll();
    const arr = Array.isArray(db[collection]) ? db[collection] : [];
    let updated = null;
    db[collection] = arr.map(item => {
      if (String(item.id) !== String(id)) return item;
      updated = { ...item, ...patch, id: item.id };
      return updated;
    });
    if (!updated) return null;
    writeAtomic(db);
    return updated;
  }

  function remove(collection, id) {
    const db = readAll();
    const arr = Array.isArray(db[collection]) ? db[collection] : [];
    const next = arr.filter(item => String(item.id) !== String(id));
    if (next.length === arr.length) return false;
    db[collection] = next;
    writeAtomic(db);
    return true;
  }

  function reset() {
    return writeAtomic(createSeedData());
  }

  return { filePath: absPath, readAll, writeAll: writeAtomic, list, getById, insert, update, remove, reset };
}
