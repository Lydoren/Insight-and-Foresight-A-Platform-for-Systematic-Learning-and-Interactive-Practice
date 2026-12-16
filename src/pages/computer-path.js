import { courses,learnHref,state } from '../core/context.js';
import { computerChapterIds } from '../content/computer-roadmap.js';
import { mountComputerGraph } from './computer-graph.js';
import { mountComputerRoadmap } from './computer-roadmap.js';
import { latestCodingDraft } from '../tools/coding-workspace.js';
import { computerHomeMarkup } from './computer-home.js';
export { computerGraphPage } from './computer-graph.js';
export { computerRoadmapPage } from './computer-roadmap.js';

export function computerHome() {
  const codingDraft=latestCodingDraft();
  const last=state.lastLesson;
  const [lastCourse,lastChapter] = typeof last === 'string' ? last.split('/') : [last?.courseId, last?.chapterId];
  const resume = computerChapterIds.has(lastChapter)
    && courses.some(course => course.id === lastCourse && course.chapters.some(chapter => chapter.id === lastChapter))
    ? learnHref(lastCourse,lastChapter) : '';
  return computerHomeMarkup({ lessonHref: resume, codingDraft, completed: state.completed });
}

export function mountComputerPath(root) {
  return root.matches('[data-cs-graph]') ? mountComputerGraph(root) : mountComputerRoadmap(root);
}
