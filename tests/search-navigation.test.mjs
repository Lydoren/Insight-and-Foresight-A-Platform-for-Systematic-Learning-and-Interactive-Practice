import assert from 'node:assert/strict';
import test from 'node:test';
import { searchTrail } from '../src/tools/search-navigation.js';

test('实验关联资源来自真实课节、图谱和代码任务，不重复打开当前实验', () => {
  const binary = searchTrail({ type:'labs', id:'binary', href:'#/experiments/binary' });
  assert.equal(binary[0].href, '#/learn/cs-algorithms/binary-search');
  assert.ok(binary.some(({href}) => href === '#/map/node/k-binary-search'));
  assert.ok(binary.some(({href}) => href === '#/code/first-sensor-reading'));
  assert.ok(!binary.some(({href}) => href.startsWith('#/experiments/binary')));
  assert.equal(new Set(binary.map(({href}) => href)).size, binary.length);
  const queue = searchTrail({type:'coding', id:'priority-queue-audit', href:'#/code/priority-queue-audit'});
  assert.ok(queue.some(({href}) => href === '#/experiments/priorityQueue/from/n-cs-structure-verification-check-heap-steps'));
  assert.ok(queue.some(({href}) => href === '#/learn/cs-structure-verification/cs-structure-verification-check-heap-steps'));
});

test('可运行项目和任务排程工作簿双向关联，返回的目标数量有上限', () => {
  const planner = '#/computer-studio/project/planner';
  const workbook = '#/project/schedule';
  const trail = href => searchTrail({type:'projects', id:'schedule', href}).map(link=>link.href);
  assert.ok(trail(workbook).includes(planner));
  assert.ok(trail(planner).includes(workbook));
  assert.ok(trail(planner).includes('#/code/knapsack-capacity-limit'));
  for (const href of ['#/computer/path/first-project', '#/computer/path/verify-data-structure']) {
    const rows = searchTrail({type:'routes', href});
    assert.ok(rows.length && rows.length<=4);
    assert.ok(rows.every(row => row.title && row.href.startsWith('#/')));
  }
});
