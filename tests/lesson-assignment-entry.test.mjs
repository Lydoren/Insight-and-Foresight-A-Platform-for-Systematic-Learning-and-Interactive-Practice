import test from 'node:test';
import assert from 'node:assert/strict';
import { lessonRuntimeData } from '../scripts/lesson-runtime-data.mjs';
import { computerCurriculumCourseIds, computerKnowledgeIds } from '../src/content/computer-roadmap.js';
import { courseAssignments } from '../src/content/course-assignments.js';
import { LEARNING_STORAGE_KEY } from '../src/core/learning-storage-key.js';
import { createLessonAssignment } from '../src/pages/lesson-assignment.js';
import { updateWorksheet } from '../src/tools/assignment-workbook.js';

test('轻量课页包含全部工作簿，目录外的收尾步骤只链接到计算机课程体系', () => {
  const lessons = lessonRuntimeData();
  const linked = new Set();
  for (const assignment of courseAssignments) for (const step of assignment.steps) {
    const course = lessons[step.courseId];
    const model = course?.chapters[step.chapterId];
    assert.ok(model?.hasAssignment, step.chapterId);
    linked.add(model.key);
    const section = createLessonAssignment({ ...model, course: course.course }).html();
    assert.ok(section.includes('data-assignment-id="' + assignment.id + '"'));
    assert.ok(section.includes('data-step-id="' + step.id + '"'));
    if (computerCurriculumCourseIds.has(step.courseId)) continue;
    assert.deepEqual(Object.keys(course.chapters), [step.chapterId]);
    assert.deepEqual(course.outlines[model.outline].map(item => item.id), [step.chapterId]);
    assert.ok(!model.nextCourse);
    assert.equal(course.defaultChapter, undefined);
    assert.ok(model.concepts.length);
    for (const node of [...model.concepts, ...model.prerequisites]) {
      assert.ok(computerKnowledgeIds.has(node.id));
      assert.ok(computerCurriculumCourseIds.has(node.courseId));
    }
    assert.match(model.routeHref, /^#\/computer\//u);
  }
  assert.equal(linked.size, 12);
  for (const course of Object.values(lessons)) for (const model of Object.values(course.chapters)) {
    assert.equal(model.hasAssignment, linked.has(model.key));
  }
});

test('工作簿保留未写入的跨章草稿，恢复写入时合并其他页面的新记录', () => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const [first, second, third] = courseAssignments[0].steps;
  const assignment = courseAssignments[0].id;
  const record = { version: 1, worksheets: {}, notes: { existing: '原笔记' } };
  let writable = false;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem(key) {
      assert.equal(key, LEARNING_STORAGE_KEY);
      return JSON.stringify(record);
    },
    setItem(key, json) {
      if (!writable) throw new Error('storage unavailable');
      assert.equal(key, LEARNING_STORAGE_KEY);
      Object.assign(record, JSON.parse(json));
    },
  } });
  function lesson(step) {
    const page = createLessonAssignment({ course: { id: step.courseId }, chapter: { id: step.chapterId } }, record);
    const events = {};
    const status = { dataset: {} };
    const main = {
      querySelectorAll: () => [status],
      addEventListener(type, callback) { events[type] = callback; },
    };
    page.mount(main, () => {}, {});
    const form = {
      dataset: { assignmentId: assignment, stepId: step.id },
      querySelector: () => ({}),
      querySelectorAll: selector => selector === '[data-workbook-field]' ? [field] : [],
    };
    const field = { dataset: { workbookField: 'evidence' }, closest: () => form };
    return { page, events, status, field };
  }
  try {
    const a = lesson(first);
    a.field.value = '还在输入';
    a.events.input({ target: a.field, isComposing: true });
    assert.equal(a.status.dataset.status, '');
    a.field.value = '已完成第一步';
    a.events.compositionend({ target: a.field });
    assert.equal(a.status.dataset.status, 'failed');
    assert.deepEqual(record.worksheets, {});
    const b = lesson(second);
    assert.equal(b.status.dataset.status, 'failed');
    assert.match(b.page.html(), /已完成第一步/);
    writable = true;
    record.notes.other = '新笔记';
    record.worksheets = updateWorksheet(record.worksheets, assignment, third.id, 'evidence', '另一页的草稿');
    b.field.value = '第二步依据';
    b.events.input({ target: b.field });
    assert.equal(b.status.dataset.status, 'saved');
    assert.equal(record.worksheets[assignment + '/' + first.id].evidence, '已完成第一步');
    assert.equal(record.worksheets[assignment + '/' + second.id].evidence, '第二步依据');
    assert.equal(record.worksheets[assignment + '/' + third.id].evidence, '另一页的草稿');
    assert.deepEqual(record.notes, { existing: '原笔记', other: '新笔记' });
    assert.match(lesson(second).page.html(), /第二步依据/);
  } finally {
    if (before) Object.defineProperty(globalThis, 'localStorage', before);
    else delete globalThis.localStorage;
  }
});
