import { codingExercises } from '../src/content/coding-exercises.js';
import { computerChapterIds } from '../src/content/computer-roadmap.js';
import { courses } from '../src/content/index.js';

export function homeResumeData() {
  return {
    lessonKeys: courses.flatMap(course => course.chapters
      .filter(chapter => computerChapterIds.has(chapter.id))
      .map(chapter => course.id + '/' + chapter.id)),
    codingExercises: codingExercises.map(({ id, title, starters }) => ({ id, title, starters })),
  };
}
