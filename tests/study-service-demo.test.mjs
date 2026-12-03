import assert from 'node:assert/strict';
import test from 'node:test';
import { createStudyServiceDemo } from '../src/tools/study-service-demo.js';

test('请求演示可以新建、按同一请求键重发、核对冲突并读取实际模型状态', () => {
  const demo = createStudyServiceDemo();
  assert.equal(demo.canReplay, false);
  assert.deepEqual(demo.list().body, { records: [], totalMinutes: 0 });
  const added = demo.add(' 复习二分查找 ', 25);
  assert.equal(added.status, 201);
  assert.equal(added.body.record.task, '复习二分查找');
  assert.equal(added.body.replayed, false);
  const replayed = demo.repeat();
  assert.equal(replayed.status, 200);
  assert.equal(replayed.request.key, added.request.key);
  assert.deepEqual(replayed.body, { record: added.body.record, replayed: true });
  const conflict = demo.changeWithSameKey();
  assert.equal(conflict.status, 409);
  assert.equal(conflict.request.body.minutes, 26);
  assert.equal(conflict.body.error.code, 'KEY_CONFLICT');
  assert.equal(conflict.count, 1);
  const other = demo.add('复习二分查找', 25);
  assert.notEqual(other.body.record.id, added.body.record.id);
  assert.equal(demo.list().body.totalMinutes, 50);
});

test('无效字段不给演示服务增加记录，最高时长也能演示同键冲突', () => {
  const demo = createStudyServiceDemo();
  for (const [task, minutes] of [[' ', 15], ['a'.repeat(121), 15], ['学习', 0], ['学习', 1.5], ['学习', 1441]]) {
    assert.equal(demo.add(task, minutes).status, 400);
  }
  assert.deepEqual(demo.list().body, { records: [], totalMinutes: 0 });
  const longest = demo.add('延长的练习', 1440);
  assert.equal(longest.status, 201);
  assert.equal(demo.changeWithSameKey().status, 409);
  assert.equal(demo.list().body.totalMinutes, 1440);
});
