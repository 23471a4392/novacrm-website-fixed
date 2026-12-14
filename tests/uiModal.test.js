import { describe, it, expect, jest } from '@jest/globals';
import { createOverlayManager } from '../assets/ui/modal.js';

function makeEl() {
  const classes = new Set();
  const attrs = {};
  return {
    innerHTML: '',
    focus: jest.fn(),
    classList: {
      add: c => classes.add(c),
      remove: c => classes.delete(c),
      contains: c => classes.has(c)
    },
    setAttribute: (k, v) => { attrs[k] = v; },
    getAttribute: k => attrs[k],
    querySelector: () => ({ focus: jest.fn() })
  };
}

describe('NovaCRM Overlay Manager', () => {
  it('opens and closes modals and drawers with aria-hidden and focus restoration', () => {
    const trigger = makeEl();
    const modalBg = makeEl();
    const modalBody = makeEl();
    const drawerBg = makeEl();
    const drawerBody = makeEl();

    const mgr = createOverlayManager({
      modalBg,
      modalBody,
      drawerBg,
      drawerBody,
      doc: { activeElement: trigger }
    });

    mgr.openModal('<p>Edit Contact</p>');
    expect(mgr.isAnyOpen()).toBe(true);
    expect(modalBg.getAttribute('aria-hidden')).toBe('false');
    expect(modalBody.innerHTML).toBe('<p>Edit Contact</p>');

    mgr.closeModal();
    expect(mgr.isAnyOpen()).toBe(false);
    expect(trigger.focus).toHaveBeenCalledTimes(1);

    mgr.openDrawer('<div>360 View</div>');
    expect(drawerBg.classList.contains('show')).toBe(true);
    mgr.closeAll();
    expect(mgr.isAnyOpen()).toBe(false);
  });
});
