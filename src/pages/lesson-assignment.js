import { courseAssignmentSection } from '../components/course-assignment.js';
import { createWorkbookController } from '../components/workbook-controller.js';
import { normalizeWorksheets } from '../tools/assignment-workbook.js';
import { updateStoredLearningRecord } from '../core/learning-storage-record.js';
import { downloadText } from '../core/download.js';
import { notify } from '../core/notify.js';

// Keep unsaved steps across lesson changes, even when local storage is unavailable.
const pendingSteps = new Map();

function saveStep(state, key) {
  pendingSteps.set(key, state.worksheets[key]);
  const saved = updateStoredLearningRecord(record => {
    const worksheets = normalizeWorksheets(record.worksheets);
    for (const [pendingKey, entry] of pendingSteps) worksheets[pendingKey] = entry;
    record.worksheets = worksheets;
    state.worksheets = worksheets;
  });
  if (saved) pendingSteps.clear();
  return saved;
}

export function createLessonAssignment(model, record) {
  const state = { worksheets: { ...normalizeWorksheets(record?.worksheets), ...Object.fromEntries(pendingSteps) } };
  return {
    html: () => courseAssignmentSection(model.course.id, model.chapter.id, state.worksheets),
    mount(main, render, listeners) {
      const workbook = createWorkbookController({
        state, main, render, notify, downloadText, saveState: saveStep,
        initialStatus: pendingSteps.size ? 'failed' : '',
      });
      workbook.showWorkbookSaveStatus();
      const input = event => {
        if (!event.isComposing) workbook.handleWorkbookInput(event);
      };
      main.addEventListener('input', input, listeners);
      main.addEventListener('compositionend', input, listeners);
      main.addEventListener('change', workbook.handleWorkbookInput, listeners);
      main.addEventListener('submit', workbook.handleWorkbookSubmit, listeners);
      return workbook;
    },
  };
}
