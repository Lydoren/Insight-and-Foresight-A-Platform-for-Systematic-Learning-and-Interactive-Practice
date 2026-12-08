import assert from 'node:assert/strict';
import test from 'node:test';
import { firstCodingDifference } from '../src/tools/coding-result-difference.js';

test('对象键顺序不影响判题，差异定位到预期顺序中的第一个值', () => {
  assert.equal(firstCodingDifference({b:2,a:1},{a:1,b:2}),null);
  assert.deepEqual(firstCodingDifference({records:[{mins:'20'},{}]},{records:[{mins:20},{mins:7}]}),
    {path:'$["records"][0]["mins"]',reason:'值不同'});
});

test('区分空值、缺项、多项与键名中的引号', () => {
  assert.deepEqual(firstCodingDifference([], [null]),{path:'$[0]',reason:'缺少字段或元素'});
  assert.deepEqual(firstCodingDifference([null], []),{path:'$[0]',reason:'多出字段或元素'});
  assert.deepEqual(firstCodingDifference({}, {'"':'值'}),{path:'$['+JSON.stringify('"')+']',reason:'缺少字段或元素'});
  assert.deepEqual(firstCodingDifference({}, []),{path:'$',reason:'值不同'});
});
