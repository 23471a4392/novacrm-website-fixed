/** NovaCRM Accounts Domain Module */

export const moduleKey = 'accounts';
export const moduleTitle = 'Accounts';

export function filterAccounts(list, { industry = '', region = '', search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return (Array.isArray(list) ? list : []).filter(acc => {
    if (industry && industry !== 'All' && acc.industry !== industry) return false;
    if (region && region !== 'All' && acc.region !== region) return false;
    if (q) {
      const hay = `${acc.name || ''} ${acc.industry || ''} ${acc.region || ''} ${acc.owner || ''} ${acc.website || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function classifyAccountTier(account = {}) {
  const rev = Number(account.revenue) || 0;
  const emp = Number(account.employees) || 0;
  if (rev >= 1000000 || emp >= 500) return 'Enterprise';
  if (rev >= 250000 || emp >= 100) return 'Mid-Market';
  return 'SMB';
}

export function computeAccountHealth(account = {}, { deals = [], contacts = [] } = {}) {
  let score = 40;
  const name = String(account.name || '').toLowerCase();
  const linkedContacts = contacts.filter(c => String(c.company || '').toLowerCase() === name);
  const linkedDeals = deals.filter(d => String(d.company || '').toLowerCase() === name);
  const wonDeals = linkedDeals.filter(d => d.stage === 'Won');
  if (linkedContacts.length > 0) score += 20;
  if (linkedDeals.length > 0) score += 20;
  if (wonDeals.length > 0) score += 20;
  return Math.min(100, score);
}

export function summarizeAccounts(list) {
  const accounts = Array.isArray(list) ? list : [];
  const byRegion = {};
  let totalRevenue = 0;
  let totalEmployees = 0;
  for (const a of accounts) {
    totalRevenue += Number(a.revenue) || 0;
    totalEmployees += Number(a.employees) || 0;
    const reg = a.region || 'Other';
    byRegion[reg] = (byRegion[reg] || 0) + 1;
  }
  return { count: accounts.length, totalRevenue, totalEmployees, byRegion };
}
