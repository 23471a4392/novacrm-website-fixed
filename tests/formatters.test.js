import { describe, it, expect } from '@jest/globals';
import {
  normalizeCurrency,
  formatCurrency,
  formatCompactCurrency,
  formatDate,
  formatRelativeTime,
  formatPercent,
  formatStage,
  getInitials,
  truncate
} from '../assets/utils/formatters.js';

describe('NovaCRM Formatters', () => {
  it('normalizes currency symbols and formats amounts', () => {
    expect(normalizeCurrency('₹')).toBe('INR');
    expect(normalizeCurrency('$')).toBe('USD');
    expect(normalizeCurrency('€')).toBe('EUR');
    expect(formatCurrency(125000, 'USD')).toBe('$125,000');
    expect(formatCurrency(125000, '₹')).toContain('1,25,000');
    expect(formatCurrency('bad')).toBe('bad');
  });

  it('formats compact numbers, percentages, stages, initials, and truncations', () => {
    expect(formatCompactCurrency(1500000, 'USD')).toBe('$1.5M');
    expect(formatCompactCurrency(150000, 'INR')).toBe('₹1.5L');
    expect(formatCompactCurrency(2500, 'USD')).toBe('$2.5K');
    expect(formatPercent(0.256)).toBe('25.6%');
    expect(formatStage('Won')).toBe('success');
    expect(formatStage('Unknown')).toBe('default');
    expect(getInitials('Aarav Sharma')).toBe('AS');
    expect(truncate('Short', 10)).toBe('Short');
    expect(truncate('Hello World Long', 6)).toBe('Hello…');
  });

  it('formats dates and relative times', () => {
    expect(formatDate('')).toBe('');
    expect(formatDate('2026-09-20')).toContain('2026');
    const now = new Date('2026-09-20T12:00:00Z');
    expect(formatRelativeTime('2026-09-20T11:59:45Z', now)).toBe('Just now');
    expect(formatRelativeTime('2026-09-20T11:45:00Z', now)).toBe('15 minutes ago');
    expect(formatRelativeTime('2026-09-20T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatRelativeTime('2026-09-18T12:00:00Z', now)).toBe('2 days ago');
  });
});
