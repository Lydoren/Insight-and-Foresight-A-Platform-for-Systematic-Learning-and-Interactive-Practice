// Public content entry point shared by pages, learning tools and validation.
import * as base from './base.js';
import * as physics from './physics.js';
import * as data from './data.js';
import { expandCurriculum } from './curriculum-extension.js';
import { chapterDepth } from './lesson-depth.js';
import { buildExtraQuestions } from './practice-expansion.js';

const series = [base, physics, data];

export const subjects = [...base.subjects, physics.subject, data.subject].map(subject => subject.id === 'cs'
  ? { ...subject, description: '从编程、算法、数据、网页和系统出发，进一步学习测试、输入校验与数据保护。通过推演、实验和迁移任务把可执行步骤组织成可靠作品。' } : subject);
const expanded = expandCurriculum(series.flatMap(item => item.courses), series.flatMap(item => item.knowledge), series.flatMap(item => item.edges));
export const courses = expanded.courses.map(course => ({ ...course, chapters: course.chapters.map(chapter => ({ ...chapter, depth: chapterDepth(chapter) })) }));
export const knowledge = expanded.knowledge;
export const edges = expanded.edges;
export const questions = [...series.flatMap((item) => item.questions), ...buildExtraQuestions(courses)];
export const projects = series.flatMap((item) => item.projects);
