import assert from 'node:assert/strict';
import test from 'node:test';
import { programmingTasks } from '../src/content/programming-practice.js';
import { programmingFrames } from '../src/tools/programming-frames.js';

const values = (id, input) => programmingFrames(id, input).map(step => step.value);

test('六节课的 24 组目标推演按步骤计算，末帧与题目要求的类型和值一致', () => {
  let count = 0;
  for (const [chapterId, task] of Object.entries(programmingTasks)) {
    for (const { label, input, expected } of task.cases) {
      const copy = structuredClone(input);
      const steps = programmingFrames(chapterId, copy);
      assert.deepEqual(copy, input, label);
      assert.ok(steps.length >= 2 && steps.length <= 7, label);
      for (const step of steps) {
        assert.ok(step.note.trim() && step.note.length < 30, label);
        if (step.expression !== undefined) assert.ok(step.expression.trim(), label);
        assert.deepEqual(JSON.parse(JSON.stringify(step.value)), step.value, label);
      }
      assert.deepEqual(steps.at(-1).value, expected, chapterId + ' ' + label);
      count++;
    }
  }
  assert.equal(count, 24);
  assert.deepEqual(programmingFrames('unknown', null), []);
});

test('文本转换、达标比较与逐步累计分别保留引号、等号和零值信息', () => {
  assert.deepEqual(values('programming-variables', '12'), ['12', 12, 15]);
  assert.deepEqual(values('programming-variables', '0014'), ['0014', 14, 17]);
  const filter = programmingFrames('programming-control', { minutes:[2, 3, 4], minMinutes:3 });
  assert.deepEqual(filter.map(f => f.value), [0, 0, 3, 7]);
  assert.equal(filter[2].expression, '3 ≥ 3');
  assert.match(filter[2].note, /刚好达标/u);
  assert.match(programmingFrames('programming-control', { minutes:[0], minMinutes:0 })[1].note, /达标/u);
  assert.deepEqual(values('programming-errors', [15, 0, 25]), [0, 15, 15, 40]);
  assert.deepEqual(values('programming-errors', []), [0, 0]);
});

test('两天分开调用时第二次从零开始，空列表也返回独立的合计', () => {
  assert.deepEqual(values('programming-functions', [[6, 6], []]), [0, 6, 12, 0, [12, 0]]);
  assert.deepEqual(values('programming-functions', [[3, 1], [7]]), [0, 3, 4, 0, 7, [4, 7]]);
  assert.deepEqual(values('programming-functions', [[], []]), [0, 0, [0, 0]]);
});

test('计费分开演示用时费和固定费，无效输入会在计费之前返回', () => {
  const id = 'cs-programming-application';
  assert.deepEqual(values(id, '1.5'), ['1.5', 1.5, 3, 8]);
  assert.deepEqual(values(id, '0'), ['0', 0, 0, 5]);
  for (const text of ['', ' ', 'abc', 'NaN', 'Infinity', '1e309']) {
    assert.deepEqual(values(id, text), [text, '输入错误']);
  }
  assert.deepEqual(values(id, '-1'), ['-1', -1, '输入错误']);
});

test('每一步都保存当时的部分和列表，包括总和没变的一轮', () => {
  const id = 'cs-programming-transfer';
  assert.deepEqual(values(id, []), [[], []]);
  assert.deepEqual(values(id, [4, 0, -7]), [[], [4], [4, 4], [4, 4, -3]]);
  const snapshots = values(id, [2, 4, 1]);
  snapshots.at(-1)[0] = 99;
  assert.deepEqual(snapshots[2], [2, 6]);
  assert.deepEqual(values(id, [2, 4, 1]).at(-1), [2, 6, 7]);
});
