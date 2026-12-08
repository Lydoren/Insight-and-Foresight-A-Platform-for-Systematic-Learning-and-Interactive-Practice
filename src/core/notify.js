const toastTimerKey = Symbol.for('shiji.toast-timer');

export function notify(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(globalThis[toastTimerKey]);
  globalThis[toastTimerKey] = setTimeout(() => toast.classList.remove('show'), 3500);
}
