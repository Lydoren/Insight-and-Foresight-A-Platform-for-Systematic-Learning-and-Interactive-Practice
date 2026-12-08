import test from 'node:test';
import assert from 'node:assert/strict';
import { studyServiceQueryComparison } from '../src/tools/study-service-acceptance.js';

test('原服务仍给全部记录，目标按含词、空白、大小写和既有倒序筛选', () => {
  const view = studyServiceQueryComparison('  rEaD  ');
  assert.equal(new URL(view.path,'http://localhost').searchParams.get('q'),'  rEaD  ');
  assert.equal(view.before.records.length,4);
  assert.equal(view.before.totalMinutes,115);
  assert.deepEqual(view.expected,{records:[{task:'Read JS',minutes:40},{task:'Read CSS',minutes:25}],totalMinutes:65});
  assert.deepEqual(studyServiceQueryComparison('二分').expected,{
    records:[{task:'复习二分查找',minutes:15}],totalMinutes:15,
  });
});

test('特殊字符编码为单个查询参数，未匹配和清空返回各自合同', () => {
  const view = studyServiceQueryComparison('C++ &');
  const query = new URL(view.path,'http://localhost').searchParams;
  assert.deepEqual([...query],[['q','C++ &']]);
  assert.deepEqual(view.expected,{records:[{task:'重读 C++ & 位运算',minutes:35}],totalMinutes:35});
  assert.deepEqual(studyServiceQueryComparison('不存在的任务').expected,{records:[],totalMinutes:0});
  const initial=studyServiceQueryComparison('');
  assert.equal(initial.path,'/api/records');
  assert.deepEqual(initial.expected,initial.before);
  assert.equal(studyServiceQueryComparison('   ').expected.totalMinutes,115);
});
