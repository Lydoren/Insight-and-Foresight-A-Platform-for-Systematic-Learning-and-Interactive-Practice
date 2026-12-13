import assert from 'node:assert/strict';
import test from 'node:test';
import { codingTraceFiles, codingWorkspaceRuntimeSources } from '../scripts/coding-workspace-runtime-data.mjs';
import { codingExercises } from '../src/content/coding-exercises.js';
import { arrayAddressCodingHref, arrayAddressDefault } from '../src/labs/array-address-model.js';
import { packetPreset, packetRouteCodingHref } from '../src/labs/packet-route.js';
import { searchCodingHref, studyMinutesCodingHref, utf8CodingHref } from '../src/tools/coding-lab-bridge.js';
import { readTraceInput, readTraceLink } from '../src/tools/algorithm-workbench.js';
import { astarCodingHref, astarExerciseId } from '../src/tools/astar-coding-bridge.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { starterTraceIds } from '../src/tools/coding-starter-trace.js';
import * as original from '../src/tools/coding-workspace-trace.js';
import { dependencyOrderCodingHref, dependencyOrderPresets } from '../src/tools/dependency-order.js';
import { intervalCodingHref } from '../src/tools/interval-merge.js';
import { logicGateCodingHref } from '../src/tools/logic-gate-bridge.js';
import { pipelinePracticeCodingHref, pipelinePracticePresets } from '../src/tools/pipeline-practice.js';

const moduleUrl = name => new URL('../src/tools/' + name, import.meta.url).href;
const loader = files => codingWorkspaceRuntimeSources(files)['src/tools/coding-workspace-trace.js'];
const load = files => import('data:text/javascript,' + encodeURIComponent(loader(files)));
const starter = [
  arrayAddressCodingHref(arrayAddressDefault, 2),
  studyMinutesCodingHref({ task: 'total', minutes: [17, 18], variant: 'reset' }),
  studyMinutesCodingHref({ task: 'filtered', minutes: [17, 18], minimum: 18 }),
  utf8CodingHref('mixed'),
  logicGateCodingHref({ gate: 'XOR' }, 3),
  intervalCodingHref([[1, 8], [4, 10]], 1),
  dependencyOrderCodingHref(dependencyOrderPresets[0].input, 2),
];
const extended = [
  astarCodingHref({ network:'campus', estimate:4 }, 5),
  searchCodingHref(readTraceInput('search', '-2, 1, 4, 4, 7', '4'), 2),
  packetRouteCodingHref(packetPreset('normal'), 2),
  pipelinePracticeCodingHref(pipelinePracticePresets[0].input, 1),
];

function checkTrace(runtime, href) {
  const [, , id, , token] = href.split('/');
  const entry = runtime.labCaseFor(id, token);
  assert.equal(runtime.hasLinkedCodingCase(id), true, id);
  assert.ok(entry?.label?.trim(), id);
  assert.deepEqual(entry, original.labCaseFor(id, token), id);
  assert.deepEqual(runtime.codingCaseReplay(id, entry.input), original.codingCaseReplay(id, entry.input), id);
  assert.equal(runtime.labCaseFor(id, token + '!'), null, id);
}

test('入门实验回放不加载进阶代码，同一组复用进行中的请求和已载入的模块', async () => {
  for (const file of Object.values(codingTraceFiles)) assert.ok(loader().includes(file));
  const runtime = await load({
    starter: moduleUrl('coding-starter-trace.js'), extended: moduleUrl('coding-extended-trace.js'),
  });
  assert.deepEqual(runtime.codingReplayIds, original.codingReplayIds);
  assert.deepEqual(new Set(starterTraceIds), new Set(starter.map(href => href.split('/')[2])));
  const pending = runtime.prepareCodingTrace('array-byte-address');
  assert.equal(runtime.prepareCodingTrace('study-minutes'), pending);
  await pending;
  assert.equal(runtime.prepareCodingTrace('logic-gate-trace'), null);
  assert.equal(runtime.hasLinkedCodingCase('packet-route-trace'), undefined);
  assert.deepEqual(runtime.codingGraphFollowup('graph-route-bfs'), original.codingGraphFollowup('graph-route-bfs'));
  for (const href of starter) checkTrace(runtime, href);

  await runtime.prepareCodingTrace('packet-route-trace');
  for (const href of [...extended, ...starter]) checkTrace(runtime, href);
  for (const { id } of codingExercises) {
    assert.equal(runtime.hasLinkedCodingCase(id), original.hasLinkedCodingCase(id), id);
    assert.equal(runtime.prepareCodingTrace(id), null);
  }
  assert.deepEqual(runtime.codingGraphFollowup('graph-route-bfs', 'shorter-1'),
    original.codingGraphFollowup('graph-route-bfs', 'shorter-1'));
});

test('A* 第五步进入编程区保留费用、重新展开次数和原实验帧，普通用例能分别回放', async () => {
  const runtime = await load({
    starter: moduleUrl('coding-starter-trace.js'), extended: moduleUrl('coding-extended-trace.js'),
  });
  await runtime.prepareCodingTrace(astarExerciseId);
  assert.ok(runtime.codingReplayIds.includes(astarExerciseId));
  const input = { network:'campus', estimate:4 };
  const token = astarCodingHref(input, 5).split('/').at(-1);
  const record = runtime.labCaseFor(astarExerciseId, token);
  assert.equal(record.label, '本次 A* 校园地图');
  assert.deepEqual(record.input, input);
  assert.deepEqual(record.expected, { lockedCost:6, reopenCost:5, reopens:1 });
  assert.equal(readTraceLink('astar', record.replay.href.split('/').at(-1)).step, 5);
  const html = codingWorkspacePage(astarExerciseId, true, token);
  assert.ok(html.includes('data-coding-sample="' + token + '"'));
  assert.ok(html.includes('data-code-lab-return href="' + record.replay.href + '"'));
  assert.ok(html.includes('运行本次 A* 校园地图'));
  const exercise = codingExercises.find(item => item.id === astarExerciseId);
  for (const sample of exercise.cases) {
    const link = runtime.codingCaseReplay(astarExerciseId, sample.input);
    assert.equal(link.label, '核对两种重开策略');
    assert.ok(link.href.startsWith('#/algorithm-workbench/astar/'));
    const replay = readTraceLink('astar', link.href.split('/').at(-1));
    assert.equal(replay.step, 0);
    assert.equal(replay.input.network, sample.input.network);
    assert.equal(replay.input.estimate, sample.input.estimate);
  }
});

test('两个分组并发加载相互独立，进阶文件缺失时仍能使用数组实验并允许再次请求', async () => {
  const runtime = await load({
    starter: moduleUrl('coding-starter-trace.js'), extended: 'data:text/javascript,throw%20Error("offline")',
  });
  const failed = runtime.prepareCodingTrace('packet-route-trace');
  const available = runtime.prepareCodingTrace('array-byte-address');
  assert.notEqual(failed, available);
  await Promise.all([assert.rejects(failed, /offline/u), available]);
  const retry = runtime.prepareCodingTrace('packet-route-trace');
  assert.notEqual(retry, failed);
  await assert.rejects(retry, /offline/u);
  checkTrace(runtime, starter[0]);
});
