import { mountSqlWorkbench } from '../labs/sql-workbench-ui.js';
import { mountSwitchLearning } from '../labs/switch-learning-ui.js';
import { mountTerminalFiles } from '../labs/terminal-files-ui.js';
import { mountStudyMinutes } from '../labs/study-minutes-ui.js';
import { withLessonSimulation } from './lesson-simulation-runtime.js';

export { lessonSimulationStyles } from './lesson-simulation-runtime.js';

const simulations = {
  sqlWorkbench: mountSqlWorkbench,
  switchLearning: mountSwitchLearning,
  terminalFiles: mountTerminalFiles,
  studyMinutes: mountStudyMinutes,
};

export function mountLessonSimulation(host, type, chapterId) {
  return withLessonSimulation((host, type, options) => simulations[type](host, options), host, type, chapterId);
}
