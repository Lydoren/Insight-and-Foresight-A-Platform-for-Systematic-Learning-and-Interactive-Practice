import { transferCatalogMarkup, handleTransferFilter } from '../components/transfer-catalog.js';
import { normalizeTransfers } from '../core/transfer-state.js';
import { readStoredLearningRecord } from '../core/learning-storage-record.js';

export function prepareTransferEntry(segments) {
  if (segments.length !== 1 || segments[0] !== 'transfer') return null;
  const transfers = normalizeTransfers(readStoredLearningRecord()?.transfers);
  return {
    section: 'computer',
    title: '迁移训练',
    html: transferCatalogMarkup(transfers),
    mount(main, { decorate } = {}) {
      const controller = new AbortController();
      main.addEventListener('click', event => {
        const control = event.target.closest('.tr-catalog [data-action]');
        if (!control) return;
        const { action, value } = control.dataset;
        handleTransferFilter(action, control, () => {
          main.innerHTML = transferCatalogMarkup(transfers);
          decorate?.();
          const selector = action === 'transfer-subject'
            ? value === 'all' ? '.tr-filters' : '.tr-group [data-action="transfer-subject"]'
            : '[data-action="transfer-filter"][aria-pressed="true"]';
          const destination = main.querySelector(selector);
          if (!destination) return;
          const focus = destination.matches('button') ? destination : destination.querySelector('[aria-pressed="true"]');
          focus?.focus({ preventScroll: true });
          destination.scrollIntoView({ block: 'nearest' });
        });
      }, { signal: controller.signal });
      return () => controller.abort();
    },
  };
}
