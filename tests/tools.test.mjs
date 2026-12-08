import { transferTasks } from '../src/content/transfer.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareDataset, analyzePair, pairDetailRows, sampleCSV } from '../src/tools/analysis-model.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';
import { courses, knowledge, questions, projects, subjects } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';

test('analysis excludes incomplete pairs, never treats missing values as zero', () => {
  const data = prepareDataset('x,y\n0,2\n1,4\n,10\n2,bad\n3,8');
  const a = analyzePair(data, 0, 1);
  assert.equal(a.valid, 3); assert.equal(a.excluded, 2);
  assert.ok(Math.abs(a.model.slope - 2) < 1e-12); assert.ok(Math.abs(a.model.intercept - 2) < 1e-12);
  assert.equal(a.model.rSquared, 1);
  assert.equal(data.summaries[0].emptyCount, 1);
});
test('analysis validates headers, constant columns, same columns, and shape', () => {
  const data = prepareDataset('1,5\n2,5', { header: false });
  assert.deepEqual(data.headers, ['第 1 列','第 2 列']);
  assert.equal(analyzePair(data, 0, 1).model.rSquared, null);
  assert.ok(analyzePair(data, 0, 0).error);
  assert.ok(analyzePair(data, 1, 0).error);
  assert.throws(() => prepareDataset('a,b'));
  assert.throws(() => prepareDataset('a,b\n1,2,3'));
  assert.equal(prepareDataset(sampleCSV).rows.length, 8);
});
test('record audit and pair export keep source positions, zero, and both exclusion reasons', () => {
  const dataset = prepareDataset('value,value\n0,2\n,bad\n1,4\n,10\n3,8');
  const pair = analyzePair(dataset, 0, 1);
  assert.deepEqual(pair.audit.map(({ record, xStatus, yStatus, pointIndex }) =>
    [record, xStatus, yStatus, pointIndex]), [
    [1, 'numeric', 'numeric', 0], [2, 'missing', 'nonnumeric', null],
    [3, 'numeric', 'numeric', 1], [4, 'missing', 'numeric', null], [5, 'numeric', 'numeric', 2],
  ]);
  const [headings, ...rows] = pairDetailRows(dataset, pair, 0, 1);
  assert.deepEqual(headings, ['记录序号', 'X · value', 'Y · value', '拟合值', '残差']);
  assert.deepEqual(rows.map(row => row.slice(0,3)), [[1,0,2], [3,1,4], [5,3,8]]);
  assert.ok(rows.every(([, , y, fit, residual]) => Math.abs(y-fit) < 1e-12 && Math.abs(residual) < 1e-12));
});
test('all real searchable content has titles and destinations', () => {
  const index = buildSearchIndex({ courses, knowledge, questions, projects, subjects, labs: labDefinitions, notes: { 'math-basics/number-units':'检查单位转换' } });
  for (const item of index) {
    assert.equal(typeof item.title, 'string', item.id);
    assert.ok(item.title.length > 0, item.id);
    assert.match(item.href, /^#\//, item.id);
  }
  assert.equal(searchIndex(index,'单位转换','notes').length, 1);
  assert.ok(searchIndex(index,'回归').some(r => r.subject === 'data'));
  assert.ok(searchIndex(index,'电路').some(r => r.subject === 'physics'));
  assert.ok(searchIndex(index,'物理 单摆').some(r => r.subject === 'physics'));
  for (const q of questions) assert.ok(searchIndex(index,q.title,'questions').some(r=>r.id===q.id),q.title);
  assert.equal(searchIndex(index,'   ').length, 0);
  assert.equal(searchIndex(index,'找不到的特殊词').length, 0);
});
test('search uses all query words and prioritizes title matches', () => {
  const index = [{ type:'notes', title:'回归 结果', text:'验证', id:'1' }, { type:'notes', title:'学习', text:'回归 结果', id:'2' }];
  assert.deepEqual(searchIndex(index,'回归 结果').map(x => x.id), ['1','2']);
  assert.equal(searchIndex(index,'回归 失败').length, 0);
  assert.equal(searchIndex(index,'回归','courses').length, 0);
});


test('global search finds paired scenarios without exposing their answer explanations', () => {
  const index = buildSearchIndex({ courses, knowledge, questions, projects, subjects, labs: labDefinitions, transfers: transferTasks });
  const matches = searchIndex(index, '设备租用', 'transfers');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].href, '#/transfer/linear-context');
  for (const task of transferTasks) {
    const entry = index.find(item => item.type === 'transfers' && item.id === task.id);
    assert.ok(entry);
    assert.ok(!entry.text.includes(task.reason));
  }
});
