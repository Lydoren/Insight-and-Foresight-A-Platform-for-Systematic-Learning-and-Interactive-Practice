import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dependencyOrderCodingCase, dependencyOrderCodingHref, dependencyOrderFrames,
  dependencyOrderPresets, dependencyOrderReplayHref, dependencyOrderResult, readDependencyOrderReplay,
} from '../src/tools/dependency-order.js';

const [build, cycle, independent] = dependencyOrderPresets.map(({ input }) => input);

test('每取一个零入度任务只释放它的直接后续，完成顺序可复算', () => {
  const frames = dependencyOrderFrames(build);
  assert.deepEqual(frames[0].indegrees,[0,0,2,1,1,2]);
  assert.deepEqual(frames[0].ready,[0,1]);
  assert.deepEqual(frames[1].indegrees,[0,0,1,1,1,2]);
  assert.deepEqual(frames[2].ready,[2]);
  assert.deepEqual(frames[3].ready,[3,4]);
  assert.deepEqual(dependencyOrderResult(build),{ order:[0,1,2,3,4,5], blocked:[], cycle:[] });
  assert.deepEqual(dependencyOrderResult(independent).order,[0,1,2,3,4,5,6]);
});

test('把环证据与被环拖住的下游任务分开，单个自环也给出闭合证据', () => {
  assert.deepEqual(dependencyOrderFrames(cycle).map(frame => frame.cycle),[[],[],[2,4,2]]);
  assert.deepEqual(dependencyOrderResult(cycle),{ order:[0,1], blocked:[2,3,4,5], cycle:[2,4,2] });
  assert.deepEqual(dependencyOrderResult({ count:1, edges:[[0,0]] }),{ order:[], blocked:[0], cycle:[0,0] });
  assert.deepEqual(dependencyOrderResult({count:4,edges:[[0,3],[3,2],[2,3],[3,1]]}),
    {order:[0],blocked:[1,2,3],cycle:[2,3,2]});
});

test('同一张有向图无论录入次序如何都生成同一地址，代码用例回到原来帧', () => {
  const reordered = { count:6, edges:[...cycle.edges].reverse() };
  const experiment = '#/experiments/dependencyOrder/replay/v1.6.040418202400.2';
  assert.equal(dependencyOrderReplayHref(cycle,2),experiment);
  assert.equal(dependencyOrderReplayHref(reordered,2),experiment);
  const token = dependencyOrderCodingHref(reordered,2).split('/').at(-1);
  const report = dependencyOrderCodingCase(token);
  assert.equal(report.replay.href,experiment);
  assert.deepEqual(report.expected,dependencyOrderResult(cycle));
  assert.deepEqual(readDependencyOrderReplay(token),{ parameters:{ input:report.input },step:2 });
});

test('拒绝重复边、超出任务尺寸的位图及超出可达阶段的地址', () => {
  assert.equal(dependencyOrderResult({ count:3, edges:[[1,0],[1,0]] }),null);
  assert.equal(dependencyOrderResult({ count:2, edges:[[0,2]] }),null);
  assert.equal(dependencyOrderResult({ count:2, edges:[Array(2)] }),null);
  assert.equal(dependencyOrderReplayHref(cycle,3),null);
  for (const token of ['v1.2.8000.0','v1.2.01.0','v1.2.0000.3','v1.2.0000.0\n','v1.9.0000.0','v2.2.0000.0']) {
    assert.equal(readDependencyOrderReplay(token),null);
  }
});
