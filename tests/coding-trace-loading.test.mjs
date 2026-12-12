import assert from 'node:assert/strict';
import test from 'node:test';
import { codingTraceFiles, codingWorkspaceRuntimeSources } from '../scripts/coding-workspace-runtime-data.mjs';
import { codingExercises } from '../src/content/coding-exercises.js';
import { arrayAddressCodingHref, arrayAddressDefault } from '../src/labs/array-address-model.js';
import { packetPreset, packetRouteCodingHref } from '../src/labs/packet-route.js';
import { studyMinutesCodingHref, utf8CodingHref } from '../src/tools/coding-lab-bridge.js';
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
