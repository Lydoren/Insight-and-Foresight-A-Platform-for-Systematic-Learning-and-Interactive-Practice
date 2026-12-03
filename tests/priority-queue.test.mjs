import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decodePriorityQueue, encodePriorityQueue, formatPriorityQueueCommands, priorityQueueSamples,
  priorityQueueTrace, readPriorityQueueCommands,
} from '../src/tools/priority-queue.js';

const byOrder = (a, b) => a.priority - b.priority || a.arrival - b.arrival;
const push = (id, priority) => ({ type: 'push', id, priority });
const pop = { type: 'pop' };

function completeFrames(frames) {
  return frames.filter(frame => frame.phase === 'complete');
}

test('默认场景的第 4 项堆形、稳定次序与出队日志相符', () => {
  const operations = readPriorityQueueCommands(priorityQueueSamples.queue);
  const frames = priorityQueueTrace(operations);
  assert.equal(frames[0].phase, 'initial');
  assert.deepEqual(frames[0].heap, []);
  assert.deepEqual(completeFrames(frames)[3].heap.map(task => task.id), ['B', 'D', 'C', 'A']);
  assert.deepEqual(frames.at(-1).output, ['B', 'E', 'D', 'C', 'A']);
  assert.equal(frames.at(-1).operation, operations.length);
  assert.equal(frames.at(-1).heap.length, 0);
  assert.ok(frames.some(frame => frame.phase === 'compare' && frame.active.length === 2));
  assert.ok(frames.some(frame => frame.phase === 'swap' && frame.operation === 5));
  assert.ok(frames.some(frame => frame.phase === 'compare' && frame.message.includes('入队序号')));
});

test('帧记录独立且比较与交换计数逐帧对应', () => {
  const frames = priorityQueueTrace(readPriorityQueueCommands(priorityQueueSamples.ties));
  assert.deepEqual(frames.at(-1).output, ['C', 'A', 'B', 'D', null]);
  assert.deepEqual(completeFrames(frames).map(frame => frame.operation), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  for (const [index, frame] of frames.entries()) {
    assert.ok(frame.active.every(i => Number.isInteger(i) && i >= 0 && i < frame.heap.length));
    if (!index) continue;
    const previous = frames[index - 1];
    assert.equal(frame.comparisons - previous.comparisons, Number(frame.phase === 'compare'));
    assert.equal(frame.swaps - previous.swaps, Number(frame.phase === 'swap'));
  }
  const taskInFirstFrame = frames[1].heap[0];
  taskInFirstFrame.priority = -91;
  assert.equal(completeFrames(frames)[0].heap[0].priority, 4);
});

test('空取返回 null，任务编号在取出后可重新入队', () => {
  const frames = priorityQueueTrace(readPriorityQueueCommands(priorityQueueSamples.empty));
  assert.deepEqual(frames.at(-1).output, [null, 'A', null, 'A']);
  assert.equal(completeFrames(frames)[1].heap[0].arrival, 1);
  assert.equal(completeFrames(frames)[4].heap[0].arrival, 2);
  assert.deepEqual(completeFrames(frames)[4].heap[0], { id: 'A', priority: 0, arrival: 2 });
});

test('过程按独立排序参照处理优先级，完成后始终满足父子堆序', () => {
  const cases = [
    [push('A0', 0), push('A1', 8), push('A2', 1), push('A3', 7), push('A4', 6), push('A5', 2), push('A6', 3),
      pop, pop, push('A0', -99), pop, pop, pop, pop, pop, pop],
    Array.from({ length: 7 }, (_, i) => push(String.fromCharCode(65 + i), i % 3 - 1))
      .concat(Array.from({ length: 8 }, () => pop)),
    ...Object.values(priorityQueueSamples).map(readPriorityQueueCommands),
  ];
  for (const operations of cases) {
    const frames = completeFrames(priorityQueueTrace(operations));
    const output = [];
    const pending = [];
    let arrival = 0;
    for (const [index, operation] of operations.entries()) {
      if (operation.type === 'push') {
        pending.push({ id: operation.id, priority: operation.priority, arrival: ++arrival });
      } else {
        pending.sort(byOrder);
        output.push(pending.shift()?.id ?? null);
      }
      const frame = frames[index];
      assert.deepEqual(frame.output, output);
      assert.deepEqual([...frame.heap].sort(byOrder), [...pending].sort(byOrder));
      for (const [child, task] of frame.heap.entries()) {
        if (child > 0) assert.ok(byOrder(frame.heap[Math.floor((child - 1) / 2)], task) <= 0);
      }
    }
  }
});

test('读取带空行和 CRLF 的脚本，并生成可解码的规范 URI', () => {
  const operations = readPriorityQueueCommands('  \r\n 入队   A99\t-99\r\n\r\n取出\r\n入队 A99 +09\r\n');
  assert.deepEqual(operations, [push('A99', -99), pop, push('A99', 9)]);
  assert.equal(formatPriorityQueueCommands(operations), '入队 A99 -99\n取出\n入队 A99 9');
  const token = encodePriorityQueue(operations);
  assert.match(token, /%E5%85%A5%E9%98%9F/u);
  assert.deepEqual(decodePriorityQueue(token), operations);
  assert.equal(decodePriorityQueue(encodeURIComponent(formatPriorityQueueCommands(operations) + '\n')), null);
  assert.equal(decodePriorityQueue(token.replace('%E5', '%e5')), null);
  assert.equal(decodePriorityQueue(token + '%'), null);
  assert.equal(decodePriorityQueue('x'.repeat(1025)), null);
});

test('拒绝无效脚本、仍在队列的重名任务和超过限制的操作', () => {
  for (const source of ['', '入队 a 8', '入队 Á 8', '入队 ABCD 8', '入队 A -100', '入队 A 1.5', '取出 A',
    '入队 A 4\n入队 A 3', Array(19).fill('取出').join('\n'),
    Array.from({ length: 8 }, (_, i) => '入队 A' + i + ' 0').join('\n')]) {
    assert.throws(() => readPriorityQueueCommands(source), RangeError, source);
    assert.equal(decodePriorityQueue(encodeURIComponent(source)), null);
  }
  assert.throws(() => priorityQueueTrace([push('A\n', 0)]), RangeError);
  assert.throws(() => encodePriorityQueue([pop, push('A', NaN)]), RangeError);
  assert.throws(() => priorityQueueTrace([null]), RangeError);
});
