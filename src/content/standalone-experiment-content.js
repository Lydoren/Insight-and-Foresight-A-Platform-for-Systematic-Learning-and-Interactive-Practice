import { computerChapterIds } from './computer-roadmap.js';
import { knowledge } from './index.js';
import { labLessons } from '../labs/course-labs.js';

export function getStandaloneExperimentContent(type) {
  const all = labLessons(type);
  const inScope = all.filter(({ chapter }) => computerChapterIds.has(chapter.id));
  const visible = inScope.length ? inScope : all;
  const chapterIds = new Set(all.map(({ chapter }) => chapter.id));
  return {
    chapters: visible.map(({ course, chapter }) => ({
      courseId: course.id, chapterId: chapter.id, title: chapter.title, conceptId: chapter.concepts[0],
    })),
    origins: Object.fromEntries(knowledge.filter(node => chapterIds.has(node.chapterId))
      .map(({ id, courseId, chapterId, label }) => [id, { courseId, chapterId, label }])),
  };
}
