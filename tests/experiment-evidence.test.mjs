import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareExperimentReading, currentExperimentReading, registerExperimentReading } from '../src/labs/experiment-evidence.js';

test('实验读数是独立快照，替换挂载后旧绑定也不会清除新绑定', () => {
  const host = {};
  const result = { type: 'matrix', parameters: { a: 1 }, result: { transformed: [[1, 0]], area: 1 } };
  const release = registerExperimentReading(host, () => result);
  const first = currentExperimentReading(host);
  result.parameters.a = 3;
  result.result.transformed[0][0] = 3;
  assert.deepEqual(first.result.transformed, [[1, 0]]);
  assert.equal(first.parameters.a, 1);

  const nextRelease = registerExperimentReading(host, () => result);
  release();
  assert.equal(currentExperimentReading(host).parameters.a, 3);
  nextRelease();
  assert.equal(currentExperimentReading(host), null);
});

test('固定同一步比较改变的输入条件，缺失的数值保持缺失', () => {
  const first = { type: 'binary', parameters: { target: 4 }, result: { step: 0, comparisons: 0, mid: null } };
  const next = { type: 'binary', parameters: { target: 6 }, result: { step: 2, comparisons: 2, mid: 3 } };
  const report = compareExperimentReading(first, next, [['comparisons', '比较次数'], ['mid', '中点']]);
  assert.deepEqual(report.changed, ['target']);
  assert.equal(report.frameKey, 'step');
  assert.deepEqual([report.frameA, report.frameB], [0, 2]);
  assert.deepEqual(report.rows.map(item => item.delta), [2, null]);
});

test('对照原始观测数据时，导出的样本数不是独立可变的输入条件', () => {
  const first = { type: 'sampling', parameters: { samples: [2, 4], count: 2 }, result: { mean: 3 } };
  const next = { type: 'sampling', parameters: { samples: [2, 4, 12], count: 3 }, result: { mean: 6 } };
  const report = compareExperimentReading(first, next, [['mean', '样本均值']]);
  assert.deepEqual(report.changed, ['samples']);
  assert.equal(report.rows[0].delta, 3);
});
