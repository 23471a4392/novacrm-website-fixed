import { createShortcutController, isEditableTarget, renderShortcutsHelpModal } from '../assets/ui/shortcuts.js';

describe('keyboard shortcuts controller', () => {
  test('triggers Ctrl+K, Escape, focus search, and two-key navigation chords', () => {
    const calls = [];
    const ctrl = createShortcutController({
      onPalette: () => calls.push('palette'),
      onCloseAll: () => calls.push('close'),
      onFocusSearch: () => calls.push('search'),
      onNavigate: r => calls.push(`nav:${r}`),
      onQuickCreate: () => calls.push('create'),
      onHelp: () => calls.push('help')
    });

    ctrl.handleKeyDown({ key: 'k', ctrlKey: true, preventDefault: () => {} });
    ctrl.handleKeyDown({ key: '/', preventDefault: () => {} });
    ctrl.handleKeyDown({ key: 'g' });
    ctrl.handleKeyDown({ key: 'r', preventDefault: () => {} });
    ctrl.handleKeyDown({ key: 'n', preventDefault: () => {} });
    ctrl.handleKeyDown({ key: 'Escape' });

    expect(calls).toEqual(['palette', 'search', 'nav:reports', 'create', 'close']);
  });

  test('ignores shortcuts while typing inside editable controls and renders help modal', () => {
    const ctrl = createShortcutController({ onQuickCreate: () => { throw new Error('Should not trigger'); } });
    expect(isEditableTarget({ tagName: 'INPUT' })).toBe(true);
    expect(ctrl.handleKeyDown({ key: 'n', target: { tagName: 'TEXTAREA' } })).toBe(false);
    expect(renderShortcutsHelpModal()).toContain('Open Command Palette');
  });
});
