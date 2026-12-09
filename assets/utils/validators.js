/** NovaCRM form and entity validators. */

export const VALID_CONTACT_STATUSES = ['Active', 'Lead', 'Inactive'];
export const VALID_DEAL_STAGES = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
export const VALID_TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
export const VALID_TASK_STATUSES = ['Open', 'In Progress', 'Done', 'Cancelled'];
export const VALID_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', '₹', '$', '€', '£'];

export function required(v) {
  return v != null && String(v).trim().length > 0;
}

export function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
}

export function isPhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  return d.length >= 7 && d.length <= 15;
}

export function isUrl(v) {
  try {
    const parsed = new URL(String(v || '').trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isIsoDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim())) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
}

export function hasErrors(errors) {
  return Boolean(errors && Object.keys(errors).length > 0);
}

export function validateContact(p = {}) {
  const e = {};
  if (!required(p.name)) e.name = 'Name is required';
  if (p.email && !isEmail(p.email)) e.email = 'Invalid email';
  if (p.phone && !isPhone(p.phone)) e.phone = 'Invalid phone';
  if (p.status && !VALID_CONTACT_STATUSES.includes(p.status)) e.status = 'Invalid status';
  return e;
}

export function validateDeal(p = {}) {
  const e = {};
  const label = p.title ?? p.name;
  if (!required(label)) e.title = 'Title is required';
  if (p.value != null && (Number.isNaN(Number(p.value)) || Number(p.value) < 0)) {
    e.value = 'Value must be >= 0';
  }
  if (p.stage && !VALID_DEAL_STAGES.includes(p.stage)) e.stage = 'Invalid stage';
  if (p.probability != null && (Number(p.probability) < 0 || Number(p.probability) > 100)) {
    e.probability = 'Probability must be 0-100';
  }
  const closeDate = p.closeDate ?? p.close;
  if (closeDate && !isIsoDate(closeDate)) e.closeDate = 'Invalid close date';
  return e;
}

export function validateTask(p = {}) {
  const e = {};
  if (!required(p.title)) e.title = 'Title is required';
  if (p.priority && !VALID_TASK_PRIORITIES.includes(p.priority)) e.priority = 'Invalid priority';
  if (p.status && !VALID_TASK_STATUSES.includes(p.status)) e.status = 'Invalid status';
  const due = p.dueDate ?? p.due;
  if (due && !isIsoDate(due)) e.dueDate = 'Invalid due date';
  return e;
}

export function validateAccount(p = {}) {
  const e = {};
  if (!required(p.name)) e.name = 'Account name is required';
  if (p.website && !isUrl(p.website)) e.website = 'Invalid website URL';
  if (p.employees != null && Number(p.employees) < 0) e.employees = 'Employees must be >= 0';
  if (p.revenue != null && Number(p.revenue) < 0) e.revenue = 'Revenue must be >= 0';
  return e;
}

export function validateProduct(p = {}) {
  const e = {};
  if (!required(p.name)) e.name = 'Product name is required';
  if (!required(p.sku)) e.sku = 'SKU is required';
  if (p.price == null || Number.isNaN(Number(p.price)) || Number(p.price) < 0) {
    e.price = 'Price must be >= 0';
  }
  return e;
}

export function validateCampaign(p = {}) {
  const e = {};
  if (!required(p.name)) e.name = 'Campaign name is required';
  if (p.budget != null && Number(p.budget) < 0) e.budget = 'Budget must be >= 0';
  if (p.leads != null && Number(p.leads) < 0) e.leads = 'Leads must be >= 0';
  return e;
}

export function validateQuote(p = {}) {
  const e = {};
  if (!required(p.title)) e.title = 'Quote title is required';
  if (!Array.isArray(p.items) || p.items.length === 0) e.items = 'At least one line item is required';
  if (p.discountPercent != null && (Number(p.discountPercent) < 0 || Number(p.discountPercent) > 100)) {
    e.discountPercent = 'Discount must be 0-100%';
  }
  return e;
}

export function validateTicket(p = {}) {
  const e = {};
  if (!required(p.subject)) e.subject = 'Subject is required';
  if (p.severity && !['Low', 'Medium', 'High', 'Critical'].includes(p.severity)) {
    e.severity = 'Invalid severity';
  }
  return e;
}

export function validateSettings(p = {}) {
  const e = {};
  if (!required(p.company)) e.company = 'Company name is required';
  if (p.currency && !VALID_CURRENCIES.includes(p.currency)) e.currency = 'Unsupported currency';
  if (p.theme && !['light', 'dark'].includes(p.theme)) e.theme = 'Theme must be light or dark';
  return e;
}
