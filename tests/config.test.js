import { describe, it, expect } from '@jest/globals';
import {
  CURRENCIES,
  DEAL_STAGE_CONFIG,
  TASK_PRIORITY_WEIGHTS,
  getCurrencyMeta,
  getStageProbability,
  getDefaultSettings
} from '../assets/core/config.js';

describe('NovaCRM Config Registry', () => {
  it('resolves currency metadata by ISO code or symbol with safe fallback', () => {
    expect(Object.keys(CURRENCIES)).toEqual(['INR', 'USD', 'EUR', 'GBP']);
    expect(getCurrencyMeta('$').code).toBe('USD');
    expect(getCurrencyMeta('eur').symbol).toBe('€');
    expect(getCurrencyMeta('UNKNOWN').code).toBe('INR');
  });

  it('exposes stage probabilities, priority weights, and default workspace settings', () => {
    expect(DEAL_STAGE_CONFIG).toHaveLength(6);
    expect(getStageProbability('Negotiation')).toBe(75);
    expect(getStageProbability('Won')).toBe(100);
    expect(getStageProbability('Other')).toBe(0);
    expect(TASK_PRIORITY_WEIGHTS.Urgent).toBeGreaterThan(TASK_PRIORITY_WEIGHTS.Low);
    expect(getDefaultSettings()).toMatchObject({ company: 'NovaCRM', currency: 'INR', theme: 'light' });
  });
});
