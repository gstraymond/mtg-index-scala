// Generic modal overlay used by the card-detail and help dialogs.

let overlay = null;
let onCloseCb = null;

function onKey(e) {
  if (e.key === 'Escape') closeModal();
}

export function openModal(node, onClose) {
  closeModal();
  onCloseCb = onClose || null;

  overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  const panel = document.createElement('div');
  panel.className = 'modal-panel';
  panel.appendChild(node);
  overlay.appendChild(panel);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(overlay);
  document.body.classList.add('modal-open');
}

export function closeModal() {
  if (!overlay) return;
  document.removeEventListener('keydown', onKey);
  overlay.remove();
  overlay = null;
  document.body.classList.remove('modal-open');
  const cb = onCloseCb;
  onCloseCb = null;
  if (cb) cb();
}

export function isModalOpen() {
  return !!overlay;
}
