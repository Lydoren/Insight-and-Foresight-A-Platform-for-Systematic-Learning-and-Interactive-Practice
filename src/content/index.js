import { appendNewCurriculum, newCurriculumQuestions } from './curriculum-202611.js';
import { orderCourses, courseDependencies } from './course-system.js';
import { appendCoreCurriculum, coreQuestions } from './core-curriculum.js';
// Public content entry point shared by pages, learning tools and validation.
import * as base from './base.js';
import * as physics from './physics.js';
import * as data from './data.js';
import { expandCurriculum } from './curriculum-extension.js';
import { chapterDepth } from './lesson-depth.js';
import { buildExtraQuestions } from './practice-expansion.js';
import { deepenCurriculum } from './curriculum-advanced.js';
import { buildAdvancedQuestions } from './advanced-questions.js';
import { addCourseCases } from './course-cases.js';
import { buildReasoningQuestions } from './reasoning-questions.js';

const series = [base, physics, data];

export const subjects = [...base.subjects, physics.subject, data.subject].map(subject => subject.id === 'cs'
  ? { ...subject, description: '从编程、算法、数据、网页和系统出发，进一步学习测试、输入校验与数据保护。通过推演、实验和迁移任务把可执行步骤组织成可靠作品。' } : subject);
const expanded = expandCurriculum(series.flatMap(item => item.courses), series.flatMap(item => item.knowledge), series.flatMap(item => item.edges));
const deepened = appendNewCurriculum(deepenCurriculum(expanded.courses, expanded.knowledge, expanded.edges));
const completed = appendCoreCurriculum(deepened, courseDependencies);
export const courses = orderCourses(addCourseCases(completed.courses.map(course => ({ ...course, chapters: course.chapters.map(chapter => ({ ...chapter, depth: chapterDepth(chapter) })) }))));
const chapterExperiments = new Map(courses.flatMap(course => course.chapters
  .filter(chapter => chapter.simulation).map(chapter => [chapter.id, chapter.simulation])));
export const knowledge = completed.knowledge.map(node => {
  const experiment = chapterExperiments.get(node.chapterId);
  return experiment && !node.experiment ? { ...node, experiment } : node;
});
export const edges = completed.edges;
const existingQuestions = [...series.flatMap((item) => item.questions), ...buildExtraQuestions(courses)];
export const questions = [...existingQuestions, ...buildAdvancedQuestions(courses, existingQuestions), ...buildReasoningQuestions(courses), ...newCurriculumQuestions(), ...coreQuestions];
export const projects = series.flatMap((item) => item.projects);
