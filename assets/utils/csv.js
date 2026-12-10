/**
 * NovaCRM RFC-4180 CSV Parser & Formula-Safe Exporter
 * Supports quoted fields, embedded commas/newlines, escaped double-quotes,
 * and spreadsheet formula-injection protection via sanitizeCsvCell.
 */
import { sanitizeCsvCell } from './security.js';

export function escapeCsvField(value) {
  const safe = sanitizeCsvCell(value ?? '');
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function toCsv(rows, columns = null) {
  if (!Array.isArray(rows) || rows.length === 0) {
    if (Array.isArray(columns) && columns.length) {
      return columns.map(c => escapeCsvField(typeof c === 'string' ? c : c.label || c.key)).join(',');
    }
    return '';
  }

  const cols = Array.isArray(columns) && columns.length
    ? columns.map(c => (typeof c === 'string' ? { key: c, label: c } : { key: c.key, label: c.label || c.key }))
    : Object.keys(rows[0]).map(k => ({ key: k, label: k }));

  const header = cols.map(c => escapeCsvField(c.label)).join(',');
  const body = rows.map(row =>
    cols.map(c => {
      const val = row?.[c.key];
      const normalized = Array.isArray(val) ? val.join('; ') : val;
      return escapeCsvField(normalized);
    }).join(',')
  );

  return [header, ...body].join('\n');
}

export function parseCsv(text) {
  const input = String(text ?? '').replace(/^\uFEFF/, '');
  if (!input.trim()) return [];

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field);
  if (row.length > 1 || row[0] !== '') {
    rows.push(row);
  }
  return rows;
}

export function parseCsvObjects(text) {
  const matrix = parseCsv(text);
  if (matrix.length < 2) return [];
  const headers = matrix[0].map(h => h.trim());
  return matrix.slice(1).map(cells => {
    const obj = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = cells[idx] ?? '';
    });
    return obj;
  });
}
