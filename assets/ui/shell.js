/** NovaCRM Semantic Application Shell Renderer */
import { escapeHtml } from '../utils/security.js';
import { badge } from './components.js';

export const NAV_ITEMS = [
  { key: 'dashboard', icon: '▦', label: 'Dashboard' },
  { key: 'contacts', icon: '◎', label: 'Contacts', countKey: 'contacts' },
  { key: 'deals', icon: '◇', label: 'Deals', countKey: 'deals' },
  { key: 'tasks', icon: '✓', label: 'Tasks', countKey: 'tasks' },
  { key: 'accounts', icon: '⬡', label: 'Accounts', countKey: 'accounts' },
  { key: 'products', icon: '◈', label: 'Products', countKey: 'products' },
  { key: 'quotes', icon: '▤', label: 'Quotes', countKey: 'quotes' },
  { key: 'campaigns', icon: '✦', label: 'Campaigns', countKey: 'campaigns' },
  { key: 'tickets', icon: '⚑', label: 'Tickets', countKey: 'tickets' },
  { key: 'activities', icon: '◷', label: 'Activities' },
  { key: 'reports', icon: '▥', label: 'Reports' },
  { key: 'settings', icon: '⚙', label: 'Settings' }
];

export function renderNotificationsPanel(alerts = []) {
  if (!alerts.length) {
    return '<div class="empty" style="padding:16px">All caught up — no pending alerts</div>';
  }
  return alerts
    .map(
      a => `<div class="activity-item" style="margin-bottom:10px">
        <span class="dot"></span>
        <div style="flex:1">
          <a href="${escapeHtml(a.route)}" style="color:inherit;text-decoration:none;font-weight:600">${escapeHtml(a.title)}</a>
          <div>${badge(a.severity)} <small>${escapeHtml(a.meta)}</small></div>
        </div>
      </div>`
    )
    .join('');
}

export function renderShellHtml({
  page = 'dashboard',
  search = '',
  company = 'NovaCRM',
  theme = 'light',
  role = 'Admin',
  apiOnline = false,
  db = {},
  alerts = []
} = {}) {
  const navHtml = NAV_ITEMS.map(item => {
    const count = item.countKey && Array.isArray(db[item.countKey]) ? db[item.countKey].length : null;
    return `<button type="button" class="${page === item.key ? 'active' : ''}" data-nav="${item.key}" aria-current="${page === item.key ? 'page' : 'false'}">
      <span>${item.icon} ${escapeHtml(item.label)}</span>
      ${count != null ? `<span class="nav-badge">${count}</span>` : ''}
    </button>`;
  }).join('');

  return `<a class="skip-link" href="#page">Skip to main content</a>
  <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
  <div class="layout">
    <aside class="sidebar" id="sidebar" aria-label="Primary Navigation">
      <div class="brand"><div>${escapeHtml(company)}<span>CRM</span></div><span class="badge ${apiOnline ? 'green' : 'gray'}" title="Sync mode">${apiOnline ? 'API' : 'Local'}</span></div>
      <nav class="nav">${navHtml}</nav>
      <div style="margin-top:20px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.08);font-size:12px;color:var(--sidebar-text)">
        Role: <strong style="color:#fff">${escapeHtml(role)}</strong>
      </div>
    </aside>
    <main class="main">
      <header class="topbar">
        <div class="top-actions">
          <button type="button" class="btn mobile-menu" id="mobileMenuBtn" aria-label="Open navigation">☰</button>
          <input class="search" id="globalSearchInput" type="search" aria-label="Search CRM" placeholder="Search CRM..." value="${escapeHtml(search)}">
          <button type="button" class="btn sm" id="paletteBtn" title="Command Palette">⌘K <span class="kbd">Ctrl+K</span></button>
        </div>
        <div class="top-actions">
          <button type="button" class="btn sm" id="themeToggleBtn" aria-label="Toggle theme">${theme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
          <div class="notif-wrap">
            <button type="button" class="btn sm" id="notifBellBtn" aria-label="Notifications">🔔 ${alerts.length ? `<span class="badge red">${alerts.length}</span>` : ''}</button>
            <div class="notif-panel" id="notifPanel" role="region" aria-label="Notifications">${renderNotificationsPanel(alerts)}</div>
          </div>
          <button type="button" class="btn" id="exportTopBtn">Export</button>
          <button type="button" class="btn primary" id="quickAddBtn">+ Add</button>
        </div>
      </header>
      <section class="container" id="page" tabindex="-1"></section>
    </main>
  </div>
  <div class="modal-bg" id="modal" role="dialog" aria-modal="true" aria-hidden="true"><div class="modal" id="modalBody"></div></div>
  <div class="drawer-bg" id="drawer" role="dialog" aria-modal="true" aria-hidden="true"><div class="drawer" id="drawerBody"></div></div>
  <div class="palette-bg" id="palette" role="dialog" aria-modal="true" aria-hidden="true"><div class="palette"><input id="paletteInput" type="search" aria-label="Command palette search" placeholder="Type a command or search CRM..."><div class="palette-list" id="paletteList" role="listbox"></div></div></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}
