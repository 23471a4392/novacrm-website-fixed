/** NovaCRM Lazy Reference Catalog Bridge */

const CATALOG_LOADERS = {
  contacts: async () => (await import('../data/contacts_catalog.js')).CONTACTS,
  deals: async () => (await import('../data/deals_catalog.js')).DEALS,
  tasks: async () => (await import('../data/tasks_catalog.js')).TASKS,
  accounts: async () => (await import('../data/accounts_catalog.js')).ACCOUNTS,
  products: async () => (await import('../data/products_catalog.js')).PRODUCTS,
  campaigns: async () => (await import('../data/campaigns_catalog.js')).CAMPAIGNS,
  activities: async () => (await import('../data/activities_catalog.js')).ACTIVITIES
};

export function normalizeCatalogRecord(type, row) {
  if (!row || typeof row !== 'object') return row;
  if (type === 'deals') {
    return { ...row, name: row.name || row.title, close: row.close || row.closeDate || '' };
  }
  if (type === 'tasks') {
    return { ...row, due: row.due || row.dueDate || '' };
  }
  if (type === 'activities') {
    return { ...row, text: row.text || `${row.type}: ${row.subject}`, time: row.time || row.at };
  }
  return { ...row };
}

export async function loadCatalogSlice(type, limit = 50, offset = 0) {
  const loader = CATALOG_LOADERS[type];
  if (!loader) throw new Error(`Unknown catalog type: ${type}`);
  const rows = await loader();
  const safeOffset = Math.max(0, Number(offset) || 0);
  const safeLimit = Math.max(1, Number(limit) || 50);
  return {
    type,
    totalAvailable: rows.length,
    items: rows.slice(safeOffset, safeOffset + safeLimit).map(r => normalizeCatalogRecord(type, r))
  };
}

export async function loadStarterPack(sampleSize = 25) {
  const [contacts, deals, tasks, accounts, products, campaigns] = await Promise.all([
    loadCatalogSlice('contacts', sampleSize),
    loadCatalogSlice('deals', sampleSize),
    loadCatalogSlice('tasks', sampleSize),
    loadCatalogSlice('accounts', sampleSize),
    loadCatalogSlice('products', sampleSize),
    loadCatalogSlice('campaigns', sampleSize)
  ]);
  return {
    contacts: contacts.items,
    deals: deals.items,
    tasks: tasks.items,
    accounts: accounts.items,
    products: products.items,
    campaigns: campaigns.items
  };
}
