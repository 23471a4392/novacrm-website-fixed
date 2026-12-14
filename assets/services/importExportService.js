/** NovaCRM CSV/JSON Import & Export Service */
import { parseCsvObjects, toCsv } from '../utils/csv.js';
import { sanitizeRecord } from '../utils/security.js';
import { validateContact, validateDeal, validateTask, hasErrors } from '../utils/validators.js';
import { exportWorkspace, importWorkspace } from '../utils/storage.js';

export function exportEntitiesCsv(entityType, rows = []) {
  const schemas = {
    contacts: [
      { key: 'id', label: 'id' },
      { key: 'name', label: 'name' },
      { key: 'company', label: 'company' },
      { key: 'email', label: 'email' },
      { key: 'phone', label: 'phone' },
      { key: 'status', label: 'status' },
      { key: 'owner', label: 'owner' },
      { key: 'source', label: 'source' },
      { key: 'tags', label: 'tags' }
    ],
    deals: [
      { key: 'id', label: 'id' },
      { key: 'name', label: 'name' },
      { key: 'company', label: 'company' },
      { key: 'value', label: 'value' },
      { key: 'stage', label: 'stage' },
      { key: 'owner', label: 'owner' },
      { key: 'close', label: 'close' }
    ],
    tasks: [
      { key: 'id', label: 'id' },
      { key: 'title', label: 'title' },
      { key: 'owner', label: 'owner' },
      { key: 'due', label: 'due' },
      { key: 'priority', label: 'priority' },
      { key: 'status', label: 'status' }
    ]
  };
  return toCsv(rows, schemas[entityType] || null);
}

export function previewCsvImport(entityType, csvText, existingRows = []) {
  const rawRows = parseCsvObjects(csvText);
  const valid = [];
  const invalid = [];
  const duplicates = [];

  const existingEmails = new Set(
    (Array.isArray(existingRows) ? existingRows : [])
      .map(r => String(r.email || '').trim().toLowerCase())
      .filter(Boolean)
  );

  rawRows.forEach((row, index) => {
    const clean = sanitizeRecord(row);
    if (entityType === 'contacts') {
      if (typeof clean.tags === 'string') {
        clean.tags = clean.tags.split(/[;,]/).map(s => s.trim()).filter(Boolean);
      }
      const errors = validateContact(clean);
      if (hasErrors(errors)) {
        invalid.push({ row: index + 2, data: clean, errors });
        return;
      }
      const emailKey = String(clean.email || '').trim().toLowerCase();
      if (emailKey && existingEmails.has(emailKey)) {
        duplicates.push({ row: index + 2, email: clean.email, data: clean });
        return;
      }
      if (emailKey) existingEmails.add(emailKey);
      valid.push({ id: Date.now() + index, status: clean.status || 'Lead', tags: clean.tags || [], ...clean });
    } else if (entityType === 'deals') {
      clean.value = Number(clean.value) || 0;
      const errors = validateDeal(clean);
      if (hasErrors(errors)) {
        invalid.push({ row: index + 2, data: clean, errors });
        return;
      }
      valid.push({ id: Date.now() + index, stage: clean.stage || 'Lead', ...clean });
    } else if (entityType === 'tasks') {
      const errors = validateTask(clean);
      if (hasErrors(errors)) {
        invalid.push({ row: index + 2, data: clean, errors });
        return;
      }
      valid.push({ id: Date.now() + index, priority: clean.priority || 'Medium', status: clean.status || 'Open', ...clean });
    }
  });

  return { totalRows: rawRows.length, valid, invalid, duplicates };
}

export function exportWorkspaceJson(db) {
  return JSON.stringify(exportWorkspace(db), null, 2);
}

export function importWorkspaceJson(jsonString) {
  const parsed = JSON.parse(String(jsonString || ''));
  return importWorkspace(parsed);
}
