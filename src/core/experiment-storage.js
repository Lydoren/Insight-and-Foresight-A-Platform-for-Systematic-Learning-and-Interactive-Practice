import { updateStoredLearningRecord } from './learning-storage-record.js';

export function appendStoredExperiment(record) {
  return updateStoredLearningRecord(state => {
    if (Object.hasOwn(state, 'experiments') && !Array.isArray(state.experiments)) return false;
    const entry = { ...record, at: new Date().toISOString() };
    state.experiments = [...(state.experiments ?? []), entry];
  });
}
