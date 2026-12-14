import { createNovaApp } from '../app.js';

function makeMockElement(tag = 'div') {
  const listeners = {};
  const attrs = {};
  const classes = new Set();
  const el = {
    tagName: tag.toUpperCase(),
    id: '',
    dataset: {},
    innerHTML: '',
    textContent: '',
    value: '',
    checked: false,
    classList: {
      add: (...c) => c.forEach(x => classes.add(x)),
      remove: (...c) => c.forEach(x => classes.delete(x)),
      toggle: (x, force) => (force === undefined ? (classes.has(x) ? classes.delete(x) : classes.add(x)) : (force ? classes.add(x) : classes.delete(x))),
      contains: x => classes.has(x)
    },
    setAttribute: (k, v) => { attrs[k] = String(v); },
    getAttribute: k => attrs[k] || null,
    addEventListener: (ev, fn) => { listeners[ev] = listeners[ev] || []; listeners[ev].push(fn); },
    dispatchEvent: (ev, evt) => { (listeners[ev] || []).forEach(fn => fn(evt)); },
    querySelector: sel => {
      if (!sel.startsWith('#')) return null;
      const key = sel.slice(1);
      if (!el._children[key]) el._children[key] = makeMockElement(key === 'page' ? 'section' : 'div');
      el._children[key].id = key;
      return el._children[key];
    },
    querySelectorAll: () => [],
    focus: () => {},
    _children: {}
  };
  return el;
}

describe('interactive NovaCRM app journeys', () => {
  test('executes task completion, ticket resolve, deal stage transition, drawers, quotes, and undo', () => {
    const keyListeners = [];
    const mockDoc = {
      documentElement: { setAttribute: () => {} },
      addEventListener: (ev, fn) => { if (ev === 'keydown') keyListeners.push(fn); }
    };
    const root = makeMockElement('div');
    const app = createNovaApp({ rootEl: root, doc: mockDoc, win: {}, probeOnBoot: false, toastDurationMs: 1 });

    app.handleAction({ dataset: { action: 'toggleTask', id: 't1' } });
    expect(app.getState().tasks.find(t => t.id === 't1').status).toBe('Done');
    expect(app.store.undo()).toBe(true);
    expect(app.getState().tasks.find(t => t.id === 't1').status).toBe('Open');

    app.handleAction({ dataset: { action: 'resolveTicket', id: 'tk1' } });
    expect(app.getState().tickets.find(tk => tk.id === 'tk1').status).toBe('Resolved');

    app.handleAction({ dataset: { action: 'moveDealStage', id: 'd1', stage: 'Won' } });
    expect(app.getState().deals.find(d => d.id === 'd1').stage).toBe('Won');
    expect(root.querySelector('#drawerBody').innerHTML).toContain('Vanguard Fleet Suite');

    app.handleAction({ dataset: { action: 'inspectContact', id: 'c1' } });
    expect(root.querySelector('#drawerBody').innerHTML).toContain('Asha Rao');

    app.handleAction({ dataset: { action: 'previewQuote', id: 'q1' } });
    expect(root.querySelector('#modalBody').innerHTML).toContain('Print Proposal');

    keyListeners.forEach(fn => fn({ key: 'k', ctrlKey: true, preventDefault: () => {} }));
    expect(root.querySelector('#palette').classList.contains('show')).toBe(true);
    keyListeners.forEach(fn => fn({ key: 'Escape' }));
    expect(root.querySelector('#palette').classList.contains('show')).toBe(false);

    app.handleAction({ dataset: { action: 'toggleTheme' } });
    expect(app.getState().settings.theme).toBe('dark');
    app.destroy();
  });
});
