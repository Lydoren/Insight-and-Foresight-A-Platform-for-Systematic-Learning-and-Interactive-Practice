import { transferTasks } from './transfer.js';
import { getSubject } from '../core/subjects.js';

// Keep the original scoring inputs and scene labels, without the full lessons,
// task narratives, illustrations or data from other subjects.
const { accent, soft } = getSubject('cs').visual;
export const transferCatalogData = {
  accent, soft,
  tasks: transferTasks.filter(task => task.subject === 'cs').map(({ id, choice, scenes }) => ({
    id, choice,
    scenes: scenes.map(({ title, answer, figure }) => ({ title, answer, figure })),
  })),
};
