import assert from 'node:assert/strict';
import { test } from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerGraphCourses } from '../src/content/computer-roadmap.js';
import { courses, questions } from '../src/content/index.js';
import { createDefaultState, normalizeState, recordLessonVisit } from '../src/core/storage.js';
import { readCodingDashboardCounts } from '../src/tools/coding-workspace.js';
import { learningDashboard } from '../src/tools/learning-dashboard.js';

const today = '2026-12-01';
const keyboard = 'cs-computer-use/cs-computer-use-keyboard';
const projection = 'cs-graphics/cs-graphics-projection';

test('resume uses the actual legacy chapter and falls back to the keyboard chapter', () => {
  const state = createDefaultState();
  assert.equal(learningDashboard(state, { today }).resume.href, '#/learn/' + keyboard);
  state.lastLesson = { courseId: 'cs-graphics', chapterId: 'cs-graphics-projection' };
  assert.equal(learningDashboard(state, { today }).resume.href, '#/learn/' + projection);
  assert.equal(learningDashboard(state, { today }).resume.isFallback, false);
  state.lastLesson = 'cs-graphics/removed';
  const fallback = learningDashboard(state, { today }).resume;
  assert.equal(fallback.isFallback, true);
  assert.equal(fallback.href, '#/learn/' + keyboard);
});

test('completed current chapter resumes its next unfinished chapter and keeps real course progress', () => {
  const state = createDefaultState();
  const [first, second, third] = computerGraphCourses.find(course => course.id === 'cs-io-systems').chapters
    .map(chapter => 'cs-io-systems/' + chapter.id);
  state.lastLesson = second;
  state.completed = [second, second, 'unknown/lesson'];
  const { resume } = learningDashboard(state, { today });
  assert.equal(resume.href, '#/learn/' + third);
  assert.deepEqual([resume.done, resume.total, resume.isNext, resume.isReview], [1, 3, true, false]);
  state.completed.push(third);
  assert.equal(learningDashboard(state, { today }).resume.href, '#/learn/' + first);
  state.completed.push(first);
  assert.equal(learningDashboard(state, { today }).resume.isReview, true);
});

test('selected goal continuation reflects checked steps and handles removed goals', () => {
  const state = createDefaultState();
  assert.equal(learningDashboard(state, { today }).goal, null);
  state.goalPath = 'device-io';
  state.goalRouteProgress['device-io'] = ['foundations', 'removed'];
  assert.deepEqual(learningDashboard(state, { today }).goal, {
    title: '追踪设备 I/O 与数据保存', href: '#/computer/path/device-io',
    completed: 1, total: 5, next: '编程基础',
  });
  state.goalPath = 'removed';
  assert.equal(learningDashboard(state, { today }).goal, null);
});

test('recent activity reports known visit, answer and review dates without inventing dates for older progress', () => {
  const [question] = questions;
  const answerChapter = question.courseId + '/' + question.chapterId;
  const state = createDefaultState();
  state.lastLesson = projection;
  state.completed = [keyboard, keyboard, 'made-up/lesson'];
  state.answers[question.id] = { correct: false, at: Date.parse('2026-11-29T15:02:00Z') };
  state.reviews[answerChapter] = { reviewedAt: '2026-11-28T00:00:00Z', dueDate: '2026-12-02' };
  state.reviews[projection] = { reviewedAt: '2026-11-27T00:00:00Z', dueDate: '2026-12-01' };
  state.reviews['cs-graphics/cs-graphics-coordinate-spaces'] = { reviewedAt: '2026-11-30T18:00:00Z', dueDate: '2026-12-02' };
  assert.equal(recordLessonVisit(state, projection, '2026-11-26T15:03:00Z'), true);
  let model = learningDashboard(state, { today });
  assert.deepEqual(model.recent.map(({ key, activity, at }) => [key, activity, at]), [
    ['cs-graphics/cs-graphics-coordinate-spaces', '复习', '2026-11-30T18:00:00.000Z'],
    [answerChapter, '练习', '2026-11-29T15:02:00.000Z'],
    [projection, '复习', '2026-11-27T00:00:00.000Z'],
    [keyboard, '已完成', null],
  ]);
  assert.equal(model.review.wrong, 1);
  assert.equal(model.review.due, 3);

  state.lessonVisits = [];
  model = learningDashboard(state, { today });
  assert.equal(model.recent[0].activity, '上次阅读');
  assert.equal(model.recent[0].at, null);
  assert.equal(model.recent[0].key, projection);
  assert.equal(model.recent.filter(item => item.key === projection).length, 1);
});

test('progress partitions all roadmap chapters and ignores duplicates and irrelevant imports', () => {
  const state = createDefaultState();
  state.completed = [keyboard, projection, keyboard, 'unknown/foreign'];
  const math = computerGraphCourses.find(course => course.subject === 'math');
  state.completed.push(math.id + '/' + math.chapters[0].id);
  const totals = learningDashboard(state, { today }).progress;
  assert.deepEqual(totals.map(group => [group.id, group.done]), [['core', 1], ['support', 1], ['projects', 1]]);
  assert.deepEqual(totals.map(({ label }) => label), ['计算机核心课程', '数学与数据基础', '软硬件与独立项目']);
  const eligible = new Set(computerGraphCourses.flatMap(course => course.chapters.map(chapter => course.id + '/' + chapter.id)));
  assert.equal(totals.reduce((sum, group) => sum + group.total, 0), eligible.size);
  state.completed = [...eligible, projection, keyboard, 'unknown/foreign'];
  assert.ok(learningDashboard(state, { today }).progress.every(group => group.done === group.total));
});

test('plan cards show only open items for the current calendar day and never make up work', () => {
  const state = createDefaultState();
  state.plan = [
    { id: 'open-today', done: false, dueDate: today, text: '完成代码题', minutes: 35 },
    { id: 'done-today', done: true, dueDate: today, text: '已经完成' },
    { id: 'overdue', done: false, dueDate: '2026-11-28', text: '昨天应做' },
    { id: 'undated', done: false, text: '稍后安排' },
  ];
  const { plan } = learningDashboard(state, { today });
  assert.deepEqual(plan.items.map(item => item.id), ['open-today']);
  assert.equal(plan.stats.total, 4);
  assert.equal(plan.stats.overdue, 1);
  assert.equal(plan.stats.weekMinutes, 35);
});

test('code summary counts known language drafts and tests but leaves continuation on the generic workspace', () => {
  const [first, second] = codingExercises;
  const unsupported = codingExercises.find(exercise => exercise.id === 'valid-study-records');
  const input = new Map([
    ['zhiwei:code:v1:' + first.id + ':javascript', first.starters.javascript],
    ['zhiwei:code:v1:' + first.id + ':python', 'def solve(data):\n    return len(data)'],
    ['zhiwei:code:v1:' + second.id + ':javascript', 'function solve(data) { return data.length; }'],
    ['zhiwei:code:v1:' + second.id + ':python', '  '],
    ['zhiwei:code:v1:' + first.id + ':javascript:passed', '1'],
    ['zhiwei:code:v1:' + first.id + ':java', 'public final class Learner {}'],
    ['zhiwei:code:v1:' + second.id + ':cpp', second.starters.cpp],
    ['zhiwei:code:v1:' + unsupported.id + ':c', 'int solve(void) { return 0; }'],
    ['zhiwei:code:v1:' + unsupported.id + ':c:passed', '1'],
    ['zhiwei:code:v1:unknown:javascript:passed', '1'],
  ]);
  const existing = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: key => input.get(key) ?? null } });
  try {
    const coding = readCodingDashboardCounts(codingExercises);
    const model = learningDashboard(createDefaultState(), { today, coding });
    assert.equal(model.coding.href, '#/code');
    assert.deepEqual(model.coding.languages.map(({ id, completed, drafts }) => [id, completed, drafts]),
      [['javascript', 1, 1], ['python', 0, 1], ['java', 0, 1], ['c', 0, 0], ['cpp', 0, 0]]);
  } finally {
    if (existing) Object.defineProperty(globalThis, 'localStorage', existing);
    else delete globalThis.localStorage;
  }
});

test('visit normalization deduplicates valid real timestamps, caps history and tolerates older learner JSON', () => {
  const keys = courses.flatMap(course => course.chapters.map(chapter => course.id + '/' + chapter.id));
  const changes = keys.slice(0, 124).map((key, index) => ({ key, at: new Date(Date.UTC(2026, 10, 26, 0, 0, index)).toISOString() }));
  const known = changes.at(-1).key;
  const newest = '2026-12-02T01:03:00.000Z';
  const retained = normalizeState({ version: 1, lastLesson: keyboard, lessonVisits: [
    ...changes, { key: known, at: newest }, { key: keyboard, at: '2026-11-31T01:00:00Z' }, { key: 'fictitious', at: newest },
  ] });
  assert.equal(retained.lessonVisits.length, 120);
  assert.equal(retained.lessonVisits[0].key, known);
  assert.equal(retained.lessonVisits[0].at, newest);
  assert.equal(new Set(retained.lessonVisits.map(item => item.key)).size, 120);
  assert.equal(recordLessonVisit(retained, keyboard, '2026-12-03T08:00:00+08:00'), true);
  assert.equal(retained.lessonVisits[0].at, '2026-12-03T00:00:00.000Z');
  assert.equal(recordLessonVisit(retained, '', newest), false);
  assert.equal(recordLessonVisit(retained, keyboard, 'fake-date'), false);
  assert.deepEqual(normalizeState({ version: 1, lastLesson: keyboard }).lessonVisits, []);
});
