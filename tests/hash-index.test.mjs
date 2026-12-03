import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodeHashIndex, encodeHashIndex, formatHashIndexCommands, hashIndexSamples,
  hashIndexTrace, readHashIndex,
} from '../src/tools/hash-index.js';

const sample = name => {
  const { capacity, source } = hashIndexSamples[name];
  return readHashIndex(capacity, source);
};

const probeFrames = (frames, operation) => frames.filter(frame => frame.operation === operation && frame.phase === 'probe');
const complete = (frames, operation) => frames.find(frame => frame.operation === operation && frame.phase === 'complete');
const result = (probes, output) => ({ probes, result: output });

test('删除产生标记，查找跨过标记，登记确认不存在后复用第一删除槽', () => {
  const frames = hashIndexTrace(sample('deletion'));
  assert.deepEqual(frames[0].slots, Array(7).fill(null));
  assert.deepEqual(complete(frames, 4).slots[3], { state: 'deleted' });
  assert.deepEqual(probeFrames(frames, 5).map(frame => frame.index), [2, 3, 4]);
  assert.deepEqual(probeFrames(frames, 6).map(frame => frame.index), [2, 3, 4, 5]);
  assert.equal(complete(frames, 6).firstDeleted, 3);
  assert.deepEqual(frames.at(-1).report, [
    result(1, 2), result(2, 3), result(3, 4), result(2, true), result(3, 'C3'), result(4, 3), result(2, 'D4'),
  ]);
  assert.equal(frames.at(-1).totalProbes, 17);
});

test('环绕后更新已有单号，遇到的删除槽保持空闲', () => {
  const frames = hashIndexTrace(sample('update'));
  assert.deepEqual(probeFrames(frames, 3).map(frame => frame.index), [5, 6, 0]);
  assert.deepEqual(probeFrames(frames, 5).map(frame => frame.index), [5, 6, 0]);
  const updated = complete(frames, 5);
  assert.deepEqual(updated.slots[0], { state: 'occupied', key: 19, value: 'D4' });
  assert.deepEqual(updated.slots[6], { state: 'deleted' });
  assert.deepEqual(updated.report.at(-1), result(3, 0));
  assert.deepEqual(frames.at(-1).report.at(-1), result(3, 'D4'));
});

test('满表在有限一圈结束，有删除标记时仍完成一圈后复用', () => {
  const frames = hashIndexTrace(sample('full'));
  assert.equal(frames.filter(frame => frame.operation === 4 && frame.phase === 'write').length, 0);
  assert.deepEqual(probeFrames(frames, 4).map(frame => frame.index), [0, 1, 2]);
  assert.deepEqual(probeFrames(frames, 7).map(frame => frame.index), [0, 1, 2]);
  assert.deepEqual(frames.at(-1).report.slice(3), [
    result(3, null), result(3, null), result(2, true), result(3, 1), result(2, 'D4'),
  ]);
});

test('负单号按非负余数定位，重复删除、空槽停止和槽 0 均有实际结果', () => {
  const input = readHashIndex(7, ['查找 -1', '登记 -1 Z99', '登记 -7 A1', '删除 -1',
    '删除 -1', '查找 -7', '查找 -1'].join('\n'));
  const frames = hashIndexTrace(input);
  assert.equal(probeFrames(frames, 1)[0].index, 6);
  assert.deepEqual(probeFrames(frames, 7).map(frame => frame.index), [6, 0, 1]);
  assert.deepEqual(frames.at(-1).report, [
    result(1, null), result(1, 6), result(1, 0), result(1, true),
    result(3, false), result(1, 'A1'), result(3, null),
  ]);
});

test('每个探测帧恰增一次计数，写入前后和结果快照彼此独立', () => {
  const input = sample('deletion');
  const frames = hashIndexTrace(input);
  for (const [cursor, frame] of frames.entries()) {
    assert.equal(frame.slots.length, input.capacity);
    if (!cursor) continue;
    const prior = frames[cursor - 1];
    assert.equal(frame.totalProbes - prior.totalProbes, Number(frame.phase === 'probe'));
    if (frame.phase === 'complete') assert.equal(probeFrames(frames, frame.operation).length, frame.probes);
  }
  const write = frames.find(frame => frame.phase === 'write' && frame.operation === 1);
  write.slots[2].value = 'Z99';
  complete(frames, 1).report[0].result = -1;
  assert.equal(complete(frames, 1).slots[2].value, 'A1');
  assert.deepEqual(frames.at(-1).report[0], result(1, 2));
});

test('规范链接回传容量、中文动作、负单号和原顺序', () => {
  const input = readHashIndex(' 11 ', ' \r\n登记  -999   A99\r\n\r\n查找 +099\r\n删除 -0\r\n');
  assert.deepEqual(input, { capacity: 11, operations: [
    { type: 'put', key: -999, value: 'A99' }, { type: 'get', key: 99 }, { type: 'delete', key: 0 },
  ] });
  const canonical = formatHashIndexCommands(input.operations);
  assert.equal(canonical, '登记 -999 A99\n查找 99\n删除 0');
  const token = encodeHashIndex(input);
  assert.deepEqual(decodeHashIndex(token), input);
  assert.equal(decodeHashIndex(encodeURIComponent(JSON.stringify(['11', canonical]))), null);
  assert.equal(decodeHashIndex(encodeURIComponent(JSON.stringify([11, canonical + '\n']))), null);
  assert.equal(decodeHashIndex(token.replace('%E7', '%e7')), null);
  assert.equal(decodeHashIndex(token + '%'), null);
  assert.equal(decodeHashIndex('a'.repeat(1025)), null);
});

test('脚本与对象超过实验范围时给出错误，链接解析拒绝不完整输入', () => {
  for (const capacity of [2, 12, 3.2, '', '3e0', null]) {
    assert.throws(() => readHashIndex(capacity, '查找 2'), RangeError);
  }
  for (const text of ['', '取出 1', '登记 2 a1', '登记 2 A000', '登记 2 AA1',
    '登记 -1000 A1', '查找 8.5', '删除 2 A1', Array(19).fill('查找 0').join('\n')]) {
    assert.throws(() => readHashIndex(7, text), RangeError);
    assert.equal(decodeHashIndex(encodeURIComponent(JSON.stringify([7, text]))), null);
  }
  assert.throws(() => encodeHashIndex(null), RangeError);
  assert.throws(() => hashIndexTrace({ capacity: 7, operations: [{ type: 'constructor', key: 7 }] }), RangeError);
});
