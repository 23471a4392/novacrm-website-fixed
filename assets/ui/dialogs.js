/** NovaCRM Non-Blocking Toast Queue & Accessible Confirmation Dialog */
import { escapeHtml } from '../utils/security.js';

export function createToastManager(toastEl, { durationMs = 2500 } = {}) {
  let timer = null;

  function show(message, tone = 'info') {
    if (!toastEl) return;
    toastEl.textContent = String(message || '');
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    toastEl.dataset.tone = tone;
    toastEl.classList.add('show');
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, durationMs);
  }

  return { show };
}

export function renderConfirmMarkup({ title = 'Confirm Action', message = 'Are you sure?', confirmLabel = 'Confirm', danger = true } = {}) {
  return `<h2>${escapeHtml(title)}</h2>
    <p>${escapeHtml(message)}</p>
    <div class="modal-foot">
      <button type="button" class="btn" data-confirm-cancel="true">Cancel</button>
      <button type="button" class="btn ${danger ? 'danger' : 'primary'}" data-confirm-ok="true">${escapeHtml(confirmLabel)}</button>
    </div>`;
}

export function openConfirmDialog(overlayMgr, modalBody, options = {}) {
  return new Promise(resolve => {
    const html = renderConfirmMarkup(options);
    overlayMgr.openModal(html);

    const cleanup = result => {
      overlayMgr.closeModal();
      resolve(result);
    };

    const okBtn = modalBody?.querySelector?.('[data-confirm-ok]');
    const cancelBtn = modalBody?.querySelector?.('[data-confirm-cancel]');
    if (okBtn) okBtn.onclick = () => cleanup(true);
    if (cancelBtn) cancelBtn.onclick = () => cleanup(false);
  });
}
