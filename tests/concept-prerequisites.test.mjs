import assert from 'node:assert/strict';
import test from 'node:test';
import { computerGraphEdges as edges, computerGraphNodes as nodes } from '../src/content/computer-roadmap.js';
import { buildPrerequisiteNetwork } from '../src/tools/prerequisite-network.js';

function checkPlan(target, required, unrelated = []) {
  const plan = buildPrerequisiteNetwork(nodes, edges, target);
  assert.ok(plan && !plan.cycle, target);
  const prior = new Set(plan.studyGroups.flat().map(node => node.id));
  for (const id of required) assert.ok(prior.has(id), target + ' 应先学 ' + id);
  for (const id of unrelated) {
    assert.ok(nodes.some(node => node.id === id), id);
    assert.ok(!prior.has(id), target + ' 不应强制学习 ' + id);
  }
}

test('同一门数据结构课允许分支，寻址、引用、栈和堆的练习各有起点', () => {
  checkPlan('n-cs-sequences-2', ['k-programming-variables', 'k-algorithms-cost', 'n-cs-sequences-1'], ['k-binary-search']);
  checkPlan('n-cs-sequences-4', ['k-programming-variables', 'n-cs-sequences-3'], ['n-cs-sequences-2']);
  checkPlan('n-cs-sequences-5', ['x-cs-algorithms-application'], ['n-cs-sequences-4']);
  checkPlan('n-cs-sequences-6', ['n-cs-sequences-2'], ['n-cs-sequences-5']);
  checkPlan('n-cs-trees-4', ['n-cs-sequences-2', 'n-cs-trees-1'], ['n-cs-trees-3', 'n-cs-sequences-6']);
  checkPlan('n-cs-trees-6', ['n-cs-trees-2', 'k-algorithms-cost'], ['n-cs-trees-5']);
  const addressing = edges.filter(edge => edge.type === '前置'
    && [edge.from, edge.to].includes('n-cs-sequences-1'));
  assert.equal(addressing.length, 3);
  for (const edge of addressing) assert.match(edge.explanation, /下标|地址/);
});

test('入门测试依赖函数，复杂业务保留为应用，不会沿间接先修回流', () => {
  const applications = ['n-cs-db-internals-inventory-plan-case', 'n-cs-hci-lesson-navigation-case',
    'n-cs-software-design-workflow-verification'];
  for (const to of applications) assert.ok(edges.some(edge =>
    edge.type === '应用' && edge.from === 'k-testing-cases' && edge.to === to), to);
  checkPlan('x-cs-engineering-application', ['k-programming-functions', 'k-testing-boundaries'],
    [...applications, 'n-cs-concurrent-lost-update', 'k-binary-search']);
  checkPlan('n-cs-research-methods-question', ['k-testing-cases', 'k-algorithms-cost'],
    [...applications, 'a-cs-algorithms-transfer']);
});

test('指令、分页、系统调用和网络按实际使用的知识衔接', () => {
  checkPlan('n-cs-architecture-1', ['a-digital-instruction'], ['a-digital-overflow']);
  checkPlan('n-cs-architecture-3', ['a-digital-overflow', 'n-cs-architecture-1']);
  checkPlan('n-cs-memory-6', ['k-systems-memory', 'n-cs-architecture-2', 'n-cs-memory-2'],
    ['n-cs-architecture-6', 'n-cs-memory-5']);
  checkPlan('n-cs-os-working-set', ['n-cs-memory-3', 'n-cs-os-system-calls']);
  checkPlan('n-cs-file-systems-disk-layout', ['n-cs-os-file-buffering'], ['n-cs-db-internals-inventory-plan-case']);
  checkPlan('n-cs-concurrent-lost-update', ['k-systems-process', 'n-cs-os-process-thread-states'],
    ['n-cs-os-desktop-save-case', 'a-network-idempotency']);
  checkPlan('n-cs-concurrent-retry-idempotency', ['a-network-idempotency']);
  checkPlan('n-cs-address-routing-address-bits', ['a-digital-binary', 'a-network-layers'],
    ['a-network-idempotency', 'a-digital-overflow']);
  checkPlan('n-cs-network-performance-latency-and-goodput', ['a-network-packets'], ['a-network-idempotency']);
  checkPlan('n-cs-parallel-work-and-span', ['x-math-discrete-application'], ['n-cs-concurrent-reservation-capstone']);
  checkPlan('n-cs-parallel-locality-and-benchmark', ['n-cs-memory-4', 'n-cs-architecture-6']);
});

test('图像卷积从矩阵和点积起步，网页事件只在交互选取时引入', () => {
  checkPlan('n-cs-image-processing-convolution-window', ['k-matrix-meaning', 'a-digital-binary', 'k-vector-dot'],
    ['n-cs-graphics-exhibit-visibility-case', 'n-cs-parallel-worker-utilization', 'n-math-spectral-orthogonal-fit']);
  checkPlan('n-cs-graphics-coordinate-spaces', ['k-vector-direction'], ['k-web-state', 'a-cs-web-transfer']);
  checkPlan('n-cs-graphics-exhibit-visibility-case', ['k-web-state', 'k-linear-transform', 'k-vector-dot']);
});
