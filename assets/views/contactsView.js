/** NovaCRM Contacts Directory View */
import { escapeHtml } from '../utils/security.js';
import { sortItems, paginate } from '../utils/query.js';
import { filterContacts, computeLeadScore, collectAllTags } from '../modules/contacts.js';
import { TEAM_OWNERS } from '../core/config.js';
import { VALID_CONTACT_STATUSES } from '../utils/validators.js';
import { avatarPerson, badge, emptyState, formField, paginationBar, selectField, tagChips } from '../ui/components.js';

export function renderContactsView(db = {}, filterState = {}) {
  const {
    search = '',
    status = 'All',
    owner = 'All',
    tag = 'All',
    sortBy = 'name',
    sortDir = 'asc',
    page = 1,
    pageSize = 15,
    selectedIds = []
  } = filterState;

  const filtered = filterContacts(db.contacts || [], { search, status, owner, tag });
  const sorted = sortItems(filtered, sortBy, sortDir);
  const paged = paginate(sorted, page, pageSize);
  const tags = collectAllTags(db.contacts || []);
  const selectedSet = new Set(selectedIds);

  return `<div class="page-head">
    <div><h1>Contacts</h1><p>Manage customer profiles, lead scores, tags, and outreach</p></div>
    <div class="top-actions">
      <button type="button" class="btn" data-action="exportCsv" data-entity="contacts">Export CSV</button>
      <button type="button" class="btn primary" data-action="openContact">+ New Contact</button>
    </div>
  </div>
  ${selectedSet.size ? `<div class="bulk-bar">
    <span><strong>${selectedSet.size}</strong> selected</span>
    <div class="top-actions">
      <button type="button" class="btn sm" data-action="bulkContactStatus" data-status="Active">Mark Active</button>
      <button type="button" class="btn sm danger" data-action="bulkDelete" data-entity="contacts">Delete Selected</button>
    </div>
  </div>` : ''}
  <div class="card">
    <div class="toolbar">
      <input type="search" aria-label="Filter contacts" placeholder="Filter contacts..." value="${escapeHtml(search)}" data-filter="contacts.search">
      <select aria-label="Status filter" data-filter="contacts.status">
        ${['All', ...VALID_CONTACT_STATUSES].map(s => `<option value="${s}" ${status === s ? 'selected' : ''}>${s === 'All' ? 'All statuses' : s}</option>`).join('')}
      </select>
      <select aria-label="Owner filter" data-filter="contacts.owner">
        ${['All', ...TEAM_OWNERS].map(o => `<option value="${escapeHtml(o)}" ${owner === o ? 'selected' : ''}>${o === 'All' ? 'All owners' : escapeHtml(o)}</option>`).join('')}
      </select>
      <select aria-label="Tag filter" data-filter="contacts.tag">
        ${['All', ...tags].map(t => `<option value="${escapeHtml(t)}" ${tag === t ? 'selected' : ''}>${t === 'All' ? 'All tags' : escapeHtml(t)}</option>`).join('')}
      </select>
      <button type="button" class="btn" data-action="resetDemo">Reset Demo</button>
    </div>
    <div class="table-wrap"><table class="table">
      <thead><tr>
        <th scope="col"><input type="checkbox" aria-label="Select all contacts" data-action="toggleSelectAll" data-entity="contacts"></th>
        <th scope="col"><button type="button" class="btn sm" data-sort="name">Contact</button></th>
        <th scope="col"><button type="button" class="btn sm" data-sort="company">Company</button></th>
        <th scope="col">Email</th>
        <th scope="col">Status</th>
        <th scope="col">Score</th>
        <th scope="col">Tags</th>
        <th scope="col">Owner</th>
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>
        ${paged.items.length
          ? paged.items.map(c => {
            const score = c.score ?? computeLeadScore(c);
            return `<tr>
              <td><input type="checkbox" aria-label="Select ${escapeHtml(c.name)}" data-select-id="${escapeHtml(c.id)}" ${selectedSet.has(c.id) ? 'checked' : ''}></td>
              <td><button type="button" class="btn sm" style="border:0;background:transparent;padding:0" data-action="inspectContact" data-id="${escapeHtml(c.id)}">${avatarPerson(c.name)}</button></td>
              <td>${escapeHtml(c.company)}</td>
              <td>${escapeHtml(c.email)}</td>
              <td>${badge(c.status)}</td>
              <td><span class="badge ${score >= 70 ? 'green' : 'blue'}">${score}</span></td>
              <td>${tagChips(c.tags)}</td>
              <td>${escapeHtml(c.owner)}</td>
              <td>
                <button type="button" class="btn sm" data-action="openContact" data-id="${escapeHtml(c.id)}">Edit</button>
                <button type="button" class="btn sm danger" data-action="deleteRecord" data-entity="contacts" data-id="${escapeHtml(c.id)}">Delete</button>
              </td>
            </tr>`;
          }).join('')
          : emptyState('No contacts match the active filters', 9)}
      </tbody>
    </table></div>
    ${paginationBar(paged)}
  </div>`;
}

export function renderContactFormModal(contact = null, errors = {}) {
  const c = contact || { name: '', company: '', email: '', phone: '', status: 'Lead', owner: 'Priya', source: 'Website', tags: [] };
  const isEdit = Boolean(contact && contact.id);
  return `<h2>${isEdit ? 'Edit' : 'New'} Contact</h2>
    <form id="contactForm" data-entity-form="contacts" data-id="${isEdit ? escapeHtml(c.id) : ''}">
      <div class="form-grid">
        ${formField('cName', 'Name', c.name, { required: true, error: errors.name })}
        ${formField('cCompany', 'Company', c.company)}
        ${formField('cEmail', 'Email', c.email, { type: 'email', error: errors.email })}
        ${formField('cPhone', 'Phone', c.phone, { error: errors.phone })}
        ${selectField('cStatus', 'Status', VALID_CONTACT_STATUSES, c.status)}
        ${selectField('cOwner', 'Owner', TEAM_OWNERS, c.owner)}
        ${formField('cSource', 'Source', c.source)}
        ${formField('cTags', 'Tags (comma separated)', Array.isArray(c.tags) ? c.tags.join(', ') : '')}
      </div>
      <div class="modal-foot">
        <button type="button" class="btn" data-close-modal="true">Cancel</button>
        <button type="submit" class="btn primary">Save Contact</button>
      </div>
    </form>`;
}
