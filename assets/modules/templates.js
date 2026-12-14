/** NovaCRM Email Outreach Templates & Merge-Tag Renderer */

export const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-intro',
    name: 'Intro Discovery Call',
    subject: 'Quick intro for {{company}}',
    body: 'Hi {{name}},\n\nWould love to connect this week about how {{company}} manages pipeline velocity.\n\nBest,\n{{owner}}'
  },
  {
    id: 'tpl-proposal',
    name: 'Proposal Follow-Up',
    subject: 'Next steps on {{dealName}}',
    body: 'Hi {{name}},\n\nChecking in on the {{dealName}} proposal for {{company}}. Let me know if you have any questions.\n\nRegards,\n{{owner}}'
  },
  {
    id: 'tpl-renewal',
    name: 'Renewal Check-In',
    subject: 'Upcoming renewal for {{company}}',
    body: 'Hi {{name}},\n\nYour renewal date is approaching on {{closeDate}}. Happy to review your account goals.\n\nThanks,\n{{owner}}'
  }
];

export function extractTemplateVariables(text = '') {
  const vars = new Set();
  const re = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;
  let m;
  while ((m = re.exec(String(text || ''))) !== null) {
    vars.add(m[1]);
  }
  return [...vars];
}

export function renderTemplate(template, context = {}) {
  const replaceTags = str =>
    String(str || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) =>
      context[key] != null && context[key] !== '' ? String(context[key]) : `{{${key}}}`
    );
  const subject = replaceTags(template?.subject);
  const body = replaceTags(template?.body);
  const unresolved = [...new Set([...extractTemplateVariables(subject), ...extractTemplateVariables(body)])];
  return { subject, body, unresolved };
}
