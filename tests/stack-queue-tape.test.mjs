import assert from 'node:assert/strict';
import test from 'node:test';
import { readStackQueueTape, readStackQueueReplay, stackQueuePresets, stackQueueReplayHref, stackQueueTapeText, traceStackAndQueue } from '../src/tools/stack-queue-tape.js';

const example = name => readStackQueueTape(stackQueuePresets.find(item => item.id === name).tape).operations;

test('交错加入和取出，栈支持撤销而队列保留到达顺序', () => {
  const operations = example('undo');
  const frames = traceStackAndQueue(operations);
  assert.equal(frames.length, operations.length + 1);
  assert.deepEqual([frames[3].stack.taken?.value,frames[3].queue.taken?.value], ['B','A']);
  assert.deepEqual(frames.at(-1).stack.removed.map(item=>item.value), ['B','C','A']);
  assert.deepEqual(frames.at(-1).queue.removed.map(item=>item.value), ['A','B','C']);
  assert.ok(frames.every(frame=>frame.stack.items.length===frame.queue.items.length));
  assert.deepEqual(frames[2].stack.items.map(item=>item.value), ['A','B']);
  assert.deepEqual(frames[0].stack.items, []);
});

test('保留同名项目的独立编号，空取不制造输出', () => {
  const frames = traceStackAndQueue(example('repeat'));
  assert.deepEqual([frames[1].stack.taken,frames[1].queue.taken], [null,null]);
  assert.deepEqual([frames[4].stack.taken.number,frames[4].queue.taken.number], [2,1]);
  assert.deepEqual([frames.at(-1).stack.emptyTakes,frames.at(-1).queue.emptyTakes], [2,2]);
  frames[3].queue.items[0].value = 'changed';
  assert.equal(frames[3].stack.items[0].value, 'X');
  assert.equal(frames[2].queue.items[0].value, 'X');
});

test('输入兼容全角符号、同名元素和空记录，回放只接受有界的步骤', () => {
  const { operations, error } = readStackQueueTape('＋A，+foo_2 −\n +A');
  assert.equal(error,null);
  assert.equal(stackQueueTapeText(operations),'+A +foo_2 - +A');
  assert.deepEqual(readStackQueueReplay(stackQueueReplayHref(operations,3).split('/').at(-1)),
    { parameters:{tape:'+A +foo_2 - +A'},step:3 });
  assert.deepEqual(readStackQueueReplay(stackQueueReplayHref([],0).split('/').at(-1)), {parameters:{tape:''},step:0});
  for (const text of ['+','+_bad','+abcdefg','+', 'addA','+A +B '.repeat(11)]) assert.ok(readStackQueueTape(text).error);
  for (const invalid of ['%xx',encodeURIComponent(JSON.stringify(['+A',2])),encodeURIComponent(JSON.stringify(['+A,+B',1]))]) {
    assert.equal(readStackQueueReplay(invalid),null);
  }
});
