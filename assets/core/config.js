/**
 * NovaCRM Workspace Configuration, Currency & Stage Registry
 */

export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'British Pound (£)' }
};

export const DEAL_STAGE_CONFIG = [
  { key: 'Lead', label: 'Lead', defaultProbability: 10, color: 'blue' },
  { key: 'Qualified', label: 'Qualified', defaultProbability: 25, color: 'blue' },
  { key: 'Proposal', label: 'Proposal', defaultProbability: 50, color: 'yellow' },
  { key: 'Negotiation', label: 'Negotiation', defaultProbability: 75, color: 'yellow' },
  { key: 'Won', label: 'Won', defaultProbability: 100, color: 'green' },
  { key: 'Lost', label: 'Lost', defaultProbability: 0, color: 'red' }
];

export const TASK_PRIORITY_WEIGHTS = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1
};

export const TEAM_OWNERS = ['Priya', 'Rahul', 'Arjun', 'Ananya', 'Vikram'];

export function getCurrencyMeta(codeOrSymbol = 'INR') {
  const raw = String(codeOrSymbol || 'INR').trim();
  const byCode = CURRENCIES[raw.toUpperCase()];
  if (byCode) return byCode;
  const bySymbol = Object.values(CURRENCIES).find(c => c.symbol === raw);
  return bySymbol || CURRENCIES.INR;
}

export function getStageProbability(stage) {
  const found = DEAL_STAGE_CONFIG.find(s => s.key === stage);
  return found ? found.defaultProbability : 0;
}

export function getDefaultSettings() {
  return {
    company: 'NovaCRM',
    currency: 'INR',
    theme: 'light',
    role: 'Admin',
    locale: 'en-IN',
    pageSize: 15
  };
}
