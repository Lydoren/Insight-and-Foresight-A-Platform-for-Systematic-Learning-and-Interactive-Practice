import { courses } from '../src/content/index.js';
import { computerCurriculumCourseIds } from '../src/content/computer-roadmap.js';
import { resolveLessonModel } from '../src/content/lesson-model.js';

export function lessonRuntimeData() {
  return Object.fromEntries(courses.filter(course => computerCurriculumCourseIds.has(course.id)).flatMap(course => {
    const models = course.chapters.map(chapter => resolveLessonModel(course.id, chapter.id))
      .filter(model => model?.hasNavigation && !model.hasAssignment);
    if (!models.length) return [];
    const outlines = [];
    const outlineKeys = new Map();
    const chapters = Object.fromEntries(models.map(({ course: ignored, chapters: outline, ...model }) => {
      const outlineKey = JSON.stringify(outline);
      if (!outlineKeys.has(outlineKey)) {
        outlineKeys.set(outlineKey, outlines.length);
        outlines.push(outline);
      }
      return [model.chapter.id, {...model, outline: outlineKeys.get(outlineKey)}];
    }));
    return [[course.id, {
      defaultChapter: course.chapters[0]?.id,
      course: models[0].course,
      outlines,
      chapters,
    }]];
  }));
}
