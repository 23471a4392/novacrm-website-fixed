import { describe, it, expect } from '@jest/globals';
import { escapeCsvField, toCsv, parseCsv, parseCsvObjects } from '../assets/utils/csv.js';

describe('NovaCRM CSV Utilities', () => {
  it('escapes commas, quotes, newlines, and formula injections', () => {
    expect(escapeCsvField('Acme, Inc.')).toBe('"Acme, Inc."');
    expect(escapeCsvField('Say "Hi"')).toBe('"Say ""Hi"""');
    expect(escapeCsvField('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
  });

  it('serializes rows to CSV with custom columns and array flattening', () => {
    const rows = [
      { name: 'Aarav', tags: ['Enterprise', 'Hot'], company: 'Acme, Inc.' },
      { name: 'Diya', tags: ['Retail'], company: 'BlueSky' }
    ];
    const csv = toCsv(rows, [
      { key: 'name', label: 'Full Name' },
      { key: 'company', label: 'Company' },
      { key: 'tags', label: 'Tags' }
    ]);
    expect(csv).toBe('Full Name,Company,Tags\nAarav,"Acme, Inc.",Enterprise; Hot\nDiya,BlueSky,Retail');
    expect(toCsv([], ['A', 'B'])).toBe('A,B');
  });

  it('parses RFC-4180 CSV into matrices and objects', () => {
    const raw = '\uFEFFName,Company,Notes\r\n"Sharma, Aarav","Acme ""HQ""","Line 1\nLine 2"\r\nDiya,BlueSky,Clean';
    const matrix = parseCsv(raw);
    expect(matrix).toHaveLength(3);
    expect(matrix[1]).toEqual(['Sharma, Aarav', 'Acme "HQ"', 'Line 1\nLine 2']);

    const objs = parseCsvObjects(raw);
    expect(objs[0].Name).toBe('Sharma, Aarav');
    expect(objs[1].Company).toBe('BlueSky');
    expect(parseCsvObjects('')).toEqual([]);
  });
});
