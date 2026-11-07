import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidationValue } from '../src/content/validation.js';
import { runValidation } from '../src/tools/validation.js';

test('validation controls reject values outside the published grids', () => {
  assert.equal(isValidationValue('physics', 0.3), true);
  assert.equal(isValidationValue('physics', 0.31), false);
  assert.equal(isValidationValue('physics', 2), true);
  for (const [subject, value] of [['math', -1], ['cs', 1.00000000001], ['data', 60.1], ['data', '60'], ['toString', 1]]) {
    assert.throws(() => runValidation(subject, value), RangeError);
  }
});

test('an unchanged production plan fails if the new material limit is smaller', () => {
  const result = runValidation('math', 2);
  assert.equal(result.total, 5);
  assert.equal(result.passed, 3);
  assert.match(result.conclusion, /甲品 4 件、乙品 5 件，预计收益 67/);
  assert.match(result.rows.find(row => row.id === 'material-shortage').detail, /原料少 2 份/);
  assert.equal(runValidation('math', 3).passed, 4);
  assert.equal(runValidation('math', 6).rows.find(row => row.id === 'rush-order').passed, false);
});

test('binary search needs both a first-match implementation and an ordering check', () => {
  const early = runValidation('cs', 0);
  assert.equal(early.rows.find(row => row.id === 'duplicate-target').actual, '返回下标 2');
  assert.equal(early.passed, 3);
  const first = runValidation('cs', 1);
  assert.equal(first.rows.find(row => row.id === 'duplicate-target').actual, '返回下标 1');
  assert.equal(first.rows.find(row => row.id === 'unsorted-input').passed, false);
  const checked = runValidation('cs', 2);
  assert.equal(checked.passed, 5);
  assert.match(checked.rows.find(row => row.id === 'unsorted-input').detail, /二分探查 0 次/);
});

test('relaxing a tolerance changes acceptance without making extrapolation valid', () => {
  const atHalfDegree = runValidation('physics', 0.5);
  const atTwoDegrees = runValidation('physics', 2);
  assert.equal(atHalfDegree.passed, 2);
  assert.equal(atTwoDegrees.passed, 4);
  assert.deepEqual(atTwoDegrees.rows.map(row => row.actual), atHalfDegree.rows.map(row => row.actual));
  const outside = atTwoDegrees.rows.find(row => row.id === 'extrapolation');
  assert.match(outside.actual, /误差 0.000/);
  assert.equal(outside.passed, false);
});

test('the inclusive threshold can give a passing aggregate with a failing subgroup', () => {
  const atSixty = runValidation('data', 60);
  assert.equal(atSixty.rows.find(row => row.id === 'pooled').passed, true);
  const groupB = atSixty.rows.find(row => row.id === 'group-b');
  assert.match(groupB.actual, /平均代价 1.25，误报率 50.0%/);
  assert.equal(groupB.passed, false);
  assert.match(runValidation('data', 61).rows.find(row => row.id === 'group-b').detail, /漏报 2 件，误报 1 件/);
  assert.match(atSixty.conclusion, /其中一组未通过/);
});
