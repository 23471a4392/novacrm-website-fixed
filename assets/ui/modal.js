/** NovaCRM Accessible Modal & Slide-Over Detail Drawer Controller */

export function createOverlayManager({ modalBg, modalBody, drawerBg, drawerBody, doc = globalThis.document } = {}) {
  let previousFocus = null;

  function openModal(html) {
    if (!modalBg || !modalBody) return;
    previousFocus = doc?.activeElement || null;
    modalBody.innerHTML = html;
    modalBg.classList.add('show');
    modalBg.setAttribute('aria-hidden', 'false');
    const firstInput = modalBody.querySelector?.('input,select,textarea,button');
    firstInput?.focus?.();
  }

  function closeModal() {
    if (!modalBg) return;
    modalBg.classList.remove('show');
    modalBg.setAttribute('aria-hidden', 'true');
    if (modalBody) modalBody.innerHTML = '';
    previousFocus?.focus?.();
    previousFocus = null;
  }

  function openDrawer(html) {
    if (!drawerBg || !drawerBody) return;
    previousFocus = doc?.activeElement || null;
    drawerBody.innerHTML = html;
    drawerBg.classList.add('show');
    drawerBg.setAttribute('aria-hidden', 'false');
    const closeBtn = drawerBody.querySelector?.('[data-close-drawer],button,input');
    closeBtn?.focus?.();
  }

  function closeDrawer() {
    if (!drawerBg) return;
    drawerBg.classList.remove('show');
    drawerBg.setAttribute('aria-hidden', 'true');
    if (drawerBody) drawerBody.innerHTML = '';
    previousFocus?.focus?.();
    previousFocus = null;
  }

  function closeAll() {
    closeModal();
    closeDrawer();
  }

  function isAnyOpen() {
    return Boolean(modalBg?.classList.contains('show') || drawerBg?.classList.contains('show'));
  }

  return { openModal, closeModal, openDrawer, closeDrawer, closeAll, isAnyOpen };
}
