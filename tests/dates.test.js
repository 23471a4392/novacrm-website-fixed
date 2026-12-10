import { describe, it, expect } from '@jest/globals';
import {
  toUtcDay,
  diffDays,
  isOverdue,
  isDueWithin,
  getQuarter,
  addBusinessDays,
  isWithinRange
} from '../assets/utils/dates.js';

describe('NovaCRM Date Utilities', () => {
  it('parses UTC day boundaries and computes day differences', () => {
    expect(toUtcDay('invalid')).toBeNull();
    expect(diffDays('2026-09-01', '2026-09-10')).toBe(9);
    expect(diffDays('2026-09-10', '2026-09-05')).toBe(-5);
  });

  it('detects overdue and upcoming deadlines', () => {
    const ref = '2026-09-10';
    expect(isOverdue('2026-09-09', ref)).toBe(true);
    expect(isOverdue('2026-09-10', ref)).toBe(false);
    expect(isDueWithin('2026-09-15', 7, ref)).toBe(true);
    expect(isDueWithin('2026-09-25', 7, ref)).toBe(false);
  });

  it('computes quarters, business days, and date ranges', () => {
    expect(getQuarter('2026-01-15')).toBe('Q1 2026');
    expect(getQuarter('2026-10-20')).toBe('Q4 2026');
    expect(addBusinessDays('2026-09-04', 2)).toBe('2026-09-08'); // skips Sat/Sun
    expect(isWithinRange('2026-09-15', '2026-09-01', '2026-09-30')).toBe(true);
    expect(isWithinRange('2026-10-01', '2026-09-01', '2026-09-30')).toBe(false);
  });
});
