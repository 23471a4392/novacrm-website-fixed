import { describe, it, expect } from '@jest/globals';
import {
  normalizeRules,
  getRulesByScope,
  evaluateEntityPolicies,
  summarizeRuleset
} from '../assets/services/rulesEngine.js';
import { rules as leadRules } from '../assets/data/crm_rules_01.js';

describe('NovaCRM Workflow Rules Engine', () => {
  it('filters enabled rules, sorts by priority, and filters by scope', () => {
    const sample = [
      { id: 'R2', enabled: true, priority: 5, scope: 'Lead Scoring', action: 'validate' },
      { id: 'R1', enabled: true, priority: 1, scope: 'Lead Scoring', action: 'notify' },
      { id: 'R3', enabled: false, priority: 1, scope: 'Deal Hygiene', action: 'validate' }
    ];
    expect(normalizeRules(sample).map(r => r.id)).toEqual(['R1', 'R2']);
    expect(getRulesByScope(sample, 'lead scoring')).toHaveLength(2);
  });

  it('evaluates entity compliance against CRM policies and real NR01 ruleset', () => {
    const dealCheck = evaluateEntityPolicies({ name: 'Big Deal', value: 100000, stage: 'Proposal' }, 'deal', leadRules);
    expect(dealCheck.evaluatedRulesCount).toBe(leadRules.length);
    expect(dealCheck.passed).toBe(false);
    expect(dealCheck.findings[0].code).toBe('DEAL_HIGH_VALUE_NO_CLOSE');

    const contactCheck = evaluateEntityPolicies({ name: 'Aarav', email: 'a@b.com', owner: 'Priya' }, 'contact', leadRules);
    expect(contactCheck.passed).toBe(true);
    expect(contactCheck.findings).toHaveLength(0);

    const summary = summarizeRuleset(leadRules);
    expect(summary.total).toBe(2200);
    expect(summary.enabledCount).toBe(2200);
  });
});
