/**
 * NovaCRM Workflow Rules Engine
 * Evaluates crm_rules_* policies against contacts, deals, and tasks.
 */

export function normalizeRules(rulesList = []) {
  return (Array.isArray(rulesList) ? rulesList : [])
    .filter(r => r && r.enabled !== false)
    .slice()
    .sort((a, b) => (Number(a.priority) || 99) - (Number(b.priority) || 99));
}

export function getRulesByScope(rulesList = [], scope = '') {
  const normalized = normalizeRules(rulesList);
  if (!scope) return normalized;
  const target = scope.toLowerCase();
  return normalized.filter(r => String(r.scope || '').toLowerCase() === target);
}

export function evaluateEntityPolicies(entity, entityType, rulesList = []) {
  const activeRules = normalizeRules(rulesList);
  const findings = [];

  if (entityType === 'contact') {
    if (!entity?.email) {
      findings.push({ severity: 'warn', code: 'CONTACT_NO_EMAIL', message: 'Contact is missing an email address' });
    }
    if (!entity?.owner) {
      findings.push({ severity: 'warn', code: 'CONTACT_UNASSIGNED', message: 'Contact has no assigned owner' });
    }
  } else if (entityType === 'deal') {
    if ((Number(entity?.value) || 0) >= 50000 && !entity?.close && !entity?.closeDate) {
      findings.push({ severity: 'error', code: 'DEAL_HIGH_VALUE_NO_CLOSE', message: 'High-value deals require an expected close date' });
    }
    if (entity?.stage === 'Negotiation' && (Number(entity?.value) || 0) === 0) {
      findings.push({ severity: 'warn', code: 'DEAL_ZERO_VALUE', message: 'Deal in Negotiation has zero value' });
    }
  } else if (entityType === 'task') {
    if (entity?.priority === 'Urgent' && !entity?.due && !entity?.dueDate) {
      findings.push({ severity: 'error', code: 'TASK_URGENT_NO_DUE', message: 'Urgent tasks require a due date' });
    }
  }

  return {
    evaluatedRulesCount: activeRules.length,
    passed: findings.every(f => f.severity !== 'error'),
    findings,
    topRules: activeRules.slice(0, 5).map(r => ({ id: r.id, scope: r.scope, priority: r.priority, action: r.action }))
  };
}

export function summarizeRuleset(rulesList = []) {
  const byScope = {};
  const byAction = {};
  let enabledCount = 0;
  for (const r of Array.isArray(rulesList) ? rulesList : []) {
    if (r?.enabled !== false) enabledCount++;
    const scope = r?.scope || 'General';
    const action = r?.action || 'validate';
    byScope[scope] = (byScope[scope] || 0) + 1;
    byAction[action] = (byAction[action] || 0) + 1;
  }
  return {
    total: Array.isArray(rulesList) ? rulesList.length : 0,
    enabledCount,
    byScope,
    byAction
  };
}
