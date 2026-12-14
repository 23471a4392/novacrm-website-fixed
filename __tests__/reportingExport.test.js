import { buildExecutiveMarkdown, buildPrintableHtmlBrief, buildCsvBundle } from '../assets/services/reportingExportService.js';

describe('reportingExportService', () => {
  const sampleDb = {
    settings: { company: 'Apex<Corp>', currency: 'USD' },
    contacts: [{ id: 'c1', name: 'Asha', company: 'North', email: 'a@north.example', status: 'Active' }],
    deals: [
      { id: 'd1', name: 'Enterprise Deal', value: 100000, stage: 'Won', owner: 'Priya' },
      { id: 'd2', name: 'Expansion', value: 50000, stage: 'Proposal', probability: 50, owner: 'Rahul' }
    ],
    tasks: [{ id: 't1', title: 'Follow up', owner: 'Priya', due: '2026-12-20', priority: 'High', status: 'Open' }]
  };

  test('generates Markdown executive summary with KPIs and owner leaderboard', () => {
    const md = buildExecutiveMarkdown(sampleDb, { generatedAt: '2026-12-14' });
    expect(md).toContain('# Apex<Corp> — Executive Pipeline Summary');
    expect(md).toContain('| Won | 1 | $100,000 |');
    expect(md).toContain('| Priya | 1 | 1 | $100,000 | $0 |');
  });

  test('escapes HTML in printable brief and exports multi-entity CSV bundle', () => {
    const html = buildPrintableHtmlBrief(sampleDb);
    expect(html).toContain('Apex&lt;Corp&gt; Executive Report');
    expect(html).not.toContain('Apex<Corp>');

    const bundle = buildCsvBundle(sampleDb, ['contacts', 'deals']);
    expect(bundle.contacts).toContain('Asha');
    expect(bundle.deals).toContain('Enterprise Deal');
  });
});
