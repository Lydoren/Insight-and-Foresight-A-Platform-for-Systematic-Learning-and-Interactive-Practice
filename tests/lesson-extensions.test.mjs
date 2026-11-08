import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courses } from '../src/content/index.js';
import { learningSystems } from '../src/content/course-system.js';
import { lessonExtensions, extensionForLesson, extensionForStage } from '../src/content/lesson-extensions.js';
import { walkthroughs } from '../src/content/walkthroughs.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

test('all existing curriculum stages have a unique worked extension on a real chapter', () => {
  const expected = Object.entries(learningSystems).flatMap(([id, system]) =>
    system.stages.map(stage => id + '/' + stage.id));
  assert.equal(lessonExtensions.length, expected.length);
  assert.deepEqual(new Set(lessonExtensions.map(unit => unit.subject + '/' + unit.stage)), new Set(expected));
  const lessons = new Set();
  for (const unit of lessonExtensions) {
    const key = unit.courseId + '/' + unit.chapterId;
    assert.ok(!lessons.has(key), key);
    lessons.add(key);
    const stage = learningSystems[unit.subject].stages.find(item => item.id === unit.stage);
    assert.ok(stage.courseIds.includes(unit.courseId), key);
    assert.ok(courses.find(course => course.id === unit.courseId)?.chapters.some(chapter => chapter.id === unit.chapterId), key);
    assert.equal(extensionForStage(unit.subject, unit.stage), unit);
    assert.equal(extensionForLesson(key), unit);
    assert.ok(unit.steps.length >= 3 && unit.check.prompt && unit.check.answer && unit.boundary, key);
    if (unit.walkthrough) assert.ok(walkthroughs[unit.subject].some(item => item.id === unit.walkthrough), key);
  }
});

test('search links to new cases and advanced lessons using descriptions without reference answers', () => {
  const index = buildSearchIndex({ courses: [], knowledge: [], questions: [], projects: [], labs: {}, walkthroughs, lessonExtensions });
  assert.equal(index.length, 24);
  for (const unit of lessonExtensions) {
    const href = '#/learn/' + unit.courseId + '/' + unit.chapterId;
    const row = searchIndex(index, unit.title, 'chapters').find(item => item.href === href);
    assert.equal(row?.text, unit.intro);
  }
  for (const [subject, cases] of Object.entries(walkthroughs)) {
    for (const item of cases) {
      const row = searchIndex(index, item.title, 'walkthroughs').find(result => result.id === item.id);
      assert.equal(row?.href, '#/walkthrough/' + subject + '/' + item.id);
      assert.equal(row?.text, item.intro);
    }
  }
});
