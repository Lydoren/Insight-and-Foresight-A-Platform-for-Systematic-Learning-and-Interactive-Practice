import { courses } from '../src/content/index.js';
import { lessonEntryCourseIds } from '../src/content/lesson-entry-index.js';
import { resolveLessonModel } from '../src/content/lesson-model.js';
import { assignmentsForLesson } from '../src/content/course-assignments.js';

function runtimeLesson(courseId, chapterId) {
  const model = resolveLessonModel(courseId, chapterId);
  if (model?.hasNavigation) return model;
  if (!model?.hasAssignment) return null;

  // The measurement report's last step lives in an archived course. Route its
  // exercises and related knowledge through the preceding in-scope lesson.
  const [{ assignment, index }] = assignmentsForLesson(model.key);
  const previous = assignment.steps[index - 1];
  const source = previous && resolveLessonModel(previous.courseId, previous.chapterId);
  if (!source?.hasNavigation) throw new Error('Missing curriculum anchor for ' + model.key);
  const { moduleHref, moduleTitle, routeHref, concepts, prerequisites, actions, practiceHref } = source;
  return {
    ...model, course: { ...model.course, title: assignment.title },
    chapters: [{ id: chapterId, title: model.chapter.title }], index: 0,
    hasNavigation: true, nextCourse: null, studies: [],
    moduleHref, moduleTitle, routeHref, concepts, prerequisites, actions, practiceHref,
  };
}

export function lessonRuntimeData() {
  const available = new Set(lessonEntryCourseIds);
  return Object.fromEntries(courses.filter(course => available.has(course.id)).flatMap(course => {
    const models = course.chapters.map(chapter => runtimeLesson(course.id, chapter.id)).filter(Boolean);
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
      defaultChapter: Object.hasOwn(chapters, course.chapters[0]?.id) ? course.chapters[0].id : undefined,
      course: models[0].course,
      outlines,
      chapters,
    }]];
  }));
}
