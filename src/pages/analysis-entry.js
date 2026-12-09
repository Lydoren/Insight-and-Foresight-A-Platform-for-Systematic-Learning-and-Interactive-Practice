import { analysisPage, handleAnalysisAction, handleAnalysisChange } from './analysis-workbench.js';
import { updateStoredLearningRecord } from '../core/learning-storage-record.js';
import { capturePage, restorePage } from '../core/navigation.js';

function saveAnalysisRecord(summary) {
  return updateStoredLearningRecord(record => {
    if (!Array.isArray(record.analysisRecords)) record.analysisRecords = [];
    record.analysisRecords.push(summary);
  });
}

export function prepareAnalysisEntry([route]) {
  if (route !== 'analysis') return null;

  return {
    html: analysisPage(),
    mount(main, { decorate }) {
      const controller = new AbortController();
      const { signal } = controller;
      function render() {
        if (signal.aborted) return;
        const snapshot = capturePage();
        main.innerHTML = analysisPage();
        decorate();
        restorePage(snapshot);
      }
      main.addEventListener('click', event => {
        const control = event.target.closest('[data-action]');
        if (control) handleAnalysisAction(control.dataset.action, control, render, saveAnalysisRecord);
      }, { signal });
      main.addEventListener('change', event => handleAnalysisChange(event, render), { signal });
      return () => controller.abort();
    },
  };
}
