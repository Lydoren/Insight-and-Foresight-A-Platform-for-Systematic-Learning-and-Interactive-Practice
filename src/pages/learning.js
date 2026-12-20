import { state, view, courseBy, learnHref, persist, missing } from '../core/context.js';
import { recordLessonVisit } from '../core/storage.js';
import { courseAssignmentSection } from '../components/course-assignment.js';
import { resolveLessonModel } from '../content/lesson-model.js';
import { renderProgramming } from './lesson-programming.js';
import { renderDataPractice } from './lesson-data-practice.js';
import { renderIntro } from './lesson-intro.js';
import { renderLesson } from './lesson-view.js';

export { revealActiveLessonChapter } from './lesson-view.js';

export function lesson(courseId, chapterId, { recordVisit = false, goalReturn = null } = {}) {
  const model = resolveLessonModel(courseId, chapterId);
  if (!model) {
    const course = courseBy(courseId);
    return course?.chapters.length && chapterId ? missing(learnHref(course.id),'查看课程目录') : missing();
  }
  state.lastLesson = model.key;
  if (recordVisit) recordLessonVisit(state, model.key);
  persist();
  const assignmentHtml = model.hasAssignment ? courseAssignmentSection(model.course.id, model.chapter.id, state.worksheets) : '';
  const renderExercise = model.course.id==='cs-programming' ? renderProgramming
    : model.course.id==='cs-data' ? renderDataPractice : renderIntro;
  const introHtml = renderExercise(model,state,goalReturn);
  return renderLesson(model, { state, view, goalReturn, assignmentHtml, introHtml });
}
