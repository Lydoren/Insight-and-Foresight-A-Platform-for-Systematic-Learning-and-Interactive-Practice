import { courses } from '../content/index.js';
import { normalizeGoalPath, normalizeGoalRouteProgress, setGoalStep } from '../tools/goal-route-progress.js';
import { isIdentifier, isLessonKey, isRecord, stringList } from './learning-progress.js';
import { readStoredLearningRecord, updateStoredLearningRecord } from './learning-storage-record.js';

export { esc, icon, link, missing } from '../components/ui.js';
export { view } from './view-state.js';
export { courses };

const coursesById = new Map(courses.map(course => [course.id, course]));
export const learnHref = (courseId, chapterId) =>
  '#/learn/'+courseId+'/'+(chapterId || coursesById.get(courseId)?.chapters[0]?.id || '');

export const state = { completed: [], lastLesson: null, goalPath: null, goalRouteProgress: {} };
let pendingPath = null;
const pendingSteps = new Map();

function goalProgress(record) {
  const progress = {
    goalPath: pendingPath ?? normalizeGoalPath(record.goalPath),
    goalRouteProgress: normalizeGoalRouteProgress(record.goalRouteProgress),
  };
  for (const { pathId, stepId, checked } of pendingSteps.values()) {
    progress.goalRouteProgress = setGoalStep(progress, pathId, stepId, checked);
  }
  return progress;
}

export function refreshCurriculumProgress() {
  const record = readStoredLearningRecord();
  if (!record) return;
  const lesson = record.lastLesson;
  const lastLesson = isLessonKey(lesson) ? lesson
    : isRecord(lesson) && isIdentifier(lesson.courseId) && isIdentifier(lesson.chapterId)
      ? { courseId: lesson.courseId, chapterId: lesson.chapterId } : null;
  Object.assign(state, { completed: stringList(record.completed, isLessonKey), lastLesson }, goalProgress(record));
}

export function saveState(next, change) {
  const pathId = normalizeGoalPath(change?.pathId);
  if (!pathId) return false;
  pendingPath = pathId;
  if (change.stepId) pendingSteps.set(pathId+'/'+change.stepId, change);

  let latest;
  const saved = updateStoredLearningRecord(record => {
    latest = goalProgress(record);
    Object.assign(record, latest);
  });
  if (saved) {
    Object.assign(next, latest);
    pendingPath = null;
    pendingSteps.clear();
  }
  return saved;
}
