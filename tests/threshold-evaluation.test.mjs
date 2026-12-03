import test from 'node:test';
import assert from 'node:assert/strict';

import {
  decodeThresholdReplay, encodeThresholdReplay, evaluateThreshold, readThresholdConfig,
  recommendThreshold, summarizeThreshold, thresholdCases, thresholdDefault,
} from '../src/tools/threshold-evaluation.js';

test('阈值含等号并逐条区分真阳性、假阳性、真阴性和假阴性', () => {
  const { config, overall, groups, outcomes } = summarizeThreshold();
  assert.deepEqual(config, { caseId: 'steady', threshold: 60, fpCost: 1, fnCost: 3, split: 'validation' });
  assert.deepEqual(overall, { tp: 6, fp: 1, tn: 5, fn: 0, cost: 1, precision: 6 / 7, recall: 1, f1: 12 / 13 });
  assert.deepEqual(groups, [
    { group: 'web', tp: 3, fp: 0, tn: 3, fn: 0, cost: 0, precision: 1, recall: 1, f1: 1 },
    { group: 'mail', tp: 3, fp: 1, tn: 2, fn: 0, cost: 1, precision: 3 / 4, recall: 1, f1: 6 / 7 },
  ]);
  assert.deepEqual(outcomes.map(({ id, kind }) => [id, kind]), [
    ['V-W1', 'tp'], ['V-W2', 'tp'], ['V-W3', 'tp'], ['V-W4', 'tn'], ['V-W5', 'tn'], ['V-W6', 'tn'],
    ['V-M1', 'tp'], ['V-M2', 'tp'], ['V-M3', 'tp'], ['V-M4', 'fp'], ['V-M5', 'tn'], ['V-M6', 'tn'],
  ]);
  assert.deepEqual(outcomes.find(({ id }) => id === 'V-M3'),
    { id: 'V-M3', group: 'mail', actual: 1, score: 60, predicted: 1, kind: 'tp' });
});

test('两个独立测试集的总体相同，同时邮件组召回下降且漏报代价增加', () => {
  const steady = summarizeThreshold({ ...thresholdDefault, split: 'test' });
  const shift = summarizeThreshold({ ...thresholdDefault, caseId: 'shift', split: 'test' });
  const expected = { tp: 5, fp: 2, tn: 4, fn: 1, cost: 5, precision: 5 / 7, recall: 5 / 6, f1: 10 / 13 };
  assert.deepEqual(steady.overall, expected);
  assert.deepEqual(shift.overall, expected);
  assert.deepEqual(steady.groups.map(({ group, recall, cost }) => [group, recall, cost]),
    [['web', 2 / 3, 4], ['mail', 1, 1]]);
  assert.deepEqual(shift.groups.map(({ group, recall, cost }) => [group, recall, cost]),
    [['web', 1, 1], ['mail', 2 / 3, 4]]);
  assert.equal(shift.outcomes.find(({ id }) => id === 'T-M3').kind, 'fn');
  assert.equal(thresholdCases.steady.validation, thresholdCases.shift.validation);
  const allRows = [...thresholdCases.steady.validation, ...steady.rows, ...shift.rows];
  assert.equal(allRows.length, 36);
  assert.equal(new Set(allRows.map(({ id }) => id)).size, allRows.length);
});

test('仅用验证集按代价选择阈值，代价相同取最高阈值', () => {
  assert.deepEqual(recommendThreshold(), { threshold: 60, cost: 1 });
  assert.deepEqual(recommendThreshold({ ...thresholdDefault, caseId: 'shift', threshold: 0, split: 'test' }),
    { threshold: 60, cost: 1 });
  assert.deepEqual(recommendThreshold({ ...thresholdDefault, fpCost: 0, fnCost: 0 }),
    { threshold: 100, cost: 0 });

  const raw = { ...thresholdDefault, fpCost: 20, fnCost: 1 };
  const candidateScores = Array.from({ length: 101 }, (_, threshold) => ({
    threshold,
    cost: thresholdCases.steady.validation.reduce((sum, row) => {
      if (row.actual === 1 && row.score < threshold) return sum + raw.fnCost;
      if (row.actual === 0 && row.score >= threshold) return sum + raw.fpCost;
      return sum;
    }, 0),
  }));
  candidateScores.sort((a, b) => a.cost - b.cost || b.threshold - a.threshold);
  assert.deepEqual(recommendThreshold(raw), candidateScores[0]);
  assert.deepEqual(candidateScores[0], { threshold: 74, cost: 2 });
});

test('空组保留指标，分母为空和指标为零分别表示', () => {
  const zeros = { tp: 0, fp: 0, tn: 0, fn: 0, cost: 0, precision: null, recall: null, f1: null };
  assert.deepEqual(evaluateThreshold([]), {
    overall: zeros, groups: [{ group: 'web', ...zeros }, { group: 'mail', ...zeros }], outcomes: [],
  });
  const { overall, groups } = evaluateThreshold([{ id: 'single', score: 50.5, actual: 1, group: 'mail' }]);
  assert.deepEqual(overall, { ...zeros, fn: 1, cost: 3, recall: 0, f1: 0 });
  assert.deepEqual(groups[0], { group: 'web', ...zeros });
  assert.deepEqual(groups[1], { group: 'mail', ...overall });
  assert.throws(() => evaluateThreshold([{ id: 'bad', score: 101, actual: 0, group: 'mail' }]), RangeError);
  assert.throws(() => evaluateThreshold([{ id: 'bad', score: 50, actual: '1', group: 'mail' }]), RangeError);
  assert.throws(() => evaluateThreshold([{ id: 'bad', score: 50, actual: 1, group: 'sms' }]), RangeError);
});

test('回放只接受规范编码和有界整数，表单数字规范化为整数', () => {
  const raw = { caseId: 'shift', threshold: ' 100 ', fpCost: '0', fnCost: '20', split: 'test' };
  const canonical = { caseId: 'shift', threshold: 100, fpCost: 0, fnCost: 20, split: 'test' };
  assert.deepEqual(readThresholdConfig(raw), canonical);
  const token = encodeThresholdReplay(raw);
  assert.equal(token, encodeURIComponent(JSON.stringify(canonical)));
  assert.deepEqual(decodeThresholdReplay(token), canonical);
  assert.equal(decodeThresholdReplay(token.replace('%7B', '%7b')), null);
  assert.equal(decodeThresholdReplay(encodeURIComponent(JSON.stringify({ ...canonical, extra: true }))), null);
  assert.equal(decodeThresholdReplay(encodeURIComponent(JSON.stringify(raw))), null);
  assert.equal(decodeThresholdReplay(token + '%20'), null);
  assert.equal(decodeThresholdReplay('%'), null);
  assert.equal(decodeThresholdReplay('a'.repeat(513)), null);
  for (const patch of [{ caseId: 'toString' }, { split: 'train' }, { threshold: 101 }, { threshold: 0.5 },
    { threshold: '1e2' }, { fpCost: -1 }, { fnCost: 21 }, { fnCost: true }]) {
    const invalid = { ...thresholdDefault, ...patch };
    assert.throws(() => encodeThresholdReplay(invalid), RangeError);
    assert.equal(decodeThresholdReplay(encodeURIComponent(JSON.stringify(invalid))), null);
  }
});
