import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priorityQueueAudit } from '../src/content/coding-structure-verification.js';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { priorityQueueSamples, priorityQueueTrace, readPriorityQueueCommands } from '../src/tools/priority-queue.js';

function validate({ operations, observed }) {
  const waiting = new Map();
  const compare = (left, right) => left.priority - right.priority || left.index - right.index;
  for (const [index, operation] of operations.entries()) {
    let expected = null;
    if (operation.type === 'push') waiting.set(operation.id, { ...operation, index });
    else if (waiting.size) {
      expected = [...waiting.values()].sort(compare)[0].id;
      waiting.delete(expected);
    }
    const { returned, heap } = observed[index];
    const step = index + 1;
    if (expected !== returned) return { step, reason: 'result' };
    if (heap.length !== waiting.size || new Set(heap).size !== waiting.size || heap.some(id => !waiting.has(id))) {
      return { step, reason: 'membership' };
    }
    if (heap.slice(1).some((id, index) => compare(waiting.get(heap[Math.floor(index / 2)]), waiting.get(id)) > 0)) {
      return { step, reason: 'heap-order' };
    }
  }
  return null;
}

function observeLab(operations) {
  return priorityQueueTrace(operations).filter(frame => frame.phase === 'complete').map(({ heap, output }, index) => ({
    returned: operations[index].type === 'pop' ? output.at(-1) : null,
    heap: heap.map(task => task.id),
  }));
}

test('三条先修和原始优先队列都可进入验收课，再接到工程复现', () => {
  const prefix = 'n-cs-structure-verification-';
  for (const [from, to, type] of [
    ['n-cs-trees-5', prefix + 'queue-reference', '前置'],
    ['n-cs-algorithm-design-enumeration-baseline', prefix + 'queue-reference', '前置'],
    ['n-cs-program-design-loop-invariants', prefix + 'queue-reference', '前置'],
    [prefix + 'queue-reference', prefix + 'check-heap-steps', '前置'],
    [prefix + 'check-heap-steps', prefix + 'shrink-and-replay', '前置'],
    [prefix + 'shrink-and-replay', 'k-testing-reproduction', '应用'],
  ]) assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);
  for (const slug of ['queue-reference', 'check-heap-steps']) {
    const node = prefix + slug;
    const lesson = labLessons('priorityQueue').find(({ chapter }) => chapter.concepts.includes(node));
    const actions = chapterActionLinks(lesson.course, lesson.chapter, { scope: 'computer' });
    assert.equal(actions.labs[0].href, '#/experiments/priorityQueue/from/' + node);
    if (slug === 'check-heap-steps') {
      assert.equal(actions.labs[0].href, priorityQueueAudit.links.lab);
      assert.equal(actions.code[0].href, '#/code/priority-queue-audit');
    }
  }
  const route = computerLearningPaths.find(path => path.id === 'verify-data-structure');
  assert.equal(route.steps.length, 7);
  assert.equal(route.steps.find(step => step.id === 'algorithms').action[1], '#/code/priority-queue-audit');
  assert.equal(route.steps.at(-1).action[1], '#/learn/cs-structure-verification/cs-structure-verification-shrink-and-replay');
});

test('现有实验的每个完成帧能通过独立列表参照，并覆盖两种并列布局和无效状态', () => {
  for (const { input, expected } of priorityQueueAudit.cases) assert.deepEqual(validate(input), expected);
  for (const source of Object.values(priorityQueueSamples)) {
    const operations = readPriorityQueueCommands(source);
    assert.equal(validate({ operations, observed: observeLab(operations) }), null);
  }
  const tieOperations = readPriorityQueueCommands(priorityQueueSamples.ties);
  const ties = observeLab(tieOperations).filter((_, index) => tieOperations[index].type === 'pop');
  assert.deepEqual(ties.map(frame => frame.returned), ['C','A','B','D',null]);
});

test('遗漏下沉的反例可以删去无关空取出，剩下任意一步都不能再删', () => {
  function withoutSift(operations) {
    const heap = [];
    return operations.map(operation => {
      let returned = null;
      if (operation.type === 'push') heap.push(operation.id);
      else if (heap.length) {
        returned = heap[0];
        const last = heap.pop();
        if (heap.length) heap[0] = last;
      }
      return { returned, heap: [...heap] };
    });
  }
  const operations = readPriorityQueueCommands('入队 A 1\n入队 B 2\n入队 C 3\n取出');
  const replay = commands => validate({ operations: commands, observed: withoutSift(commands) });
  const prolonged = [{ type: 'pop' }, ...operations];
  assert.deepEqual(replay(prolonged), { step: 5, reason: 'heap-order' });
  assert.deepEqual(replay(operations), { step: 4, reason: 'heap-order' });
  for (const index of operations.keys()) assert.equal(replay(operations.filter((_, offset) => offset !== index)), null);
  assert.equal(validate({ operations, observed: observeLab(operations) }), null);
});
