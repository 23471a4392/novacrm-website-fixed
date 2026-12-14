/** NovaCRM Keyboard Command Palette (Ctrl+K / Cmd+K) */
import { escapeHtml } from '../utils/security.js';
import { globalSearch } from '../services/searchService.js';

const NAV_COMMANDS = [
  { id: 'cmd-dashboard', title: 'Go to Dashboard', subtitle: 'Navigation', route: '#dashboard', type: 'Nav' },
  { id: 'cmd-contacts', title: 'Go to Contacts', subtitle: 'Navigation', route: '#contacts', type: 'Nav' },
  { id: 'cmd-deals', title: 'Go to Sales Pipeline', subtitle: 'Navigation', route: '#deals', type: 'Nav' },
  { id: 'cmd-tasks', title: 'Go to Tasks', subtitle: 'Navigation', route: '#tasks', type: 'Nav' },
  { id: 'cmd-accounts', title: 'Go to Accounts', subtitle: 'Navigation', route: '#accounts', type: 'Nav' },
  { id: 'cmd-products', title: 'Go to Products', subtitle: 'Navigation', route: '#products', type: 'Nav' },
  { id: 'cmd-quotes', title: 'Go to Quotes (CPQ)', subtitle: 'Navigation', route: '#quotes', type: 'Nav' },
  { id: 'cmd-campaigns', title: 'Go to Campaigns', subtitle: 'Navigation', route: '#campaigns', type: 'Nav' },
  { id: 'cmd-tickets', title: 'Go to Support Tickets', subtitle: 'Navigation', route: '#tickets', type: 'Nav' },
  { id: 'cmd-reports', title: 'Go to Reports & Analytics', subtitle: 'Navigation', route: '#reports', type: 'Nav' },
  { id: 'cmd-settings', title: 'Go to Settings', subtitle: 'Navigation', route: '#settings', type: 'Nav' },
  { id: 'cmd-theme', title: 'Toggle Light / Dark Theme', subtitle: 'Action', action: 'toggleTheme', type: 'Action' },
  { id: 'cmd-new-contact', title: 'New Contact', subtitle: 'Create record', action: 'newContact', type: 'Action' },
  { id: 'cmd-new-deal', title: 'New Deal', subtitle: 'Create record', action: 'newDeal', type: 'Action' }
];

export function queryPaletteCommands(db, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return NAV_COMMANDS.slice(0, 8);
  const matchingNav = NAV_COMMANDS.filter(
    c => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q)
  );
  const records = globalSearch(db, q, { limit: 10 });
  return [...matchingNav, ...records].slice(0, 14);
}

export function renderPaletteItems(items = [], selectedIndex = 0) {
  if (!items.length) {
    return '<div class="empty">No matching commands or records</div>';
  }
  return items
    .map((item, idx) => {
      const sel = idx === selectedIndex ? ' selected' : '';
      const payloadAttr = item.action
        ? `data-palette-action="${escapeHtml(item.action)}"`
        : `data-palette-route="${escapeHtml(item.route)}"`;
      return `<button type="button" class="palette-item${sel}" ${payloadAttr} role="option" aria-selected="${idx === selectedIndex}">
        <div><strong>${escapeHtml(item.title)}</strong><br><small style="color:var(--muted)">${escapeHtml(item.subtitle || '')}</small></div>
        <span class="badge gray">${escapeHtml(item.type)}</span>
      </button>`;
    })
    .join('');
}
