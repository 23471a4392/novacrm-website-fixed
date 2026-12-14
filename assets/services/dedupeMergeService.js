/** NovaCRM Contact & Account Duplicate Detection and Safe Record Merge Service */
import { computeLeadScore } from '../modules/contacts.js';

export function normalizeDomain(website = '') {
  const raw = String(website || '').trim().toLowerCase();
  if (!raw) return '';
  try {
    const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return raw.replace(/^www\./, '');
  }
}

/** Cluster records sharing identical non-empty match keys returned by keyFn(record). */
export function findDuplicateClusters(records = [], keyFn) {
  const buckets = new Map();
  for (const row of Array.isArray(records) ? records : []) {
    const key = String(keyFn(row) || '').trim().toLowerCase();
    if (!key) continue;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(row);
  }
  return [...buckets.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([key, items]) => ({ key, count: items.length, items }));
}

export function findContactDuplicateGroups(contacts = []) {
  return findDuplicateClusters(contacts, c => c.email || String(c.phone || '').replace(/\D/g, ''));
}

export function findAccountDuplicateGroups(accounts = []) {
  return findDuplicateClusters(accounts, a => normalizeDomain(a.website) || String(a.name || '').trim().toLowerCase());
}

/** Merge two contact records keeping primary identity while enriching missing attributes and unioning tags. */
export function mergeContactRecords(primary = {}, secondary = {}) {
  const mergedTags = [...new Set([...(Array.isArray(primary.tags) ? primary.tags : []), ...(Array.isArray(secondary.tags) ? secondary.tags : [])])];
  const merged = {
    ...secondary,
    ...primary,
    name: primary.name || secondary.name || '',
    company: primary.company || secondary.company || '',
    email: primary.email || secondary.email || '',
    phone: primary.phone || secondary.phone || '',
    owner: primary.owner || secondary.owner || 'Priya',
    source: primary.source || secondary.source || '',
    tags: mergedTags
  };
  merged.score = computeLeadScore(merged);
  return merged;
}

/** Merge two account records keeping highest numeric metrics and non-empty firmographics. */
export function mergeAccountRecords(primary = {}, secondary = {}) {
  const noteParts = [primary.notes, secondary.notes].map(v => String(v || '').trim()).filter(Boolean);
  return {
    ...secondary,
    ...primary,
    name: primary.name || secondary.name || '',
    industry: primary.industry || secondary.industry || '',
    region: primary.region || secondary.region || 'APAC',
    website: primary.website || secondary.website || '',
    revenue: Math.max(Number(primary.revenue || 0), Number(secondary.revenue || 0)),
    employees: Math.max(Number(primary.employees || 0), Number(secondary.employees || 0)),
    notes: [...new Set(noteParts)].join(' | ')
  };
}

/** Merge duplicateId into primaryId across contacts, deals, and notes safely. */
export function mergeContactsInWorkspace(db = {}, primaryId, duplicateId) {
  const contacts = Array.isArray(db.contacts) ? db.contacts : [];
  const primary = contacts.find(c => String(c.id) === String(primaryId));
  const duplicate = contacts.find(c => String(c.id) === String(duplicateId));
  if (!primary || !duplicate || String(primary.id) === String(duplicate.id)) {
    return db;
  }

  const mergedContact = mergeContactRecords(primary, duplicate);
  return {
    ...db,
    contacts: contacts.filter(c => String(c.id) !== String(duplicate.id)).map(c => (String(c.id) === String(primary.id) ? mergedContact : c)),
    deals: (db.deals || []).map(d => (String(d.contactId) === String(duplicate.id) ? { ...d, contactId: primary.id } : d)),
    notes: (db.notes || []).map(n => (n.entityType === 'contact' && String(n.entityId) === String(duplicate.id) ? { ...n, entityId: primary.id } : n))
  };
}
