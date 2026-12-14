/** NovaCRM Modular SPA Controller & Application Entrypoint */
import { createStore } from './assets/core/store.js';
import { createRouter, DEFAULT_ROUTES } from './assets/core/router.js';
import { createSeedWorkspace } from './assets/core/seed.js';
import { can } from './assets/core/rbac.js';
import { load, save, migrateWorkspace } from './assets/utils/storage.js';
import { debounce } from './assets/utils/perf.js';
import { sanitizeRecord } from './assets/utils/security.js';
import {
  validateContact, validateDeal, validateTask, validateAccount,
  validateProduct, validateCampaign, validateQuote, validateTicket, validateSettings, hasErrors
} from './assets/utils/validators.js';
import { bulkUpdateStatus } from './assets/modules/contacts.js';
import { moveDealStage } from './assets/modules/deals.js';
import { toggleTaskDone } from './assets/modules/tasks.js';
import { createQuoteRecord } from './assets/modules/quotes.js';
import { resolveTicket, computeSlaDueDate } from './assets/modules/tickets.js';
import { addNote, togglePinNote, deleteNote } from './assets/modules/notes.js';
import { buildAlerts } from './assets/services/notificationService.js';
import { appendAuditLog } from './assets/services/auditService.js';
import { loadStarterPack } from './assets/services/catalogService.js';
import { exportEntitiesCsv, exportWorkspaceJson, importWorkspaceJson, previewCsvImport } from './assets/services/importExportService.js';
import { createApiClient } from './assets/services/apiClient.js';
import { renderShellHtml } from './assets/ui/shell.js';
import { createOverlayManager } from './assets/ui/modal.js';
import { createToastManager, openConfirmDialog } from './assets/ui/dialogs.js';
import { queryPaletteCommands, renderPaletteItems } from './assets/ui/commandPalette.js';
import { createShortcutController, renderShortcutsHelpModal } from './assets/ui/shortcuts.js';
import { renderDashboardView } from './assets/views/dashboardView.js';
import { renderContactsView, renderContactFormModal } from './assets/views/contactsView.js';
import { renderContactDetailDrawer } from './assets/views/contactDetail.js';
import { renderDealsView, renderDealFormModal } from './assets/views/dealsView.js';
import { renderDealDetailDrawer } from './assets/views/dealDetail.js';
import { renderTasksView, renderTaskFormModal } from './assets/views/tasksView.js';
import { renderAccountsView, renderAccountFormModal } from './assets/views/accountsView.js';
import { renderProductsView, renderProductFormModal } from './assets/views/productsView.js';
import { renderQuotesView, renderQuoteFormModal, renderQuotePreviewModal } from './assets/views/quotesView.js';
import { renderCampaignsView, renderCampaignFormModal } from './assets/views/campaignsView.js';
import { renderTicketsView, renderTicketFormModal } from './assets/views/ticketsView.js';
import { renderActivitiesView } from './assets/views/activitiesView.js';
import { renderReportsView } from './assets/views/reportsView.js';
import { renderSettingsView, renderImportModalHtml } from './assets/views/settingsView.js';

const STORAGE_KEY = 'workspace_v2';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
}

const ENTITY_CONFIG = {
  contacts: {
    prefix: 'c',
    validate: validateContact,
    renderModal: (item, _db, errs) => renderContactFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      name: fd.get('cName'),
      company: fd.get('cCompany'),
      email: fd.get('cEmail'),
      phone: fd.get('cPhone'),
      status: fd.get('cStatus') || 'Lead',
      owner: fd.get('cOwner') || 'Priya',
      source: fd.get('cSource') || 'Website',
      tags: String(fd.get('cTags') || '').split(',').map(s => s.trim()).filter(Boolean)
    }),
    label: item => item.name
  },
  deals: {
    prefix: 'd',
    validate: validateDeal,
    renderModal: (item, db, errs) => renderDealFormModal(item, db.contacts || [], errs),
    parseForm: (fd, _existing, db) => {
      const contactId = String(fd.get('dContact') || '');
      const linked = (db.contacts || []).find(c => c.id === contactId);
      return sanitizeRecord({
        title: fd.get('dTitle'),
        contactId,
        company: linked?.company || '',
        value: Number(fd.get('dValue') || 0),
        stage: fd.get('dStage') || 'Lead',
        probability: Number(fd.get('dProb') || 10),
        owner: fd.get('dOwner') || 'Priya',
        closeDate: fd.get('dClose') || '',
        lossReason: fd.get('dLost') || '',
        notes: fd.get('dNotes') || ''
      });
    },
    label: item => item.title
  },
  tasks: {
    prefix: 't',
    validate: validateTask,
    renderModal: (item, _db, errs) => renderTaskFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      title: fd.get('tTitle'),
      priority: fd.get('tPriority') || 'Medium',
      status: fd.get('tStatus') || 'Open',
      due: fd.get('tDue') || '',
      owner: fd.get('tOwner') || 'Priya',
      relatedTo: fd.get('tRelated') || '',
      notes: fd.get('tNotes') || ''
    }),
    label: item => item.title
  },
  accounts: {
    prefix: 'a',
    validate: validateAccount,
    renderModal: (item, _db, errs) => renderAccountFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      name: fd.get('aName'),
      industry: fd.get('aIndustry') || '',
      region: fd.get('aRegion') || 'APAC',
      revenue: Number(fd.get('aRevenue') || 0),
      employees: Number(fd.get('aEmployees') || 0),
      website: fd.get('aWebsite') || '',
      owner: fd.get('aOwner') || 'Priya',
      notes: fd.get('aNotes') || ''
    }),
    label: item => item.name
  },
  products: {
    prefix: 'p',
    validate: validateProduct,
    renderModal: (item, _db, errs) => renderProductFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      sku: fd.get('pSku'),
      name: fd.get('pName'),
      category: fd.get('pCategory') || 'Software',
      price: Number(fd.get('pPrice') || 0),
      active: fd.get('pActive') !== 'false',
      description: fd.get('pDesc') || ''
    }),
    label: item => item.name
  },
  campaigns: {
    prefix: 'cp',
    validate: validateCampaign,
    renderModal: (item, _db, errs) => renderCampaignFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      name: fd.get('cpName'),
      channel: fd.get('cpChannel') || 'Email',
      status: fd.get('cpStatus') || 'Active',
      budget: Number(fd.get('cpBudget') || 0),
      leads: Number(fd.get('cpLeads') || 0),
      startDate: fd.get('cpStart') || '',
      goal: fd.get('cpGoal') || ''
    }),
    label: item => item.name
  },
  quotes: {
    prefix: 'q',
    validate: validateQuote,
    renderModal: (item, db, errs) => renderQuoteFormModal(item, db.deals || [], db.products || [], errs),
    parseForm: (fd, existing) => {
      const names = fd.getAll('itemName');
      const qtys = fd.getAll('itemQty');
      const prices = fd.getAll('itemPrice');
      const items = names.map((nm, i) => ({
        name: String(nm || '').trim() || 'Line Item',
        qty: Math.max(1, Number(qtys[i] || 1)),
        unitPrice: Math.max(0, Number(prices[i] || 0))
      }));
      return createQuoteRecord({
        id: existing?.id || makeId('q'),
        quoteNumber: existing?.quoteNumber,
        title: fd.get('qTitle'),
        company: fd.get('qCompany') || '',
        dealId: fd.get('qDeal') || '',
        status: fd.get('qStatus') || 'Draft',
        owner: fd.get('qOwner') || 'Priya',
        discountPercent: Number(fd.get('qDiscount') || 0),
        taxPercent: Number(fd.get('qTax') || 18),
        validUntil: fd.get('qValid') || '',
        items
      });
    },
    label: item => item.title
  },
  tickets: {
    prefix: 'tk',
    validate: validateTicket,
    renderModal: (item, _db, errs) => renderTicketFormModal(item, errs),
    parseForm: fd => sanitizeRecord({
      subject: fd.get('tkSubject'),
      company: fd.get('tkCompany') || '',
      severity: fd.get('tkSeverity') || 'Medium',
      status: fd.get('tkStatus') || 'Open',
      assignee: fd.get('tkAssignee') || 'Priya',
      slaDue: fd.get('tkSlaDue') || computeSlaDueDate(fd.get('tkSeverity') || 'Medium'),
      resolutionNote: fd.get('tkResolution') || ''
    }),
    label: item => item.subject
  }
};

function downloadTextFile(doc, filename, content, mime = 'text/plain;charset=utf-8') {
  if (!doc?.createElement || typeof URL?.createObjectURL !== 'function') return false;
  const blob = new Blob([content], { type: mime });
  const link = doc.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  doc.body?.appendChild(link);
  link.click();
  link.remove();
  return true;
}

/** Initialize and mount the full NovaCRM single-page workspace application. */
export function createNovaApp({ rootEl, doc = globalThis.document, win = globalThis.window, apiBaseUrl = '', initialDb = null, probeOnBoot = true, toastDurationMs = 2500 } = {}) {
  const stored = initialDb ? migrateWorkspace(initialDb) : (load(STORAGE_KEY, null) ? migrateWorkspace(load(STORAGE_KEY, null)) : createSeedWorkspace());
  const store = createStore(stored);
  const router = createRouter({ initialHash: win?.location?.hash || '#dashboard' });
  const api = createApiClient({ baseUrl: apiBaseUrl, role: stored.settings?.role || 'Admin' });

  const ui = {
    search: '',
    apiOnline: false,
    draggingDealId: null,
    selectedTemplateId: 'tpl-intro',
    pendingImport: null,
    filters: {
      contacts: { search: '', status: 'All', owner: 'All', tag: 'All', sortBy: 'name', sortDir: 'asc', page: 1, selectedIds: [] },
      deals: { search: '', owner: 'All', showLost: false },
      tasks: { search: '', priority: 'All', status: 'All', owner: 'All', page: 1 },
      accounts: { search: '', industry: 'All', region: 'All', sortBy: 'name', sortDir: 'asc', page: 1 },
      products: { search: '', category: 'All', activeOnly: false, sortBy: 'name', sortDir: 'asc', page: 1 },
      quotes: { search: '', status: 'All', page: 1 },
      campaigns: { search: '', channel: 'All', status: 'All', page: 1 },
      tickets: { search: '', severity: 'All', status: 'All', page: 1 },
      activities: { tab: 'timeline', search: '', entityType: '', action: '', page: 1 }
    }
  };

  let overlayMgr = null;
  let toastMgr = null;
  const debouncedRenderPage = debounce(renderPageOnly, 80);

  function currentRole() {
    return store.getState().settings?.role || 'Admin';
  }

  function applyTheme(theme) {
    doc?.documentElement?.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  }

  function persistState(snapshot) {
    save(STORAGE_KEY, snapshot);
    applyTheme(snapshot.settings?.theme);
  }

  function renderPageOnly() {
    if (!rootEl) return;
    const db = store.getState();
    const { page } = router.getCurrent();
    const globalQ = ui.search.trim();
    const viewEl = rootEl.querySelector('#page');
    if (!viewEl) return;

    const ps = Number(db.settings?.pageSize || 15);
    const viewMap = {
      dashboard: () => renderDashboardView(db, db.settings),
      contacts: () => renderContactsView(db, { ...ui.filters.contacts, pageSize: ps, search: globalQ || ui.filters.contacts.search }),
      deals: () => renderDealsView(db, { ...ui.filters.deals, search: globalQ || ui.filters.deals.search }),
      tasks: () => renderTasksView(db, { ...ui.filters.tasks, pageSize: ps, search: globalQ || ui.filters.tasks.search }),
      accounts: () => renderAccountsView(db, { ...ui.filters.accounts, pageSize: ps, search: globalQ || ui.filters.accounts.search }),
      products: () => renderProductsView(db, { ...ui.filters.products, pageSize: ps, search: globalQ || ui.filters.products.search }),
      quotes: () => renderQuotesView(db, { ...ui.filters.quotes, pageSize: ps, search: globalQ || ui.filters.quotes.search }),
      campaigns: () => renderCampaignsView(db, { ...ui.filters.campaigns, pageSize: ps, search: globalQ || ui.filters.campaigns.search }),
      tickets: () => renderTicketsView(db, { ...ui.filters.tickets, pageSize: ps, search: globalQ || ui.filters.tickets.search }),
      activities: () => renderActivitiesView(db, { ...ui.filters.activities, pageSize: ps, search: globalQ || ui.filters.activities.search }),
      reports: () => renderReportsView(db),
      settings: () => renderSettingsView(db)
    };

    const renderer = viewMap[page] || viewMap.dashboard;
    viewEl.innerHTML = renderer();
    rootEl.querySelectorAll('[data-nav]').forEach(btn => {
      const active = btn.dataset.nav === page;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', String(active));
    });
  }

  function mountShell() {
    if (!rootEl) return;
    const db = store.getState();
    const { page } = router.getCurrent();
    applyTheme(db.settings?.theme);

    rootEl.innerHTML = renderShellHtml({
      page,
      search: ui.search,
      company: db.settings?.company || 'NovaCRM',
      theme: db.settings?.theme || 'light',
      role: currentRole(),
      apiOnline: ui.apiOnline,
      db,
      alerts: buildAlerts(db)
    });

    overlayMgr = createOverlayManager({
      modalBg: rootEl.querySelector('#modal'),
      modalBody: rootEl.querySelector('#modalBody'),
      drawerBg: rootEl.querySelector('#drawer'),
      drawerBody: rootEl.querySelector('#drawerBody'),
      doc
    });
    toastMgr = createToastManager(rootEl.querySelector('#toast'), { durationMs: toastDurationMs });
    renderPageOnly();
  }

  function notifyError(msg) {
    toastMgr?.show(msg, 'danger');
  }

  function assertRoleCan(resource, action) {
    if (can(currentRole(), resource, action)) return true;
    notifyError(`Role "${currentRole()}" is not permitted to ${action} ${resource}.`);
    return false;
  }

  function openEntityModal(entity, id = null, errors = {}, draft = null) {
    const cfg = ENTITY_CONFIG[entity];
    if (!cfg) return;
    const action = id ? 'update' : 'create';
    if (!assertRoleCan(entity, action)) return;
    const db = store.getState();
    const existing = draft || (id ? (db[entity] || []).find(r => String(r.id) === String(id)) : null);
    overlayMgr?.openModal(cfg.renderModal(existing, db, errors));
  }

  function mutateAndRecord(action, entityType, entityId, summary, nextListFn, beforeRecord = null, apiReq = null) {
    store.setState(prev => {
      const updated = nextListFn(prev);
      const afterRecord = (updated[entityType] || []).find(r => String(r.id) === String(entityId)) || null;
      const auditLog = appendAuditLog(prev.auditLog, {
        actor: prev.settings?.company ? `${currentRole()}` : 'User',
        role: currentRole(),
        action,
        entityType,
        entityId,
        before: beforeRecord,
        after: afterRecord,
        summary
      });
      return { ...updated, auditLog };
    }, `${action}:${entityType}`);

    if (apiReq && api.isOnline()) {
      api.mutateWithFallback(apiReq.method, apiReq.path, apiReq.payload).catch(() => {});
    }
  }

  function openPalette() {
    const pal = rootEl?.querySelector('#palette');
    const inp = rootEl?.querySelector('#paletteInput');
    const list = rootEl?.querySelector('#paletteList');
    if (!pal || !inp || !list) return;
    pal.classList.add('show');
    pal.setAttribute('aria-hidden', 'false');
    inp.value = '';
    list.innerHTML = renderPaletteItems(queryPaletteCommands(store.getState(), ''), 0);
    inp.focus?.();
  }

  function closePalette() {
    const pal = rootEl?.querySelector('#palette');
    if (!pal) return;
    pal.classList.remove('show');
    pal.setAttribute('aria-hidden', 'true');
  }

  function openDrawerFor(type, id) {
    const db = store.getState();
    if (type === 'contact') {
      const contact = (db.contacts || []).find(c => String(c.id) === String(id));
      overlayMgr?.openDrawer(renderContactDetailDrawer(contact, db, db.settings, ui.selectedTemplateId));
    } else if (type === 'deal') {
      const deal = (db.deals || []).find(d => String(d.id) === String(id));
      overlayMgr?.openDrawer(renderDealDetailDrawer(deal, db, db.settings));
    }
  }

  function handleAction(btn) {
    const act = btn.dataset.action;
    const entity = btn.dataset.entity;
    const id = btn.dataset.id;
    const db = store.getState();

    const modalMap = {
      openContact: 'contacts',
      openDeal: 'deals',
      openTask: 'tasks',
      openAccount: 'accounts',
      openProduct: 'products',
      openCampaign: 'campaigns',
      openQuote: 'quotes',
      openTicket: 'tickets'
    };

    if (modalMap[act]) {
      openEntityModal(modalMap[act], id || null);
      return;
    }

    switch (act) {
      case 'closeModal':
        overlayMgr?.closeModal();
        break;
      case 'inspectContact':
        openDrawerFor('contact', id);
        break;
      case 'inspectDeal':
        openDrawerFor('deal', id);
        break;
      case 'toggleTask':
        if (!assertRoleCan('tasks', 'update')) break;
        store.setState(prev => ({ ...prev, tasks: toggleTaskDone(prev.tasks, id) }), 'toggle:task');
        toastMgr?.show('Task status updated');
        break;
      case 'resolveTicket':
        if (!assertRoleCan('tickets', 'update')) break;
        store.setState(prev => ({ ...prev, tickets: resolveTicket(prev.tickets, id) }), 'resolve:ticket');
        toastMgr?.show('Ticket resolved');
        break;
      case 'moveDealStage':
        if (!assertRoleCan('deals', 'update')) break;
        store.setState(prev => ({ ...prev, deals: moveDealStage(prev.deals, id, btn.dataset.stage) }), 'stage:deal');
        openDrawerFor('deal', id);
        toastMgr?.show(`Deal moved to ${btn.dataset.stage}`);
        break;
      case 'deleteRecord':
        if (!assertRoleCan(entity, 'delete')) break;
        openConfirmDialog(overlayMgr, rootEl.querySelector('#modalBody'), {
          title: 'Delete Record',
          message: `Remove this item from ${entity}?`,
          confirmLabel: 'Delete'
        }).then(ok => {
          if (!ok) return;
          const prevRec = (store.getState()[entity] || []).find(r => String(r.id) === String(id)) || null;
          mutateAndRecord('delete', entity, id, `Deleted ${entity} #${id}`, prev => ({
            ...prev,
            [entity]: (prev[entity] || []).filter(r => String(r.id) !== String(id))
          }), prevRec, { method: 'DELETE', path: `/api/${entity}/${id}` });
          toastMgr?.show('Record deleted');
        });
        break;
      case 'toggleSelectAll': {
        const checked = Boolean(btn.checked);
        ui.filters.contacts.selectedIds = checked ? (db.contacts || []).map(c => c.id) : [];
        renderPageOnly();
        break;
      }
      case 'bulkContactStatus':
        if (!assertRoleCan('contacts', 'update')) break;
        store.setState(prev => ({
          ...prev,
          contacts: bulkUpdateStatus(prev.contacts, ui.filters.contacts.selectedIds, btn.dataset.status || 'Active')
        }), 'bulk:contacts');
        ui.filters.contacts.selectedIds = [];
        toastMgr?.show('Contacts updated');
        break;
      case 'bulkDelete':
        if (!assertRoleCan(entity, 'delete')) break;
        store.setState(prev => {
          const dropSet = new Set(ui.filters.contacts.selectedIds.map(String));
          return { ...prev, [entity]: (prev[entity] || []).filter(r => !dropSet.has(String(r.id))) };
        }, 'bulk:delete');
        ui.filters.contacts.selectedIds = [];
        toastMgr?.show('Selected items deleted');
        break;
      case 'togglePinNote':
        store.setState(prev => ({ ...prev, notes: togglePinNote(prev.notes, id) }), 'pin:note');
        openDrawerFor(btn.dataset.entityType || 'contact', btn.dataset.entityId || btn.dataset.contactId);
        break;
      case 'deleteNote':
        store.setState(prev => ({ ...prev, notes: deleteNote(prev.notes, id) }), 'delete:note');
        openDrawerFor(btn.dataset.entityType || 'contact', btn.dataset.entityId || btn.dataset.contactId);
        break;
      case 'previewQuote': {
        const quote = (db.quotes || []).find(q => String(q.id) === String(id));
        overlayMgr?.openModal(renderQuotePreviewModal(quote, db.settings?.currency || 'INR'));
        break;
      }
      case 'printPage':
        win?.print?.();
        break;
      case 'exportCsv': {
        const target = entity || router.getCurrent().page || 'contacts';
        if (!assertRoleCan(target, 'export')) break;
        const csv = exportEntitiesCsv(target, db[target] || []);
        downloadTextFile(doc, `novacrm-${target}.csv`, csv, 'text/csv;charset=utf-8');
        toastMgr?.show(`Exported ${target}.csv`);
        break;
      }
      case 'exportWorkspace':
        downloadTextFile(doc, 'novacrm-workspace.json', exportWorkspaceJson(db), 'application/json');
        toastMgr?.show('Workspace backup downloaded');
        break;
      case 'loadStarterPack':
        loadStarterPack(25).then(pack => {
          store.setState(prev => ({
            ...prev,
            contacts: pack.contacts,
            deals: pack.deals,
            tasks: pack.tasks,
            accounts: pack.accounts,
            products: pack.products,
            campaigns: pack.campaigns
          }), 'seed:catalog');
          mountShell();
          toastMgr?.show('Loaded 25-record starter pack');
        }).catch(() => notifyError('Catalog starter pack unavailable'));
        break;
      case 'resetDemo':
        store.reset(createSeedWorkspace());
        mountShell();
        toastMgr?.show('Workspace reset to demo seed');
        break;
      case 'openImportModal':
        ui.pendingImport = null;
        overlayMgr?.openModal(renderImportModalHtml(null, 'contacts'));
        break;
      case 'commitImport':
        if (ui.pendingImport && ui.pendingImport.valid.length) {
          const { entityType, valid } = ui.pendingImport;
          store.setState(prev => ({ ...prev, [entityType]: [...valid, ...(prev[entityType] || [])] }), 'import:commit');
          overlayMgr?.closeModal();
          ui.pendingImport = null;
          toastMgr?.show(`Imported ${valid.length} ${entityType}`);
        }
        break;
      case 'toggleTheme':
        store.setState(prev => ({ ...prev, settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' } }), 'toggle:theme');
        mountShell();
        break;
      default:
        break;
    }
  }

  function handleFormSubmit(form, e) {
    e.preventDefault();
    const fd = new FormData(form);
    const entity = form.dataset.entityForm;

    if (entity && ENTITY_CONFIG[entity]) {
      const cfg = ENTITY_CONFIG[entity];
      const id = form.dataset.id || null;
      const db = store.getState();
      const existing = id ? (db[entity] || []).find(r => String(r.id) === String(id)) : null;
      const payload = cfg.parseForm(fd, existing, db);
      const errors = cfg.validate(payload);
      if (hasErrors(errors)) {
        openEntityModal(entity, id, errors, { ...existing, ...payload, id });
        return;
      }
      const nextId = id || payload.id || makeId(cfg.prefix);
      const record = { ...existing, ...payload, id: nextId };
      mutateAndRecord(
        id ? 'update' : 'create',
        entity,
        nextId,
        `${id ? 'Updated' : 'Created'} ${cfg.label(record)}`,
        prev => ({
          ...prev,
          [entity]: id ? (prev[entity] || []).map(r => (String(r.id) === String(nextId) ? record : r)) : [record, ...(prev[entity] || [])]
        }),
        existing,
        { method: id ? 'PUT' : 'POST', path: id ? `/api/${entity}/${nextId}` : `/api/${entity}`, payload: record }
      );
      overlayMgr?.closeModal();
      toastMgr?.show(`${id ? 'Updated' : 'Created'} ${cfg.label(record)}`);
      return;
    }

    const actionForm = form.dataset.actionForm;
    if (form.dataset.noteForm) {
      const entityType = form.dataset.noteForm;
      const entityId = form.dataset.entityId;
      const noteBody = String(fd.get('noteBody') || '').trim();
      if (!noteBody) return;
      store.setState(prev => ({
        ...prev,
        notes: addNote(prev.notes, { entityType, entityId, body: noteBody, author: currentRole() })
      }), 'create:note');
      openDrawerFor(entityType, entityId);
      toastMgr?.show('Note added');
    } else if (actionForm === 'markDealLost') {
      const dealId = form.dataset.id;
      const reason = String(fd.get('lossReason') || '').trim();
      store.setState(prev => ({ ...prev, deals: moveDealStage(prev.deals, dealId, 'Lost', { lossReason: reason }) }), 'lost:deal');
      openDrawerFor('deal', dealId);
      toastMgr?.show('Deal marked Lost');
    } else if (actionForm === 'logActivity') {
      const type = String(fd.get('actType') || 'Call');
      const text = String(fd.get('actSummary') || '').trim();
      if (!text) return;
      store.setState(prev => ({
        ...prev,
        activities: [{ type, text, time: 'Just now' }, ...(prev.activities || [])]
      }), 'create:activity');
      toastMgr?.show('Activity logged');
    } else if (actionForm === 'saveSettings') {
      const nextSettings = {
        company: String(fd.get('setCompany') || 'NovaCRM').trim(),
        currency: String(fd.get('setCurrency') || 'INR'),
        theme: String(fd.get('setTheme') || 'light'),
        role: String(fd.get('setRole') || 'Admin'),
        pageSize: Number(fd.get('setPageSize') || 15)
      };
      if (hasErrors(validateSettings(nextSettings))) {
        notifyError('Invalid workspace settings');
        return;
      }
      store.setState(prev => ({ ...prev, settings: { ...prev.settings, ...nextSettings } }), 'save:settings');
      api.setAuth({ role: nextSettings.role });
      mountShell();
      toastMgr?.show('Workspace settings saved');
    } else if (actionForm === 'previewImport') {
      const fmt = String(fd.get('impFormat') || 'csv');
      const ent = String(fd.get('impEntity') || 'contacts');
      const payload = String(fd.get('payload') || '');
      if (fmt === 'json') {
        try {
          const imported = importWorkspaceJson(payload);
          store.reset(imported);
          overlayMgr?.closeModal();
          mountShell();
          toastMgr?.show('Workspace backup restored');
        } catch (err) {
          notifyError(err.message);
        }
        return;
      }
      const preview = previewCsvImport(ent, payload, store.getState()[ent] || []);
      ui.pendingImport = { entityType: ent, valid: preview.valid };
      overlayMgr?.openModal(renderImportModalHtml(preview, ent));
    }
  }

  function bindEvents() {
    if (!rootEl) return;

    rootEl.addEventListener('click', e => {
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      if (target.id === 'modal' || target.closest('[data-close-modal]')) {
        overlayMgr?.closeModal();
        return;
      }
      if (target.id === 'drawer' || target.closest('[data-close-drawer]')) {
        overlayMgr?.closeDrawer();
        return;
      }
      if (target.id === 'palette') {
        closePalette();
        return;
      }
      if (target.id === 'mobileMenuBtn' || target.id === 'sidebarBackdrop') {
        rootEl.querySelector('#sidebar')?.classList.toggle('open');
        rootEl.querySelector('#sidebarBackdrop')?.classList.toggle('show');
        return;
      }
      if (target.id === 'notifBellBtn') {
        rootEl.querySelector('#notifPanel')?.classList.toggle('show');
        return;
      }
      if (target.id === 'themeToggleBtn') {
        store.setState(prev => ({ ...prev, settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' } }), 'toggle:theme');
        mountShell();
        return;
      }
      if (target.id === 'paletteBtn') {
        openPalette();
        return;
      }
      if (target.id === 'quickAddBtn') {
        openEntityModal('contacts');
        return;
      }
      if (target.id === 'exportTopBtn') {
        handleAction({ dataset: { action: 'exportCsv', entity: router.getCurrent().page } });
        return;
      }

      const palRoute = target.closest('[data-palette-route]');
      if (palRoute) {
        closePalette();
        const routeName = String(palRoute.dataset.paletteRoute || '').replace(/^#/, '').split('/')[0];
        if (DEFAULT_ROUTES.includes(routeName)) router.navigate(routeName);
        return;
      }
      const palAct = target.closest('[data-palette-action]');
      if (palAct) {
        closePalette();
        const a = palAct.dataset.paletteAction;
        if (a === 'newContact') openEntityModal('contacts');
        else if (a === 'newDeal') openEntityModal('deals');
        else if (a === 'toggleTheme') handleAction({ dataset: { action: 'toggleTheme' } });
        return;
      }

      const navBtn = target.closest('[data-nav]');
      if (navBtn) {
        router.navigate(navBtn.dataset.nav);
        rootEl.querySelector('#sidebar')?.classList.remove('open');
        rootEl.querySelector('#sidebarBackdrop')?.classList.remove('show');
        return;
      }

      const pageBtn = target.closest('[data-page]');
      if (pageBtn) {
        const curPage = router.getCurrent().page;
        if (ui.filters[curPage]) {
          ui.filters[curPage].page = Number(pageBtn.dataset.page) || 1;
          renderPageOnly();
        }
        return;
      }

      const sortBtn = target.closest('[data-sort]');
      if (sortBtn) {
        const curPage = router.getCurrent().page;
        const st = ui.filters[curPage];
        if (st) {
          st.sortDir = st.sortBy === sortBtn.dataset.sort && st.sortDir === 'asc' ? 'desc' : 'asc';
          st.sortBy = sortBtn.dataset.sort;
          renderPageOnly();
        }
        return;
      }

      const filterSet = target.closest('[data-filter-set]');
      if (filterSet) {
        const [scope, key] = String(filterSet.dataset.filterSet).split('.');
        if (ui.filters[scope]) {
          ui.filters[scope][key] = filterSet.dataset.value;
          ui.filters[scope].page = 1;
          renderPageOnly();
        }
        return;
      }

      const actionBtn = target.closest('[data-action]');
      if (actionBtn) {
        if (actionBtn.dataset.action === 'toggleTask' && target.tagName === 'INPUT') {
          handleAction(actionBtn);
        } else if (actionBtn.dataset.action === 'toggleSelectAll' && target.tagName === 'INPUT') {
          handleAction(actionBtn);
        } else {
          handleAction(actionBtn);
        }
      }
    });

    rootEl.addEventListener('change', e => {
      const target = e.target;
      if (!target) return;
      if (target.dataset?.selectId) {
        const set = new Set(ui.filters.contacts.selectedIds);
        if (target.checked) set.add(target.dataset.selectId);
        else set.delete(target.dataset.selectId);
        ui.filters.contacts.selectedIds = [...set];
        renderPageOnly();
        return;
      }
      if (target.dataset?.action === 'changeContactTemplate') {
        ui.selectedTemplateId = target.value;
        openDrawerFor('contact', target.dataset.id);
        return;
      }
      if (target.dataset?.filter) {
        const [scope, key] = target.dataset.filter.split('.');
        if (ui.filters[scope]) {
          ui.filters[scope][key] = target.type === 'checkbox' ? target.checked : target.value;
          ui.filters[scope].page = 1;
          renderPageOnly();
        }
      }
    });

    rootEl.addEventListener('input', e => {
      const target = e.target;
      if (!target) return;
      if (target.id === 'globalSearchInput') {
        ui.search = target.value;
        debouncedRenderPage();
      } else if (target.id === 'paletteInput') {
        const list = rootEl.querySelector('#paletteList');
        if (list) list.innerHTML = renderPaletteItems(queryPaletteCommands(store.getState(), target.value), 0);
      } else if (target.dataset?.filter && target.type === 'search') {
        const [scope, key] = target.dataset.filter.split('.');
        if (ui.filters[scope]) {
          ui.filters[scope][key] = target.value;
          ui.filters[scope].page = 1;
          debouncedRenderPage();
        }
      }
    });

    rootEl.addEventListener('submit', e => {
      if (e.target?.tagName === 'FORM') handleFormSubmit(e.target, e);
    });

    rootEl.addEventListener('dragstart', e => {
      const card = e.target?.closest?.('[data-drag-deal]');
      if (card) ui.draggingDealId = card.dataset.dragDeal;
    });

    rootEl.addEventListener('dragover', e => {
      if (e.target?.closest?.('[data-drop-stage]')) e.preventDefault();
    });

    rootEl.addEventListener('drop', e => {
      const col = e.target?.closest?.('[data-drop-stage]');
      if (!col || !ui.draggingDealId) return;
      e.preventDefault();
      if (assertRoleCan('deals', 'update')) {
        const stage = col.dataset.dropStage;
        const id = ui.draggingDealId;
        store.setState(prev => ({ ...prev, deals: moveDealStage(prev.deals, id, stage) }), 'drag:deal');
        toastMgr?.show(`Moved deal to ${stage}`);
      }
      ui.draggingDealId = null;
    });

    const shortcutCtrl = createShortcutController({
      onPalette: openPalette,
      onCloseAll: () => {
        closePalette();
        overlayMgr?.closeAll();
        rootEl?.querySelector('#notifPanel')?.classList.remove('show');
      },
      onFocusSearch: () => rootEl?.querySelector('#globalSearchInput')?.focus?.(),
      onNavigate: route => router.navigate(route),
      onQuickCreate: () => {
        const cur = router.getCurrent().page;
        openEntityModal(ENTITY_CONFIG[cur] ? cur : 'contacts');
      },
      onHelp: () => overlayMgr?.openModal(renderShortcutsHelpModal())
    });

    doc?.addEventListener?.('keydown', e => shortcutCtrl.handleKeyDown(e));
  }

  const unsubStore = store.subscribe(snapshot => {
    persistState(snapshot);
    renderPageOnly();
  });

  const unsubRoute = router.onChange(() => {
    renderPageOnly();
  });

  const onHashChange = () => {
    router.syncFromHash(win.location?.hash || '');
  };
  win?.addEventListener?.('hashchange', onHashChange);

  mountShell();
  bindEvents();

  if (probeOnBoot) {
    api.probeHealth().then(up => {
      ui.apiOnline = up;
      if (up) api.flushQueue().catch(() => {});
    });
  }

  function destroy() {
    debouncedRenderPage.cancel();
    unsubStore();
    unsubRoute();
    win?.removeEventListener?.('hashchange', onHashChange);
  }

  return { store, router, api, navigate: router.navigate, getState: store.getState, handleAction, destroy };
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const root = document.getElementById('app');
  if (root) createNovaApp({ rootEl: root, doc: document, win: window });
}
