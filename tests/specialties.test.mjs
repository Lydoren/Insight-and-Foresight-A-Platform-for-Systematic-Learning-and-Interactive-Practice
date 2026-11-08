import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { specialties } from '../src/content/specialties.js';
import { courses } from '../src/content/index.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

test('four specialties each have four sequential stages, twelve lessons and twenty-four questions', () => {
  assert.deepEqual(Object.keys(specialties), ['math', 'cs', 'physics', 'data']);
  const available = new Set(courses.map(course => course.id));
  const questionIds = new Set();
  for (const [subject, series] of Object.entries(specialties)) {
    assert.equal(series.stages.length, 4, subject);
    assert.equal(new Set(series.stages.map(stage => stage.id)).size, 4, subject);
    assert.ok(series.title && series.subtitle && series.outcome, subject);
    const ids = new Set();
    for (const stage of series.stages) {
      assert.ok(stage.foundation.length > 0 && stage.bridge.trim(), stage.id);
      assert.ok(stage.foundation.every(id => available.has(id)), stage.id);
      assert.equal(stage.lessons.length, 3, stage.id);
      for (const lesson of stage.lessons) {
        assert.match(lesson.id, /^[a-z0-9-]+$/u);
        assert.ok(!ids.has(lesson.id), lesson.id);
        ids.add(lesson.id);
        assert.ok(lesson.intro && lesson.steps.length >= 3 && lesson.boundary, lesson.id);
        assert.ok(lesson.example.input && lesson.example.process && lesson.example.result, lesson.id);
        assert.equal(lesson.questions.length, 2, lesson.id);
        for (const question of lesson.questions) {
          assert.ok(!questionIds.has(question.id), question.id);
          questionIds.add(question.id);
          assert.ok(question.prompt && question.explanation, question.id);
          assert.equal(question.options.length, 4, question.id);
          assert.equal(new Set(question.options).size, 4, question.id);
          assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4, question.id);
        }
      }
    }
  }
  assert.equal(questionIds.size, 96);
});

test('all twelve algorithm lessons provide runnable examples and two or more coding checks', () => {
  const lessons = specialties.cs.stages.flatMap(stage => stage.lessons);
  assert.deepEqual(lessons.map(lesson => lesson.id), [
    'linear-scan', 'prefix-sum', 'lower-bound', 'hash-count', 'stack-brackets', 'breadth-first',
    'merge-sort', 'interval-scheduling', 'knapsack', 'topological-sort', 'dijkstra', 'kruskal',
  ]);
  const independentlyChecked = [
    '-2', '6', '1', '3', '0', '3', '1 2 2 5 7 9', '1-4 5-7 8-9', '7', '0 1 3 2 4', '0 5 3 6 INF', '13',
  ];
  for (const [index, lesson] of lessons.entries()) {
    const { code, challenge } = lesson;
    assert.ok(code.python.includes('print('), lesson.id);
    assert.ok(code.cpp.includes('int main('), lesson.id);
    assert.ok(challenge.prompt && challenge.checks.length >= 2, lesson.id);
    assert.ok(challenge.checks.every(({ input, output }) => input && output), lesson.id);
    const output = [];
    vm.runInNewContext(code.javascript, { console: { log: (...items) => output.push(items.join(' ')) } }, { timeout: 1000 });
    assert.equal(code.expected, independentlyChecked[index], lesson.id);
    assert.equal(output.join('\n').trim(), code.expected, lesson.id);
  }
});

test('specialty lessons are searchable without exposing answer explanations in result excerpts', () => {
  const index = buildSearchIndex({ courses: [], knowledge: [], questions: [], projects: [], labs: {}, specialties });
  assert.equal(index.length, 48);
  for (const [subject, series] of Object.entries(specialties)) {
    for (const stage of series.stages) {
      for (const lesson of stage.lessons) {
        const row = searchIndex(index, lesson.title, 'specialties').find(item => item.id === subject + '/' + lesson.id);
        assert.equal(row?.href, '#/specialty/' + subject + '/' + lesson.id);
        assert.equal(row?.text, stage.title + ' ' + lesson.intro);
      }
    }
  }
});
