import { computerGraphCourses, computerGraphEdges, computerGraphNodes } from '../content/computer-roadmap.js';
import { questions } from '../content/index.js';
import { LEARNING_STORAGE_KEY } from './learning-storage-key.js';
import { knowledgeStatus, readLearningProgress } from './learning-progress.js';

export { esc, icon, link, button, pills, search } from '../components/ui.js';
export { getSubject, isSubjectId } from './subjects.js';
export { view } from './view-state.js';
export { current } from './route-segments.js';
export { computerGraphCourses as courses, computerGraphEdges as edges };

function loadProgress() {
  try {
    return readLearningProgress(JSON.parse(globalThis.localStorage.getItem(LEARNING_STORAGE_KEY)));
  } catch {
    return readLearningProgress(null);
  }
}

const coursesById = new Map(computerGraphCourses.map(course => [course.id, course]));
const nodesById = new Map(computerGraphNodes.map(node => [node.id, node]));
const questionConcepts = new Map(questions.map(({id,concept}) => [id,concept]));
export const state = loadProgress();

// The lightweight route bundle is reused after completing a lesson.
export function refreshGraphProgress() {
  Object.assign(state,loadProgress());
}
export const courseBy = id => coursesById.get(id);
export const nodeBy = id => nodesById.get(id);
export const learnHref = (courseId, chapterId) => '#/learn/'+courseId+'/'+(chapterId || courseBy(courseId)?.chapters[0]?.id || '');
export const knowledgeState = node => knowledgeStatus(state, questionConcepts, node);
