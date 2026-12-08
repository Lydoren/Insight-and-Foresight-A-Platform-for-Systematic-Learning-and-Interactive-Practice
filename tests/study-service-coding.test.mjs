import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeNativeCaseInput } from '../assets/native-coding/native-case.mjs';
import { studyServiceCodingExercises } from '../src/content/coding-study-service.js';
import { studyServicePractice, studyServicePracticeProgress } from '../src/tools/coding-practice-path.js';
import { markCodingComplete } from '../src/tools/coding-workspace.js';
import { studyServiceQueryComparison } from '../src/tools/study-service-acceptance.js';

test('搜索题与真实项目验收共用查询词、输出字段和固定样本', () => {
  const exercise = studyServiceCodingExercises[0];
  for (const item of exercise.cases.slice(0, 4)) {
    const { before, expected } = studyServiceQueryComparison(item.input.query);
    assert.deepEqual(item.input.records, before.records);
    assert.deepEqual(item.expected, expected, item.label);
  }
});

test('三步练习的浏览器和本机判题使用相同 JSON，复核边界用例', () => {
  for (const exercise of studyServiceCodingExercises) {
    for (const item of exercise.cases) {
      assert.deepEqual(JSON.parse(encodeNativeCaseInput(exercise.id, item.input)), item.input, item.label);
    }
  }
  assert.equal(encodeNativeCaseInput('study-service-query', { records: [], query: 0 }), null);
  assert.equal(encodeNativeCaseInput('study-service-retry', { requests: [{ key: '', task: '', minutes: 10 }] }), null);
  assert.equal(encodeNativeCaseInput('study-service-release', {
    version: 'v2', checks: [{ name: 'list', status: 200 }, { name: 'list', status: 201 }], observations: [],
  }), null);
});

test('实战进度跨语言读取，通过全部测试才登记下一步', () => {
  const ids = studyServiceCodingExercises.map(exercise => exercise.id);
  assert.deepEqual(studyServicePractice.steps.map(step => step.id), ids);
  assert.equal(studyServicePracticeProgress().next.id, ids[0]);
  assert.equal(studyServicePracticeProgress('study-minutes').current, undefined);

  markCodingComplete(ids[0], 'python');
  let progress = studyServicePracticeProgress(ids[0]);
  assert.equal(progress.count, 1);
  assert.equal(progress.current.passed, true);
  assert.equal(progress.next.id, ids[1]);

  markCodingComplete(ids[2], 'java');
  progress = studyServicePracticeProgress(ids[0]);
  assert.equal(progress.count, 2);
  assert.equal(progress.next.id, ids[1]);

  markCodingComplete(ids[1], 'c');
  assert.equal(studyServicePracticeProgress(ids[2]).next, undefined);
  assert.equal(studyServicePracticeProgress().count, 3);
});
