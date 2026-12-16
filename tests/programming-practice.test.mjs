import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { introductoryCourses } from '../src/content/introductory-path.js';
import { programmingTasks } from '../src/content/programming-practice.js';
import { studyMinutesPlan } from '../src/tools/study-minutes-trace.js';

// Only bundled fixtures go through node:vm. Learner code uses the browser runner.
function runFixture(task, version, input) {
  const source = programmingTasks[task].languages.javascript[version];
  const result = runInNewContext('"use strict";\n' + source + '\nsolve(input)', {
    input: structuredClone(input),
  }, { timeout: 1000 });
  return structuredClone(result);
}

test('编程基础六节与首页顺序一致，每种语言只替换标出的那一行', () => {
  const [,, chapters] = introductoryCourses.find(([,id]) => id === 'cs-programming');
  assert.deepEqual(Object.keys(programmingTasks), chapters);
  for (const id of chapters) {
    const { title, goal, hint, languages, cases } = programmingTasks[id];
    assert.ok(title && goal, id);
    assert.equal(cases.length, 4, id);
    assert.equal(new Set(cases.map(c => JSON.stringify(c.input))).size, 4, id);
    assert.equal(new Set(cases.map(c => c.label)).size, 4, id);
    assert.ok(cases.every(c => c.label && c.why), id);
    for (const language of ['javascript', 'python']) {
      const { starter, solution, focus } = languages[language];
      const before = starter.split('\n');
      const after = solution.split('\n');
      assert.ok(hint[language], id);
      assert.equal(before.length, after.length, id);
      assert.ok(Number.isInteger(focus) && focus >= 1 && focus <= before.length, id);
      assert.notEqual(before[focus - 1], after[focus - 1], id);
      assert.equal(before[focus - 1].search(/\S/u), after[focus - 1].search(/\S/u), id);
      before[focus - 1] = after[focus - 1];
      assert.equal(before.join('\n'), solution, id);
    }
  }
});

test('六个默认输入都能复现指定错误，改一行后 24 个样例全部返回正确类型和值', () => {
  const failures = {
    'programming-variables': '123',
    'programming-control': 0,
    'programming-functions': [12, 12],
    'programming-errors': 25,
    'cs-programming-application': 7.5,
    'cs-programming-transfer': [2, 4, 1],
  };
  for (const [id,{cases}] of Object.entries(programmingTasks)) {
    const first = runFixture(id, 'starter', cases[0].input);
    assert.deepEqual(first, failures[id], id);
    assert.notDeepEqual(first, cases[0].expected, id);
    for (const { input, expected, label } of cases) {
      assert.deepEqual(runFixture(id, 'solution', input), expected, id+' '+label);
    }
  }
});

test('筛选、两次独立调用和覆盖旧值的例子与学习用时推演结果一致', () => {
  const total = minutes => studyMinutesPlan({ minutes }).result;
  for (const { input, expected } of programmingTasks['programming-control'].cases) {
    const plan = studyMinutesPlan({ task:'filtered', minutes:input.minutes, minimum:input.minMinutes });
    assert.equal(expected, plan.result);
  }
  for (const { input, expected } of programmingTasks['programming-functions'].cases) {
    assert.deepEqual(expected, input.map(total));
  }
  for (const { input, expected } of programmingTasks['programming-errors'].cases) {
    assert.equal(expected, total(input));
    assert.equal(runFixture('programming-errors', 'starter', input),
      studyMinutesPlan({ minutes:input, variant:'reset' }).result);
  }
});

test('计费在计算前检查无效输入，零小时和不足一小时都按实际时长计费', () => {
  const fee = input => runFixture('cs-programming-application', 'solution', input);
  for (const text of ['', '  ', 'abc', 'NaN', 'Infinity', '1e309', '-0.5']) {
    assert.equal(fee(text), '输入错误', JSON.stringify(text));
  }
  assert.equal(fee('0'), 5);
  assert.equal(fee('0.5'), 6);
  assert.equal(fee(' 2.5 '), 10);
});

test('换一组数字后，每轮输出仍是已处理项之和，初值不额外占一项', () => {
  for (const input of [[], [0], [1, -1, 0, 5], [4, 4, 4]]) {
    const sums = runFixture('cs-programming-transfer', 'solution', input);
    assert.equal(sums.length, input.length);
    for (let i = 0; i < sums.length; i++) {
      assert.equal(sums[i], input.slice(0, i + 1).reduce((a,b) => a+b, 0));
    }
  }
});
