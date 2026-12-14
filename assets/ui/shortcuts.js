/** NovaCRM Accessible Keyboard Shortcut & Chord Dispatcher */

const CHORD_ROUTES = {
  d: 'dashboard',
  c: 'contacts',
  p: 'deals',
  t: 'tasks',
  a: 'accounts',
  q: 'quotes',
  r: 'reports',
  s: 'settings'
};

export const SHORTCUT_HELP_ROWS = [
  ['Ctrl+K / Cmd+K', 'Open Command Palette'],
  ['/', 'Focus Global Search'],
  ['n', 'Quick-Create Contact or Active Entity'],
  ['g then d / c / p / t', 'Go to Dashboard, Contacts, Pipeline, or Tasks'],
  ['g then a / q / r / s', 'Go to Accounts, Quotes, Reports, or Settings'],
  ['?', 'Show Keyboard Shortcuts Help'],
  ['Escape', 'Close Open Dialogs, Drawers, or Palette']
];

export function isEditableTarget(target) {
  if (!target) return false;
  const tag = String(target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
}

/** Create keyboard shortcut handler with two-key navigation chord buffer and editable-field guard. */
export function createShortcutController({
  onPalette,
  onCloseAll,
  onFocusSearch,
  onNavigate,
  onQuickCreate,
  onHelp,
  chordWindowMs = 900
} = {}) {
  let pendingPrefix = '';
  let lastKeyAt = 0;

  function handleKeyDown(e) {
    if (!e) return false;
    const key = String(e.key || '');
    const lower = key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && lower === 'k') {
      e.preventDefault?.();
      pendingPrefix = '';
      onPalette?.();
      return true;
    }

    if (key === 'Escape') {
      pendingPrefix = '';
      onCloseAll?.();
      return true;
    }

    if (isEditableTarget(e.target)) return false;

    const now = Date.now();
    if (pendingPrefix === 'g' && now - lastKeyAt <= chordWindowMs) {
      pendingPrefix = '';
      const route = CHORD_ROUTES[lower];
      if (route) {
        e.preventDefault?.();
        onNavigate?.(route);
        return true;
      }
    }

    if (lower === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      pendingPrefix = 'g';
      lastKeyAt = now;
      return true;
    }

    pendingPrefix = '';
    if (key === '/') {
      e.preventDefault?.();
      onFocusSearch?.();
      return true;
    }
    if (lower === 'n') {
      e.preventDefault?.();
      onQuickCreate?.();
      return true;
    }
    if (key === '?') {
      e.preventDefault?.();
      onHelp?.();
      return true;
    }
    return false;
  }

  function resetChord() {
    pendingPrefix = '';
    lastKeyAt = 0;
  }

  return { handleKeyDown, resetChord };
}

/** Render accessible modal markup listing all keyboard shortcuts. */
export function renderShortcutsHelpModal() {
  return `<h2>Keyboard Shortcuts</h2>
    <table class="table">
      <thead><tr><th>Shortcut</th><th>Action</th></tr></thead>
      <tbody>
        ${SHORTCUT_HELP_ROWS.map(([keys, desc]) => `<tr><td><span class="kbd">${keys}</span></td><td>${desc}</td></tr>`).join('')}
      </tbody>
    </table>
    <div class="modal-foot"><button type="button" class="btn primary" data-close-modal="true">Got it</button></div>`;
}
