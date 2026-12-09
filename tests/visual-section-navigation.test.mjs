import test from 'node:test';
import assert from 'node:assert/strict';
import { visualRailCurrentHref } from '../src/components/site-navigation.js';
import { packetPreset, packetRouteReplayHref } from '../src/labs/packet-route.js';

test('可视实验总览、通用实验与筛选目录各自选中对应的入口', () => {
  const cases = [
    ['#/computer-visual', '#/computer-visual'],
    ['#/experiments', '#/computer-visual'],
    ['#/computer-visual/catalogue/systems/code/q/%E6%8C%87%E4%BB%A4/page/2', '#/computer-visual/catalogue'],
    ['#/experiments/ruleInference', '#/computer-visual/catalogue'],
    ['#/analysis', '#/analysis'],
  ];
  for (const [hash, expected] of cases) {
    assert.equal(visualRailCurrentHref(hash), expected, hash);
  }
});

test('专题包含自己的阶段、工作台和登记的独立实验', () => {
  const cases = [
    ['#/computer-visual/series/algorithms/astar', '#/computer-visual/series/algorithms'],
    ['#/algorithm-workbench/search', '#/computer-visual/series/algorithms'],
    ['#/computer-visual/traversal/weighted/0', '#/computer-visual/series/algorithms'],
    ['#/computer-visual/series/spatial/clipping', '#/computer-visual/series/spatial'],
    ['#/spatial-computing', '#/computer-visual/series/spatial'],
    ['#/experiments/nearClipping/from/n-cs-graphics-near-clipping', '#/computer-visual/series/spatial'],
    ['#/experiments/perspectiveUv/replay/v1.4.8.94.90/0', '#/computer-visual/series/spatial'],
    ['#/computer-visual/series/systems/durable-journal', '#/computer-visual/series/systems'],
    ['#/experiments/virtualMemoryTrace', '#/computer-visual/series/systems'],
    ['#/experiments/journalCommit/from/n-cs-durable-storage-valid-prefix', '#/computer-visual/series/systems'],
  ];
  for (const [hash, expected] of cases) {
    assert.equal(visualRailCurrentHref(hash), expected, hash);
  }
});

test('报文和保存点实验的深链接保留各自的快捷入口', () => {
  const packetReplay = packetRouteReplayHref(packetPreset('normal'), 3);
  assert.ok(packetReplay.startsWith('#/experiments/packetRoute/replay/'));
  assert.equal(visualRailCurrentHref(packetReplay), '#/experiments/packetRoute');
  assert.equal(visualRailCurrentHref('#/experiments/batchSavepoint/from/n-cs-db-batch-delivery-savepoint'),
    '#/experiments/batchSavepoint');
});

test('科研筛选与其它主导航不占用可视实验索引', () => {
  for (const hash of [
    '#/computer-visual/catalogue/research',
    '#/computer-visual/catalogue/research/code/page/2',
    '#/unrelated',
    '#/algorithm-workbench-guide',
  ]) {
    assert.equal(visualRailCurrentHref(hash), null, hash);
  }
});
