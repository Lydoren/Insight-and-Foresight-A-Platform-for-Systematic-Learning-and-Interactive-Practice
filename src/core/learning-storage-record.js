import { LEARNING_STORAGE_KEY } from './learning-storage-key.js';
import { isRecord } from './learning-progress.js';

export function readStoredLearningRecord() {
  try {
    const raw = globalThis.localStorage.getItem(LEARNING_STORAGE_KEY);
    const record = raw === null ? { version: 1 } : JSON.parse(raw);
    return isRecord(record) && (record.version === undefined || record.version === 1) ? record : null;
  } catch {
    return null;
  }
}

export function updateStoredLearningRecord(change) {
  try {
    const record = readStoredLearningRecord();
    if (!record || change(record) === false) return false;
    globalThis.localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
