/** NovaCRM Contacts Domain Module */
export const moduleKey = 'contacts';
export const moduleTitle = 'Contacts';

export function filterByStatus(list, status) {
  if (!status || status === 'All') return list;
  return (Array.isArray(list) ? list : []).filter(c => (c.status || '') === status);
}

export function searchContacts(list, q) {
  const s = String(q || '').trim().toLowerCase();
  if (!s) return list;
  return (Array.isArray(list) ? list : []).filter(c =>
    [c.name, c.company, c.email, c.phone, c.owner, c.status, c.source, ...(Array.isArray(c.tags) ? c.tags : [])]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(s))
  );
}

export function filterContacts(list, { search = '', status = '', owner = '', tag = '' } = {}) {
  let out = Array.isArray(list) ? list : [];
  if (status && status !== 'All') out = out.filter(c => c.status === status);
  if (owner && owner !== 'All') out = out.filter(c => c.owner === owner);
  if (tag && tag !== 'All') {
    const t = tag.toLowerCase();
    out = out.filter(c => Array.isArray(c.tags) && c.tags.some(x => String(x).toLowerCase() === t));
  }
  if (search) out = searchContacts(out, search);
  return out;
}

export function computeLeadScore(contact = {}) {
  let score = 10;
  if (contact.email) score += 20;
  if (contact.phone) score += 15;
  if (contact.company) score += 15;
  if (contact.status === 'Active') score += 20;
  else if (contact.status === 'Lead') score += 10;
  if (contact.source === 'Referral' || contact.source === 'LinkedIn') score += 10;
  if (Array.isArray(contact.tags)) {
    score += Math.min(10, contact.tags.length * 5);
  }
  return Math.min(100, score);
}

export function findDuplicateContacts(list, email, excludeId = null) {
  const target = String(email || '').trim().toLowerCase();
  if (!target) return [];
  return (Array.isArray(list) ? list : []).filter(
    c => c.id !== excludeId && String(c.email || '').trim().toLowerCase() === target
  );
}

export function bulkUpdateStatus(list, ids, nextStatus) {
  const idSet = new Set(ids || []);
  return (Array.isArray(list) ? list : []).map(c => (idSet.has(c.id) ? { ...c, status: nextStatus } : c));
}

export function collectAllTags(list) {
  const set = new Set();
  for (const c of Array.isArray(list) ? list : []) {
    if (Array.isArray(c.tags)) {
      c.tags.forEach(t => { if (t) set.add(String(t)); });
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}
