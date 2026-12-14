import { describe, it, expect, jest } from '@jest/globals';
import { createToastManager, renderConfirmMarkup, openConfirmDialog } from '../assets/ui/dialogs.js';

describe('NovaCRM Toast & Confirm Dialogs', () => {
  it('shows aria-live toast notifications and escapes confirm dialog HTML', () => {
    const classes = new Set();
    const attrs = {};
    const toastEl = {
      textContent: '',
      dataset: {},
      classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) },
      setAttribute: (k, v) => { attrs[k] = v; }
    };

    jest.useFakeTimers();
    const toast = createToastManager(toastEl, { durationMs: 1000 });
    toast.show('Saved contact', 'success');
    expect(toastEl.classList.contains('show')).toBe(true);
    expect(attrs['aria-live']).toBe('polite');
    jest.advanceTimersByTime(1000);
    expect(toastEl.classList.contains('show')).toBe(false);
    jest.useRealTimers();

    const html = renderConfirmMarkup({ title: '<script>', message: 'Delete record?' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('data-confirm-ok');
  });

  it('resolves confirm dialog promise when user clicks confirm or cancel', async () => {
    const okBtn = { onclick: null };
    const cancelBtn = { onclick: null };
    const modalBody = {
      querySelector: sel => (sel === '[data-confirm-ok]' ? okBtn : cancelBtn)
    };
    const overlayMgr = { openModal: jest.fn(), closeModal: jest.fn() };

    const p1 = openConfirmDialog(overlayMgr, modalBody, { title: 'Delete?' });
    okBtn.onclick();
    await expect(p1).resolves.toBe(true);
    expect(overlayMgr.closeModal).toHaveBeenCalledTimes(1);

    const p2 = openConfirmDialog(overlayMgr, modalBody, { title: 'Reset?' });
    cancelBtn.onclick();
    await expect(p2).resolves.toBe(false);
  });
});
