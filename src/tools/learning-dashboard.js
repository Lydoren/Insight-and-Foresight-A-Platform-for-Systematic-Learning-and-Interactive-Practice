import { courses, questions } from '../content/index.js';
import { computerGraphCourses, computerModuleById, computerModules } from '../content/computer-roadmap.js';
import { isISOString } from '../core/storage.js';
import { codingLanguages } from './coding-workspace.js';
import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { goalRouteProgress } from './goal-route-progress.js';
import { localDate, planStatistics, selectPlans } from './planning.js';
import { reviewQueue } from './review.js';

const knownLessons = new Map(courses.flatMap(course => course.chapters.map(chapter => {
  const key = course.id + '/' + chapter.id;
  return [key, { key, title: chapter.title, courseTitle: course.title, href: '#/learn/' + key }];
})));
const lessonByQuestion = new Map(questions.map(question => [question.id, question.courseId + '/' + question.chapterId]));
const coursesById = new Map(courses.map(course => [course.id, course]));
const studyCoursesById = new Map(computerGraphCourses.map(course => [course.id, course]));
const owningModule = new Map(computerModules.flatMap(module => module.courseIds.map(courseId => [courseId, module])));
const appliedModules = new Set(['embedded', 'development', 'deployment', 'engineering', 'graphics', 'ai', 'security', 'research']);
const supportingModules = new Set(['data-engineering', 'scientific-computing']);
const progressGroups = [
  { id: 'core', label: '计算机核心课程', href: '#/computer' },
  { id: 'support', label: '数学与数据基础', href: '#/computer/discrete' },
  { id: 'projects', label: '软硬件与独立项目', href: '#/computer/engineering' },
];

function groupOf(course) {
  const module = owningModule.get(course.id);
  if (course.subject === 'math' || course.subject === 'data' || supportingModules.has(module?.id)) return 'support';
  if (course.subject === 'physics' || appliedModules.has(module?.id) || module?.category === '工程实践') return 'projects';
  return 'core';
}

const groupByLesson = new Map(computerGraphCourses.flatMap(course => {
  const group = groupOf(course);
  return course.chapters.map(chapter => [course.id + '/' + chapter.id, group]);
}));

function lastLessonKey(lastLesson) {
  if (typeof lastLesson === 'string') return lastLesson;
  return typeof lastLesson?.courseId === 'string' && typeof lastLesson?.chapterId === 'string'
    ? lastLesson.courseId + '/' + lastLesson.chapterId : '';
}

export function learningResume(state) {
  const active = knownLessons.get(lastLessonKey(state.lastLesson));
  const foundation = computerModuleById.get('foundations')?.start;
  const current = active || knownLessons.get(lastLessonKey(foundation));
  const [courseId] = current.key.split('/');
  const course = studyCoursesById.get(courseId) || coursesById.get(courseId);
  const completed = new Set(state.completed || []);
  const chapters = course.chapters.map(chapter => courseId + '/' + chapter.id);
  const currentIndex = chapters.indexOf(current.key);
  // A retained old link can point to a chapter outside the active outline.
  const outline = currentIndex < 0 ? coursesById.get(courseId).chapters.map(chapter => courseId + '/' + chapter.id) : chapters;
  const index = outline.indexOf(current.key);
  const next = completed.has(current.key)
    ? [...outline.slice(index + 1), ...outline.slice(0, index)].find(key => !completed.has(key))
    : null;
  const done = outline.filter(key => completed.has(key)).length;
  const lesson = knownLessons.get(next) || current;
  return { ...lesson, done, total: outline.length, isFallback: !active, isNext: Boolean(next), isReview: done === outline.length };
}

function activeGoal(state) {
  const path = computerLearningPaths.find(item => item.id === state.goalPath);
  if (!path) return null;
  const { completed, total, nextStepId } = goalRouteProgress(path, state);
  const step = path.steps.find(item => item.id === nextStepId);
  return {
    title: path.title, href: '#/computer/path/' + path.id, completed, total,
    next: step && (step.title || computerModuleById.get(step.id)?.title),
  };
}

function exactTimestamp(value) {
  if (isISOString(value) || (typeof value === 'number' && Number.isFinite(value) && value >= 0
    && Number.isFinite(new Date(value).getTime()))) return new Date(value).toISOString();
  return null;
}

function recentLearning(state, limit) {
  const latest = new Map(), untimed = [];
  const lastKey = lastLessonKey(state.lastLesson);
  const addDated = (key, activity, value) => {
    const at = exactTimestamp(value), lesson = knownLessons.get(key);
    if (!lesson || !at) return;
    const previous = latest.get(key);
    if (!previous || Date.parse(at) > Date.parse(previous.at)) latest.set(key, { ...lesson, activity, at });
  };
  const visits = Array.isArray(state.lessonVisits) ? state.lessonVisits : [];
  for (const visit of visits) addDated(visit?.key, '阅读', visit?.at);
  const hasDatedLastVisit = latest.has(lastKey);
  for (const [id, answer] of Object.entries(state.answers || {})) {
    addDated(lessonByQuestion.get(id), '练习', answer?.at);
  }
  for (const [key, record] of Object.entries(state.reviews || {})) addDated(key, '复习', record?.reviewedAt);

  // The original lastLesson and completed fields never stored dates.
  const untimedLast = knownLessons.get(lastKey);
  if (untimedLast && !hasDatedLastVisit) {
    untimed.push({ ...untimedLast, activity: '上次阅读', at: null });
    latest.delete(lastKey);
  }
  const dated = [...latest.values()].sort((left, right) => Date.parse(right.at) - Date.parse(left.at));
  const seen = new Set([...untimed, ...dated].map(item => item.key));
  for (const key of [...(state.completed || [])].reverse()) {
    const lesson = knownLessons.get(key);
    if (!lesson || seen.has(key)) continue;
    untimed.push({ ...lesson, activity: '已完成', at: null });
    seen.add(key);
  }
  const [first] = untimed;
  const recent = first?.activity === '上次阅读' ? [first, ...dated, ...untimed.slice(1)] : [...dated, ...untimed];
  return recent.slice(0, limit);
}

function progressOf(state) {
  const completed = new Set(state.completed || []);
  const summaries = Object.fromEntries(progressGroups.map(item => [item.id, { ...item, done: 0, total: 0 }]));
  for (const [key, group] of groupByLesson) {
    summaries[group].total += 1;
    if (completed.has(key)) summaries[group].done += 1;
  }
  return Object.values(summaries);
}

const safeCount = value => Number.isInteger(value) && value > 0 ? value : 0;

// Combine current records, without writing, ranking untimed drafts, or guessing dates for earlier activity.
export function learningDashboard(state, { today = localDate(), coding = {}, recentLimit = 5 } = {}) {
  return {
    resume: learningResume(state),
    goal: activeGoal(state),
    recent: recentLearning(state, recentLimit),
    progress: progressOf(state),
    review: {
      wrong: Object.entries(state.answers || {}).filter(([id, answer]) => lessonByQuestion.has(id) && answer?.correct === false).length,
      due: reviewQueue(courses, questions, state, today).filter(entry => entry.due).length,
      href: '#/review',
    },
    plan: {
      today,
      stats: planStatistics(state.plan, today),
      items: selectPlans(state.plan, { when: today, status: 'open', today }),
    },
    coding: {
      href: '#/code',
      languages: Object.entries(codingLanguages).map(([id, label]) => ({
        id, label, completed: safeCount(coding?.[id]?.completed), drafts: safeCount(coding?.[id]?.drafts),
      })),
    },
  };
}
