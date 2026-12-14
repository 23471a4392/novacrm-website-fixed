import { describe, it, expect } from '@jest/globals';
import {
  exportEntitiesCsv,
  previewCsvImport,
  exportWorkspaceJson,
  importWorkspaceJson
} from '../assets/services/importExportService.js';

describe('NovaCRM Import/Export Service', () => {
  it('exports entities to formula-safe CSV and previews validated CSV imports', () => {
    const csv = exportEntitiesCsv('contacts', [
      { id: 1, name: 'Aarav', company: 'Acme', email: 'aarav@acme.example', status: 'Active', tags: ['VIP', 'SaaS'] }
    ]);
    expect(csv).toContain('id,name,company,email,phone,status,owner,source,tags');
    expect(csv).toContain('VIP; SaaS');

    const incoming = [
      'name,email,company,tags',
      'Diya,diya@bluesky.example,BlueSky,"Retail; Hot"',
      'Dup,aarav@acme.example,Acme,VIP',
      ',bad-email,BadCo,SMB'
    ].join('\n');

    const preview = previewCsvImport('contacts', incoming, [{ email: 'aarav@acme.example' }]);
    expect(preview.totalRows).toBe(3);
    expect(preview.valid).toHaveLength(1);
    expect(preview.valid[0].tags).toEqual(['Retail', 'Hot']);
    expect(preview.duplicates).toHaveLength(1);
    expect(preview.invalid).toHaveLength(1);
  });

  it('round-trips checksummed workspace JSON export and import', () => {
    const json = exportWorkspaceJson({ contacts: [{ id: 1, name: 'Aarav' }], deals: [] });
    const restored = importWorkspaceJson(json);
    expect(restored.schemaVersion).toBe(2);
    expect(restored.contacts[0].name).toBe('Aarav');
  });
});
