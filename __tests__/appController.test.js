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

describe('app bootstrap controller', () => {
  const mockDoc = {
    documentElement: { setAttribute: () => {} },
    addEventListener: () => {}
  };

  test('mounts shell, renders initial dashboard route, and supports SPA navigation', () => {
    const root = makeMockElement('div');
    const app = createNovaApp({ rootEl: root, doc: mockDoc, win: {}, probeOnBoot: false, toastDurationMs: 1 });
    expect(root.innerHTML).toContain('NovaCRM');
    expect(root.querySelector('#page').innerHTML).toContain('Executive pipeline');

    app.navigate('quotes');
    expect(root.querySelector('#page').innerHTML).toContain('CPQ Quotes');

    app.navigate('settings');
    expect(root.querySelector('#page').innerHTML).toContain('RBAC Role Capabilities');
    app.destroy();
  });

  test('enforces RBAC read-only restriction for Viewer on create action', () => {
    const root = makeMockElement('div');
    const app = createNovaApp({ rootEl: root, doc: mockDoc, win: {}, probeOnBoot: false, toastDurationMs: 1 });
    app.store.setState(prev => ({ ...prev, settings: { ...prev.settings, role: 'Viewer' } }));
    app.handleAction({ dataset: { action: 'openContact' } });
    expect(root.querySelector('#toast').textContent).toContain('not permitted');
    app.destroy();
  });
});
