import { mountSimulation } from '../labs/index.js';
import { withLessonSimulation } from './lesson-simulation-runtime.js';

export { lessonSimulationStyles } from './lesson-simulation-runtime.js';

export function mountLessonSimulation(host, type, chapterId) {
  return withLessonSimulation(mountSimulation, host, type, chapterId);
}
