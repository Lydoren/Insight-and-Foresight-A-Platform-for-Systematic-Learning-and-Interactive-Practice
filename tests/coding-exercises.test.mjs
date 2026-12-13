import assert from 'node:assert/strict';
import { test } from 'node:test';
import { copyNativeCase, encodeNativeCaseInput, nativeCaseFormat } from '../assets/native-coding/native-case.mjs';
import { codingExercises } from '../src/content/coding-exercises.js';
import {
  computerChapterIds, computerKnowledgeIds, computerLabIds, computerProjectIds,
} from '../src/content/computer-roadmap.js';
import { courses, knowledge, projects } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { triangleRaster } from '../src/labs/bench-triangle-raster.js';
import {
  hashIndexCodingCase, hashIndexCodingHref, hashIndexExerciseId,
  knapsackCodingCase, knapsackCodingHref, knapsackExerciseId,
  pathCodingCase, pathCodingHref, pathExerciseId,
  priorityQueueCodingCase, priorityQueueCodingHref, priorityQueueExerciseId,
  readLabCodingCase, readSchedulingCodingCase, storeCompilerCodingCase, storeSchedulingCodingCase, storeTransactionCodingCase,
  projectionCodingCase, projectionCodingHref, projectionExerciseId,
  reductionCodingCase, reductionCodingHref, reductionExerciseId, reductionReplayParameters,
  searchBenchmarkCodingCase, searchBenchmarkCodingHref, searchBenchmarkExerciseId,
  searchCodingCase, searchCodingHref, searchCodingReplay, searchExerciseId, storeSearchCodingCase,
  utf8CodingCase, utf8CodingHref, utf8CodingReplay, utf8ExerciseId,
  sensorLogExerciseId,
  serviceQueueCodingCase, serviceQueueCodingHref,
  stableSortCodingCase, stableSortCodingHref, stableSortExerciseId,
  thresholdCodingCase, thresholdCodingHref, thresholdExerciseId,
} from '../src/tools/coding-lab-bridge.js';
import { algorithmTraces, readTraceInput, readTraceLink, traceModes } from '../src/tools/algorithm-workbench.js';
import { analyzeExpression } from '../src/tools/expression-compiler.js';
import { boundedBufferCodingCase, boundedBufferCodingHref, boundedBufferExercise, boundedBufferPresets,
  boundedBufferReplayHref, boundedBufferResult } from '../src/tools/bounded-buffer.js';
import { dependencyOrderExerciseId, dependencyOrderPresets, dependencyOrderResult } from '../src/tools/dependency-order.js';
import { pipelinePracticeExerciseId, pipelinePracticeResult } from '../src/tools/pipeline-practice.js';
import { eliminationExerciseId, eliminationResult } from '../src/tools/elimination-workbench.js';
import { nearClipExercise, nearClipPresets, nearClipResult } from '../src/tools/near-clipping.js';
import { pcaCodingExpected } from '../src/tools/pca-reconstruction.js';
import { decodeHashIndex, encodeHashIndex } from '../src/tools/hash-index.js';
import { decodePriorityQueue, encodePriorityQueue } from '../src/tools/priority-queue.js';
import { decodeSearchEvidence, encodeSearchEvidence } from '../src/tools/search-benchmark.js';
import { decodeThresholdReplay, encodeThresholdReplay, summarizeThreshold } from '../src/tools/threshold-evaluation.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  codingLanguages, customInputLimit, readCodeDraft, readCodingLanguage, readCustomCodeInput,
  writeCodeDraft, writeCodingLanguage,
} from '../src/tools/coding-workspace.js';

test('并行练习用同一个样本地址恢复输入、工人数与真实实验读数', () => {
  const exercise = codingExercises.find(item => item.id === reductionExerciseId);
  for (const [sizeMode, index] of [['odd', 0], ['power', 1]]) {
    const settings = { exponent: 3, workers: 2, sizeMode };
    const href = reductionCodingHref(settings);
    const token = href.split('/').at(-1);
    const record = reductionCodingCase(token);
    assert.equal(href, '#/code/' + reductionExerciseId + '/trace/3-2-' + sizeMode);
    assert.deepEqual(record.input, exercise.cases[index].input);
    assert.deepEqual(record.expected, exercise.cases[index].expected);
    assert.deepEqual(reductionReplayParameters(record.replay.href.split('/').at(-1)), settings);
    assert.match(codingWorkspacePage(reductionExerciseId, true, token), /运行当前归约设置/u);
  }
  assert.doesNotMatch(codingWorkspacePage(reductionExerciseId), /运行当前归约设置/u);
  assert.equal(reductionCodingCase('3-9-odd'), null);
  assert.equal(reductionCodingCase('3-2-odd\n'), null);
});

test('稳定排序保留同组工单及原位置，回放落在两种排序的终帧', () => {
  const input = readTraceInput('sort', '4，-1，4, 0, -1');
  const [, route, exerciseId, marker, token] = stableSortCodingHref(input).split('/');
  assert.equal(route, 'code');
  assert.equal(exerciseId, stableSortExerciseId);
  assert.equal(marker, 'trace');
  const record = stableSortCodingCase(token);
  assert.deepEqual(record.input.orders, [
    { id: 'T1', priority: 4 }, { id: 'T2', priority: -1 }, { id: 'T3', priority: 4 },
    { id: 'T4', priority: 0 }, { id: 'T5', priority: -1 },
  ]);
  assert.deepEqual(record.expected, ['T2', 'T5', 'T4', 'T1', 'T3']);
  const replay = readTraceLink('sort', record.replay.href.split('/').at(-1));
  assert.deepEqual(replay.input, input);
  const pair = algorithmTraces('sort', replay.input);
  assert.equal(replay.step, Math.max(...pair.map(frames => frames.length)) - 1);
  for (const frames of pair) {
    assert.deepEqual(frames.at(-1).values.map(({ index }) => record.input.orders[index].id), record.expected);
  }
  assert.match(codingWorkspacePage(exerciseId, true, token), /运行本次排序工单/u);
  assert.doesNotMatch(codingWorkspacePage(exerciseId), /运行本次排序工单/u);
  assert.equal(stableSortCodingCase('%'), null);
  assert.equal(stableSortCodingCase(encodeURIComponent(JSON.stringify([input.input, '', 1]))), null);
});

test('校园路线练习与独立枚举和双轨迹终帧一致', () => {
  const exercise = codingExercises.find(item => item.id === pathExerciseId);
  for (const item of exercise.cases) {
    const routeLengths = [];
    const routeCosts = [];
    function visit(current, visited, accumulatedCost) {
      if (current === 'E') {
        routeLengths.push(visited.length - 1);
        routeCosts.push(accumulatedCost);
        return;
      }
      for (const { a, b, weight } of item.input.edges) {
        const next = current === a ? b : current === b ? a : null;
        if (next && !visited.includes(next)) visit(next, [...visited, next], accumulatedCost + weight);
      }
    }
    visit('A', ['A'], 0);
    assert.deepEqual(item.expected, {
      fewestHops: routeLengths.length ? Math.min(...routeLengths) : null,
      leastCost: routeCosts.length ? Math.min(...routeCosts) : null,
    }, item.label);
    const graph = readTraceInput('path', item.input.edges.map(({ a, b, weight }) => a + '-' + b + ':' + weight).join(', '));
    const [hash, route, exerciseId, marker, token] = pathCodingHref(graph).split('/');
    assert.deepEqual([hash, route, exerciseId, marker], ['#', 'code', pathExerciseId, 'trace']);
    const record = pathCodingCase(token);
    assert.deepEqual(record.input, { edges: graph.edges });
    assert.deepEqual(record.expected, item.expected);
    assert.ok(record.replay.href.startsWith('#/algorithm-workbench/path/'));
    const replay = readTraceLink('path', record.replay.href.split('/').at(-1));
    assert.deepEqual(replay.input, graph);
    assert.equal(replay.step, Math.max(...algorithmTraces('path', graph).map(frames => frames.length)) - 1);
    assert.match(codingWorkspacePage(pathExerciseId, true, token), /运行本次校园路线/u);
  }
  assert.equal(pathCodingCase('%'), null);
  assert.equal(pathCodingCase(encodeURIComponent(JSON.stringify(['A-E:1', '', 1]))), null);
  assert.equal(pathCodingCase(encodeURIComponent(JSON.stringify(['e-a:01', '', 0]))), null);
  assert.equal(pathCodingCase(encodeURIComponent(JSON.stringify(['A-B:1, B-A:2', '', 0]))), null);
  assert.doesNotMatch(codingWorkspacePage(pathExerciseId, true, '%'), /运行本次校园路线/u);
  assert.doesNotMatch(codingWorkspacePage(pathExerciseId), /运行本次校园路线/u);
});

test('背包工作台交接同组清单和容量，保留重复物品与零容量', () => {
  const samples = [
    { text: ' 2:5，2:5  1:1 ', capacity: '04', expected: 10 },
    { text: '2:5 2:5 1:1', capacity: '0', expected: 0 },
    { text: '2:5', capacity: '4', expected: 5 },
  ];
  for (const sample of samples) {
    const input = readTraceInput('knapsack', sample.text, sample.capacity);
    const [hash, route, exerciseId, marker, token] = knapsackCodingHref(input).split('/');
    assert.deepEqual([hash, route, exerciseId, marker], ['#', 'code', knapsackExerciseId, 'trace']);
    const record = knapsackCodingCase(token);
    assert.deepEqual(record.input, {
      capacity: Number(sample.capacity),
      items: input.items.map(({ weight, value }) => ({ weight, value })),
    });
    assert.equal(record.expected, sample.expected);
    assert.ok(record.replay.href.startsWith('#/algorithm-workbench/knapsack/'));
    const replay = readTraceLink('knapsack', record.replay.href.split('/').at(-1));
    assert.deepEqual(replay.input, input);
    const pair = algorithmTraces('knapsack', replay.input);
    assert.equal(replay.step, Math.max(...pair.map(trace => trace.length)) - 1);
    assert.deepEqual(pair.map(trace => trace.at(-1).best), [sample.expected, sample.expected]);
    assert.match(codingWorkspacePage(exerciseId, true, token), /运行本次限重清单/u);
  }
  assert.equal(knapsackCodingCase(encodeURIComponent(JSON.stringify(['2:5', '04', 0]))), null);
  assert.equal(knapsackCodingCase(encodeURIComponent(JSON.stringify(['2:5', '4', 2]))), null);
  assert.equal(knapsackCodingCase(encodeURIComponent(JSON.stringify(['2:5', '-1', 0]))), null);
  assert.doesNotMatch(codingWorkspacePage(knapsackExerciseId), /运行本次限重清单/u);
});

test('稳定任务队列保留同组操作、同级顺序和可复用的编号', () => {
  const exercise = codingExercises.find(item => item.id === priorityQueueExerciseId);
  for (const item of exercise.cases) {
    const { operations } = item.input;
    const waiting = [];
    const popped = [];
    for (const operation of operations) {
      if (operation.type === 'push') {
        waiting.push(operation);
        continue;
      }
      if (!waiting.length) {
        popped.push(null);
        continue;
      }
      const index = waiting.reduce((best, task, i) => task.priority < waiting[best].priority ? i : best, 0);
      popped.push(waiting.splice(index, 1)[0].id);
    }
    assert.deepEqual(item.expected, popped, item.label);
    const [hash, route, exerciseId, marker, token] = priorityQueueCodingHref(operations).split('/');
    assert.deepEqual([hash, route, exerciseId, marker], ['#', 'code', priorityQueueExerciseId, 'trace']);
    assert.equal(token, encodePriorityQueue(operations));
    const record = priorityQueueCodingCase(token);
    assert.deepEqual(record.input, item.input);
    assert.deepEqual(record.expected, item.expected);
    assert.ok(record.replay.href.startsWith('#/experiments/priorityQueue/replay/'));
    assert.deepEqual(decodePriorityQueue(record.replay.href.split('/').at(-1)), operations);
    const page = codingWorkspacePage(exerciseId, true, token);
    assert.ok(page.includes('data-coding-sample="' + token + '"'));
    assert.match(page, /运行本次任务序列/u);
  }
  const token = encodePriorityQueue(exercise.cases[0].input.operations);
  const lowerCaseId = encodeURIComponent(decodeURIComponent(token).replace('Z3', 'z3'));
  assert.throws(() => priorityQueueCodingHref([]), RangeError);
  assert.equal(priorityQueueCodingCase(lowerCaseId), null);
  assert.equal(priorityQueueCodingCase('%'), null);
  assert.equal(priorityQueueCodingCase(undefined), null);
  assert.doesNotMatch(codingWorkspacePage(priorityQueueExerciseId, true, '%'), /运行本次任务序列/u);
  assert.doesNotMatch(codingWorkspacePage(priorityQueueExerciseId), /运行本次任务序列/u);
});

test('快递柜索引练习和实验返回一致的探查数、槽号和查询结果', () => {
  const exercise = codingExercises.find(item => item.id === hashIndexExerciseId);
  for (const item of exercise.cases) {
    const { capacity, operations } = item.input;
    const live = new Map();
    const used = new Set();
    const report = operations.map(operation => {
      const order = Array.from({ length:capacity }, (_, index) => (operation.key % capacity + capacity + index) % capacity);
      const hit = order.findIndex(slot => live.get(slot)?.key === operation.key);
      const empty = order.findIndex(slot => !used.has(slot));
      const probes = hit >= 0 ? hit + 1 : empty >= 0 ? empty + 1 : capacity;
      const match = hit >= 0 ? order[hit] : undefined;
      if (operation.type === 'get') return { probes, result:live.get(match)?.value ?? null };
      if (operation.type === 'delete') return { probes, result:live.delete(match) };
      const target = match ?? order.slice(0, probes).find(slot => !live.has(slot));
      if (target !== undefined) {
        used.add(target);
        live.set(target, operation);
      }
      return { probes, result:target ?? null };
    });
    assert.deepEqual(item.expected, report, item.label);
    const [hash, route, exerciseId, marker, token] = hashIndexCodingHref(item.input).split('/');
    assert.deepEqual([hash, route, exerciseId, marker], ['#', 'code', hashIndexExerciseId, 'trace']);
    assert.equal(token, encodeHashIndex(item.input));
    const record = hashIndexCodingCase(token);
    assert.deepEqual(record.input, item.input);
    assert.deepEqual(record.expected, item.expected);
    assert.equal(record.replay.href, '#/experiments/hashIndex/replay/' + token);
    assert.deepEqual(decodeHashIndex(record.replay.href.split('/').at(-1)), item.input);
    const page = codingWorkspacePage(exerciseId, true, token);
    assert.ok(page.includes('data-coding-sample="' + token + '"'));
    assert.match(page, /运行本次索引操作/u);
  }
  const [capacity, commands] = JSON.parse(decodeURIComponent(encodeHashIndex(exercise.cases[0].input)));
  assert.throws(() => hashIndexCodingHref({ capacity:2, operations:[] }), RangeError);
  assert.equal(hashIndexCodingCase(encodeURIComponent(JSON.stringify([capacity, commands + '\n']))), null);
  assert.equal(hashIndexCodingCase('%'), null);
  assert.equal(hashIndexCodingCase(undefined), null);
  assert.doesNotMatch(codingWorkspacePage(hashIndexExerciseId, true, '%'), /运行本次索引操作/u);
  assert.doesNotMatch(codingWorkspacePage(hashIndexExerciseId), /运行本次索引操作/u);
});

test('实测配对保留轮次顺序，候选计入准备时间并原样回放证据', () => {
  const config = { size:128, queries:16, seed:37, distribution:'duplicates', targets:'mixed', pairs:4 };
  const rounds = [
    { order:'AB', linear:9, build:3, binary:5 },
    { order:'BA', linear:2, build:1, binary:1 },
    { order:'AB', linear:1000000000, build:1000000000, binary:1000000000 },
    { order:'BA', linear:21, build:4, binary:14 },
  ];
  const evidence = { config, rounds };
  const [hash, route, id, marker, token] = searchBenchmarkCodingHref(evidence).split('/');
  assert.deepEqual([hash, route, id, marker], ['#', 'code', searchBenchmarkExerciseId, 'trace']);
  assert.equal(token, encodeSearchEvidence(evidence));
  const record = searchBenchmarkCodingCase(token);
  assert.deepEqual(record.input, { baseline:[9, 2, 1000000000, 21], candidate:[8, 2, 2000000000, 18], unit:'us' });
  assert.deepEqual(record.expected, { medianDelta:-0.5, faster:2, equal:1, slower:1 });
  assert.equal(record.replay.href, '#/experiments/searchBenchmark/replay/' + token);
  assert.deepEqual(decodeSearchEvidence(record.replay.href.split('/').at(-1)), evidence);
  const page = codingWorkspacePage(id, true, token);
  assert.ok(page.includes('data-coding-sample="' + token + '"'));
  assert.match(page, /运行本次实测配对/u);
  assert.equal(searchBenchmarkCodingCase('%'), null);
  assert.equal(searchBenchmarkCodingCase(encodeURIComponent(decodeURIComponent(token) + ' ')), null);
  assert.equal(searchBenchmarkCodingCase(undefined), null);
  assert.doesNotMatch(codingWorkspacePage(id, true, '%'), /运行本次实测配对/u);
  assert.doesNotMatch(codingWorkspacePage(id), /运行本次实测配对/u);
});

function thresholdAuditReference({ rows, threshold, fpCost, fnCost }) {
  function counts(subset) {
    const predictedPositive = subset.filter(row => row.score >= threshold);
    const predictedNegative = subset.filter(row => row.score < threshold);
    const tp = predictedPositive.filter(row => row.actual === 1).length;
    const fp = predictedPositive.length - tp;
    const tn = predictedNegative.filter(row => row.actual === 0).length;
    const fn = predictedNegative.length - tn;
    return { tp, fp, tn, fn, cost:fp * fpCost + fn * fnCost };
  }
  return {
    overall: counts(rows),
    groups: ['web', 'mail'].map(group => ({ group, ...counts(rows.filter(row => row.group === group)) })),
  };
}

test('阈值核算覆盖边界分数、空渠道、两类误判和加权总成本', () => {
  const exercise = codingExercises.find(item => item.id === thresholdExerciseId);
  assert.equal(exercise.level, 'research');
  for (const item of exercise.cases) {
    assert.deepEqual(item.expected, thresholdAuditReference(item.input), item.label);
  }
});

test('校准和锁定测试的阈值、成本与原样本通过代码和回放链接往返', () => {
  const base = { threshold:60, fpCost:1, fnCost:3 };
  for (const [caseId, split, expectedOverall] of [
    ['steady', 'validation', { tp:6, fp:1, tn:5, fn:0, cost:1 }],
    ['shift', 'test', { tp:5, fp:2, tn:4, fn:1, cost:5 }],
  ]) {
    const config = { caseId, ...base, split };
    const [hash, route, id, marker, token] = thresholdCodingHref(config).split('/');
    assert.deepEqual([hash, route, id, marker], ['#', 'code', thresholdExerciseId, 'trace']);
    assert.equal(token, encodeThresholdReplay(config));
    const record = thresholdCodingCase(token);
    assert.deepEqual(record.input, { rows:summarizeThreshold(config).rows, ...base });
    assert.ok(record.input.rows.every(row => Object.keys(row).length === 4));
    assert.deepEqual(record.expected, thresholdAuditReference(record.input));
    assert.deepEqual(record.expected.overall, expectedOverall);
    assert.equal(record.replay.href, '#/experiments/thresholdEvaluation/replay/' + token);
    assert.deepEqual(decodeThresholdReplay(record.replay.href.split('/').at(-1)), config);
    const page = codingWorkspacePage(id, true, token);
    assert.ok(page.includes('data-coding-sample="' + token + '"'));
    assert.match(page, /运行本次阈值样本/u);
  }
  assert.throws(() => thresholdCodingHref({ caseId:'steady', ...base, split:'validation', threshold:-1 }), RangeError);
  assert.equal(thresholdCodingCase('%'), null);
  assert.equal(thresholdCodingCase(undefined), null);
  assert.doesNotMatch(codingWorkspacePage(thresholdExerciseId, true, '%'), /运行本次阈值样本/u);
  assert.doesNotMatch(codingWorkspacePage(thresholdExerciseId), /运行本次阈值样本/u);
});

test('自定义输入保留真实 JSON 数据，并可纠正格式与数值错误',()=>{
  assert.deepEqual(readCustomCodeInput('{"minutes":[12,8]}'),{input:{minutes:[12,8]}});
  assert.deepEqual(readCustomCodeInput('null'),{input:null});
  assert.deepEqual(readCustomCodeInput('[false,0,"字"]'),{input:[false,0,'字']});
  assert.match(readCustomCodeInput(' ').error,/请输入/);
  assert.match(readCustomCodeInput('{"minutes":[12,]}').error,/格式/);
  assert.match(readCustomCodeInput('{"minutes":[1e999]}').error,/数值范围/);
  assert.match(readCustomCodeInput(' '.repeat(customInputLimit+1)).error,/长度/);
  const html=codingWorkspacePage('study-minutes');
  assert.ok(html.indexOf('data-code-run="example"')<html.indexOf('data-code-source'));
  assert.match(html,/data-code-custom-input/);
});

test('每道题顶部可回编程题目录，保留章节练习入口与实验快照', () => {
  for (const exercise of codingExercises) {
    const html = codingWorkspacePage(exercise.id);
    const navigation = html.match(/<nav class="cw-hero-nav"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
    assert.match(navigation, /data-coding-catalogue-return href="#\/code\/catalogue"/u, exercise.id);
    assert.match(navigation, /href="#\/practice\/cs">章节练习/u, exercise.id);
  }
  const back = '#/code/catalogue/foundation?query=UTF-8';
  const trace = codingWorkspacePage('utf8-byte-budget', true, 'accent', { catalogueHref: back });
  assert.ok(trace.includes('data-coding-catalogue-return href="' + back + '"'));
  assert.match(trace, /data-coding-sample="accent"/u);
  assert.match(trace, /运行当前文字/u);
  assert.match(codingWorkspacePage('unknown-code'), /href="#\/code\/catalogue">返回题目目录/u);
  assert.match(codingWorkspacePage('study-minutes', false, undefined, { catalogueHref: '#/code/study-minutes' }),
    /data-coding-catalogue-return href="#\/code\/catalogue"/u);
});

test('编程练习保留两种学习方式，代码卡片先打开题目目录', async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => null } });
  try {
    const { practice } = await import('../src/pages/practice.js');
    const html = practice();
    const paths = html.match(/<div class="pw-path-choices"[^>]*>([\s\S]*?)<\/section><\/div>/u)?.[1];
    assert.match(paths, /<h2>写代码解题<\/h2>/u);
    assert.match(paths, /href="#\/code\/catalogue">打开题目目录/u);
    assert.match(paths, /<h2>按章节练习<\/h2>/u);
    assert.match(paths, /data-action="practice-course-focus"\s*>选一门课/u);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else delete globalThis.document;
  }
});

test('编程练习从基础走向算法、系统与科研，每道题有可运行的模板、样例和额外检查', () => {
  assert.deepEqual([...new Set(codingExercises.map(item => item.level))], ['foundation', 'algorithms', 'systems', 'research']);
  assert.equal(new Set(codingExercises.map(item => item.id)).size, codingExercises.length);

  for (const item of codingExercises) {
    assert.match(item.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
    for (const field of ['title', 'summary', 'task', 'input', 'output']) {
      assert.ok(item[field].trim(), item.id + '/' + field);
    }
    for (const field of ['constraints', 'pseudocode', 'hints']) {
      assert.ok(item[field].length >= 2, item.id + '/' + field);
    }
    assert.match(item.starters.javascript, /^function solve\(input\)/u);
    assert.match(item.starters.python, /^def solve\(input\):/u);

    const publicCases = item.cases.filter(entry => entry.example);
    const extraCases = item.cases.filter(entry => !entry.example);
    assert.ok(publicCases.length >= 2 && extraCases.length >= 3, item.id);
    assert.equal(new Set(item.cases.map(entry => entry.label)).size, item.cases.length, item.id);
    assert.equal(new Set(item.cases.map(entry => JSON.stringify(entry.input))).size, item.cases.length, item.id);
    for (const entry of item.cases) {
      assert.equal(typeof entry.example, 'boolean', item.id + '/' + entry.label);
      assert.deepEqual(JSON.parse(JSON.stringify(entry.input)), entry.input, item.id + '/' + entry.label);
      assert.deepEqual(JSON.parse(JSON.stringify(entry.expected)), entry.expected, item.id + '/' + entry.label);
    }
  }
});

test('入门题保留整数签名，支持的结构化练习共用五种语言的用例', () => {
  const parameters = new Map([
    ['study-minutes', ['minutes', 'bound']],
    ['filtered-study-minutes', ['minutes', 'minMinutes']],
    ['first-sensor-reading', ['readings', 'target']],
  ]);
  const structuredIds = new Set(['array-byte-address', 'stable-work-order', 'campus-route-costs', 'astar-reopen', 'service-queue',
    'graph-route-bfs', 'graph-route-traversal', 'project-dependency-order', 'stable-dispatch-queue', 'parcel-hash-index', 'knapsack-capacity-limit',
    'affine-transform-replay', 'camera-grid-projection', 'near-plane-clip', 'raster-coverage-audit', 'depth-buffer-replay', 'diffuse-lighting',
    'device-occupancy-intervals', 'logic-gate-trace', 'audit-cpu-pipeline', 'direct-cache-trace', 'page-fault-counter', 'scheduler-log-metrics',
    'bounded-buffer-wakeup', 'group-split-audit', 'pivot-linear-system', 'sensor-pca-reconstruction', 'report-save-recovery',
    'study-service-query', 'study-service-retry', 'study-service-release']);
  for (const exercise of codingExercises) {
    const argumentsForTask = parameters.get(exercise.id);
    const structured = structuredIds.has(exercise.id);
    assert.deepEqual(Object.keys(exercise.starters), argumentsForTask || structured
      ? Object.keys(codingLanguages)
      : ['javascript', 'python']);
    if (structured) {
      assert.equal(nativeCaseFormat(exercise.id), 'json');
      assert.match(exercise.starters.java, /public static Json solve\(Json input\)/u);
      for (const language of ['c', 'cpp']) {
        assert.match(exercise.starters[language], /#include "shiji-json\.h"[\s\S]*Json \*solve\(const Json \*input\)/u);
      }
      for (const entry of exercise.cases) {
        assert.deepEqual(copyNativeCase(exercise.id, entry), entry);
        const encoded = encodeNativeCaseInput(exercise.id, entry.input);
        assert.equal(encoded.split('\n').length, 2, exercise.id);
        assert.deepEqual(JSON.parse(encoded), entry.input);
      }
    }
    if (!argumentsForTask) continue;
    const [values,bound] = argumentsForTask;
    const signature = source => source.replace(/\s+/gu, '');
    assert.ok(signature(exercise.starters.java).includes(signature('public static long solve(long[] ' + values + ', long ' + bound + ')')));
    assert.ok(signature(exercise.starters.c).includes(signature('int64_t solve(const int64_t *' + values + ', int length, int64_t ' + bound + ')')));
    assert.ok(signature(exercise.starters.cpp).includes(signature('std::int64_t solve(const std::vector<std::int64_t>& ' + values + ', std::int64_t ' + bound + ')')));
    for (const entry of exercise.cases) {
      assert.ok(entry.input[values].every(Number.isSafeInteger), exercise.id);
      if (bound !== 'bound') assert.ok(Number.isSafeInteger(entry.input[bound]), exercise.id);
      assert.ok(Number.isSafeInteger(entry.expected), exercise.id);
    }
  }
});

test('FIFO 实验用已接收和发出的包生成练习，保留丢弃后的缺号和当前步骤', () => {
  const parameters = { mode: 'fixed', initialRate: 8, service: 2, capacity: 6 };
  const href = serviceQueueCodingHref(parameters, 25);
  const token = href.split('/').at(-1);
  assert.equal(href, '#/code/service-queue/trace/fixed-8-2-6-25');
  const item = serviceQueueCodingCase(token);
  assert.deepEqual(item.input.commands, [
    ...['P1','P2','P3','P4','P5','P6'].map(id => ['join',id]), ['serve'], ['serve'],
    ['join','P9'], ['join','P10'], ['serve'], ['serve'],
  ]);
  assert.deepEqual(item.expected, { served: ['P1','P2','P3','P4'], waiting: ['P5','P6','P9','P10'] });
  assert.equal(item.replay.href, '#/experiments/queueFeedback/replay/fixed-8-2-6/25');
  assert.deepEqual(serviceQueueCodingCase('fixed-8-2-6-11').expected, { served: [], waiting: [] });
  for (const invalid of ['fixed-8-2-6-217', 'fixed-8-2-06-24', 'fixed-0-2-6-24', 'fixed-8-2-6-024']) {
    assert.equal(serviceQueueCodingCase(invalid), null);
  }
});

test('算法判题接收 Unicode 和空值，拒绝题意之外的值与不安全整数', () => {
  const input = { commands: [['join', '图表 🧪'], ['serve'], ['serve']] };
  assert.deepEqual(copyNativeCase('service-queue', {
    label: '空队列与中文', input, expected: { served: ['图表 🧪', null], waiting: [] },
  }).input, input);
  assert.equal(encodeNativeCaseInput('service-queue', { commands: [['join']] }), null);
  assert.equal(encodeNativeCaseInput('knapsack-capacity-limit', { capacity: 161, items: [] }), null);
  assert.equal(encodeNativeCaseInput('stable-work-order', { orders: [{ id: 'A', priority: 2 ** 53 }] }), null);
  assert.equal(encodeNativeCaseInput('campus-route-costs', {
    edges: [{a:'A',b:'B',weight:0}, {a:'B',b:'A',weight:2}],
  }), null);
});

test('项目依赖题复用两张实验图，原生判题接受自环并拒绝重复或越界的有向边', () => {
  const exercise = codingExercises.find(item => item.id === dependencyOrderExerciseId);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-graphs/cs-graphs-4',
    graph: '#/map/node/n-cs-graphs-4',
    lab: '#/experiments/dependencyOrder',
  });
  assert.deepEqual(exercise.cases.filter(item => item.example).map(item => item.input),
    dependencyOrderPresets.slice(0, 2).map(preset => preset.input));
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(dependencyOrderResult(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(exercise.id, input)), input, label);
  }
  assert.equal(encodeNativeCaseInput(exercise.id, { count:1, edges:[[0,0]] }), '{"count":1,"edges":[[0,0]]}\n');
  for (const input of [
    { count:0, edges:[] }, { count:9, edges:[] }, { count:'3', edges:[] },
    { count:3, edges:[[0,2],[0,2]] }, { count:3, edges:[[0,3]] },
    { count:3, edges:[[0,-1]] }, { count:3, edges:[[0]] }, { count:3, edges:[[0,'2']] },
  ]) {
    assert.equal(encodeNativeCaseInput(exercise.id, input), null);
    assert.equal(dependencyOrderResult(input), null);
  }
});

test('流水线题的公开和改写程序用同一时序判分，原生运行保留布尔与空值', () => {
  const exercise = codingExercises.find(item => item.id === pipelinePracticeExerciseId);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-architecture/cs-architecture-5',
    graph: '#/map/node/n-cs-architecture-5',
    lab: '#/experiments/pipelineCycle',
  });
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(pipelinePracticeResult(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(exercise.id, input)), input, label);
  }
  assert.match(exercise.starters.java,/input\.get\("forward"\)\.asBoolean\(\)/u);
  assert.match(exercise.starters.c,/json_boolean_value\(json_get\(input, "forward"\)\)/u);
  assert.match(exercise.starters.cpp,/json_boolean_value\(json_get\(input, "singlePort"\)\)/u);

  const input = exercise.cases[1].input;
  const change = (at, fields) => ({ ...input, program:input.program.map((row,index)=>index===at ? {...row,...fields} : row) });
  for (const invalid of [
    { ...input, forward:1 }, { ...input, singlePort:'false' },
    { ...input, program:[] }, { ...input, program:Array(9).fill(input.program[0]) },
    change(0,{kind:'other'}), change(0,{reads:[16]}), change(0,{reads:[1,2,3]}),
    change(0,{write:null}), change(0,{target:4}), change(1,{write:0}), change(1,{target:2}),
    change(1,{target:6}), change(2,{target:5}), change(2,{write:0}),
  ]) assert.equal(encodeNativeCaseInput(exercise.id, invalid), null);
});

test('缓冲区题区分空取和满写，原生输入遵守缓冲容量与步数边界', () => {
  const id = boundedBufferExercise;
  const exercise = codingExercises.find(item => item.id === id);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-concurrent/cs-concurrent-bounded-buffer',
    graph: '#/map/node/n-cs-concurrent-bounded-buffer',
    lab: '#/experiments/boundedBuffer',
  });
  assert.equal(exercise.cases.filter(item => item.example).length, 4);
  const [emptyWithWhile, emptyWithIf, fullWithWhile, fullWithIf] = exercise.cases;
  assert.deepEqual(emptyWithWhile.input, boundedBufferPresets[0].input);
  assert.deepEqual(fullWithWhile.input, boundedBufferPresets[1].input);
  assert.deepEqual(emptyWithWhile.input.schedule, emptyWithIf.input.schedule);
  assert.deepEqual(fullWithWhile.input.schedule, fullWithIf.input.schedule);
  assert.deepEqual(emptyWithWhile.expected.phases, [0,2,0,0]);
  assert.deepEqual(emptyWithIf.expected.faults, [[12,1]]);
  assert.deepEqual(fullWithWhile.expected.phases, [0,0,0,2]);
  assert.deepEqual(fullWithIf.expected.faults, [[12,3]]);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(boundedBufferResult(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)), input, label);
  }
  const input = exercise.cases[0].input;
  const token = boundedBufferCodingHref(input, 6).split('/').at(-1);
  const bridge = boundedBufferCodingCase(token);
  assert.deepEqual(bridge.input, input);
  assert.deepEqual(bridge.expected, emptyWithWhile.expected);
  assert.equal(bridge.replay.href, boundedBufferReplayHref(input, 6));
  for (const invalid of [
    { ...input, capacity:0 }, { ...input, capacity:5 }, { ...input, capacity:'1' }, { ...input, capacity:2.5 },
    { ...input, initial: [0,20] }, { ...input, initial: [-1] }, { ...input, initial: [21] },
    { ...input, initial: [0.5] }, { ...input, initial: [null] }, { ...input, initial: null }, { ...input, initial: Array(1) },
    { ...input, schedule: Array(27).fill(2) }, { ...input, schedule: [4] }, { ...input, schedule: [-1] },
    { ...input, schedule: ['0'] }, { ...input, schedule: [0.5] }, { ...input, schedule: null }, { ...input, schedule: Array(1) },
    { ...input, mode:true }, { ...input, mode:'for' },
  ]) {
    assert.equal(encodeNativeCaseInput(id, invalid), null);
    assert.equal(boundedBufferResult(invalid), null);
  }
});

test('报告落盘题逐步覆盖两种写入方式，原生输入拒绝无效方法和中断点', () => {
  const id = 'report-save-recovery';
  const exercise = codingExercises.find(item => item.id === id);
  assert.equal(exercise.level, 'systems');
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-file-systems/cs-file-systems-cache-and-flush',
    graph: '#/map/node/n-cs-file-systems-cache-and-flush',
    lab: '#/experiments/reportSave/from/n-cs-file-systems-cache-and-flush',
  });
  for (const [method, durable, finished] of [['overwrite', 4, 5], ['replace', 5, 6]]) {
    const cases = exercise.cases.filter(item => item.input.method === method).sort((a, b) => a.input.stop - b.input.stop);
    assert.deepEqual(cases.map(item => item.input.stop), Array.from({ length: finished + 1 }, (_, step) => step));
    for (const { input, expected } of cases) {
      const direct = method === 'overwrite';
      const { stop } = input;
      const versions = ['old', 'empty', 'partial', 'new'];
      const visible = direct ? versions[Math.min(stop, 3)] : versions[stop < 4 ? 0 : 3];
      const ready = stop >= durable;
      const recovered = ready ? ['new']
        : direct ? versions.slice(0, stop + 1) : stop < durable - 1 ? ['old'] : ['old', 'new'];
      assert.deepEqual(expected, { visible, recovered, ready, acknowledged: stop === finished });
      assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)), input);
    }
  }
  for (const invalid of [
    {}, { method: 'overwrite', stop: 6 }, { method: 'replace', stop: 7 }, { method: 'replace', stop: -1 },
    { method: 'replace', stop: '4' }, { method: 'overwrite', stop: 1.5 }, { method: '__proto__', stop: 0 },
  ]) assert.equal(encodeNativeCaseInput(id, invalid), null);
});

test('部分主元题判分覆盖正负数舍入、退化和各阶段的数值上限', () => {
  const exercise = codingExercises.find(item => item.id === eliminationExerciseId);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/math-numerical-linear/math-numerical-linear-pivoted-elimination',
    graph: '#/map/node/n-math-numerical-linear-pivoted-elimination',
    lab: '#/experiments/gaussianElimination',
  });
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(eliminationResult(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(eliminationExerciseId, input)), input, label);
  }
  const input = exercise.cases[0].input;
  for (const invalid of [
    { ...input, strategy:'pivot' }, { ...input, digits:4 }, { ...input, digits:'2' },
    { ...input, rows:[] }, { ...input, rows:[[1,2,3]] },
    { ...input, rows:[[0,1,4],[0,2]] }, { ...input, rows:[[0,1,4],[0,2,1,3]] },
    { ...input, rows:[[24001,1,4],[0,2,3]] }, { ...input, rows:[[-24001,1,4],[0,2,3]] },
    { ...input, rows:[['1000',1,4],[0,2,3]] }, { ...input, rows:[[1.2,1,4],[0,2,3]] },
  ]) assert.equal(encodeNativeCaseInput(eliminationExerciseId, invalid), null);
});

test('近裁剪题复算精确交点、透视投影与三角分片，原生输入遵守相机边界', () => {
  const exercise = codingExercises.find(item => item.id === nearClipExercise);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-graphics/cs-graphics-near-clipping',
    graph: '#/map/node/n-cs-graphics-near-clipping',
    lab: '#/experiments/nearClipping',
  });
  assert.deepEqual(exercise.cases[0].input, nearClipPresets[0].input);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(nearClipResult(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(nearClipExercise, input)), input, label);
  }
  const input = exercise.cases[0].input;
  const otherVertices = ([x,y,z]) => ({ ...input, vertices:[[x,y,z], ...input.vertices.slice(1)] });
  for (const invalid of [
    { ...input, near:0 }, { ...input, near:7 }, { ...input, near:'2' },
    { ...input, vertices:[] }, { ...input, vertices:input.vertices.slice(1) },
    { ...input, vertices:[...input.vertices,input.vertices[0]] },
    { ...input, vertices:[[0,0], ...input.vertices.slice(1)] },
    otherVertices([-13,0,3]), otherVertices([0,13,3]), otherVertices([0,0,-9]), otherVertices([0,0,17]),
    otherVertices([0,0,3.5]), otherVertices([0,'1',3]),
  ]) assert.equal(encodeNativeCaseInput(nearClipExercise, invalid), null);
});

test('主成分题按约定核对六种重建及原生输入的边界', () => {
  const id = 'sensor-pca-reconstruction';
  const exercise = codingExercises.find(item => item.id === id);
  assert.equal(exercise.level, 'research');
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/data-dimension/data-dimension-reconstruction',
    graph: '#/map/node/n-data-dimension-reconstruction',
    lab: '#/experiments/pca/from/n-data-dimension-reconstruction',
  });
  assert.equal(exercise.cases.length, 6);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(pcaCodingExpected(input), expected, label);
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)), input);
  }
  const maximum = { points: Array.from({ length: 12 }, () => [-30, 30]), probe: [30, -30], components: 2, ddof: 1 };
  assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, maximum)), maximum);
  for (const invalid of [
    { ...maximum, points: [maximum.points[0]] },
    { ...maximum, points: [...maximum.points, [0, 0]] },
    { ...maximum, points: [[0, 31], [1, 2]] },
    { ...maximum, probe: [0, 0, 0] },
    { ...maximum, probe: ['0', 0] },
    { ...maximum, probe: [0, 0.125] },
    { ...maximum, components: 0 },
    { ...maximum, ddof: 2 },
  ]) assert.equal(encodeNativeCaseInput(id, invalid), null);
});

test('分组划分核对固定测试集、组标签和按测试顺序输出', () => {
  const id = 'group-split-audit';
  const exercise = codingExercises.find(item => item.id === id);
  assert.equal(exercise.level, 'research');
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/data-validation/validation-folds',
    graph: '#/map/node/a-validation-folds',
    lab: '#/experiments/groupedValidation/from/a-validation-folds',
  });
  assert.equal(exercise.cases.length, 6);
  const [byRecord, byGroup] = exercise.cases;
  assert.ok(byRecord.example && byGroup.example);
  assert.deepEqual(byRecord.input.test, ['C2', 'C3', 'D2', 'D3']);
  assert.deepEqual(byRecord.input.test, byGroup.input.test);
  assert.equal(byRecord.input.train.length, byGroup.input.train.length);
  assert.deepEqual([byRecord.expected.correct, byGroup.expected.correct], [4, 2]);
  for (const { input, expected } of exercise.cases) {
    const testRows = input.test.map(id => input.records.find(row => row.id === id));
    const trainingRows = input.records.filter(row => input.train.includes(row.id));
    const predictions = testRows.map(({ group }) => trainingRows.find(row => row.group === group)?.label ?? input.fallback);
    const sharedGroups = testRows.map(row => row.group).filter((group, index, groups) =>
      groups.indexOf(group) === index && trainingRows.some(row => row.group === group));
    const correct = predictions.filter((value, index) => value === testRows[index].label).length;
    assert.deepEqual(expected, { sharedGroups, predictions, correct, tested: testRows.length });
  }

  const unicode = '🐁'.repeat(12);
  const records = [{ id: unicode, group: '__proto__', label: 0 }, { id: '测点\u0000一', group: '__proto__', label: 0 }];
  const input = { records, train: [unicode], test: ['测点\u0000一'], fallback: 1 };
  assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)), input);
  const maximum = { records: Array.from({ length: 48 }, (_, i) => ({ id: String(i), group: 'A', label: 0 })),
    train: ['0'], test: ['47'], fallback: 1 };
  assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, maximum)), maximum);
  for (const invalid of [
    { ...maximum, records: [...maximum.records, { id: '48', group: 'A', label: 0 }] },
    { ...input, fallback: true }, { ...input, train: ['unknown'] },
    { ...input, train: [unicode, unicode] }, { ...input, test: [unicode] },
    { ...input, test: ['测点\u0000一', '测点\u0000一'] },
    { ...input, records: [records[0], records[0]] },
    { ...input, records: [records[0], { ...records[1], label: 1 }] },
    { ...input, records: [{ ...records[0], id: '\uD800' }, records[1]] },
    { ...input, records: [{ ...records[0], group: unicode + '鼠' }, records[1]] },
  ]) assert.equal(encodeNativeCaseInput(id, invalid), null);
});

test('预约用例逐分钟核对占用和冲突，保留半开边界和输入次序', () => {
  const id = 'device-occupancy-intervals';
  const exercise = codingExercises.find(item => item.id === id);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-program-design/cs-program-design-interval-case',
    graph: '#/map/node/n-cs-program-design-interval-case',
    lab: '#/experiments/intervalMerge/from/n-cs-program-design-interval-case',
  });
  assert.equal(exercise.cases.length, 6);
  for (const { input, expected } of exercise.cases) {
    const { appointments } = input;
    const ranges = [];
    let occupied = 0;
    let overlap = 0;
    for (let minute = 0; minute < 1440; minute++) {
      const active = appointments.filter(([start, end]) => start <= minute && minute < end).length;
      if (active === 0) continue;
      occupied++;
      if (active >= 2) overlap++;
      const range = ranges.at(-1);
      if (range?.[1] === minute) range[1] = minute + 1;
      else ranges.push([minute, minute + 1]);
    }
    assert.deepEqual(expected, { ranges, occupied, overlap });
    assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, input)).appointments, appointments);
  }
  const maximum = { appointments: Array.from({ length: 48 }, () => [0, 1440]) };
  assert.deepEqual(JSON.parse(encodeNativeCaseInput(id, maximum)), maximum);
  for (const appointments of [
    [...maximum.appointments, [0, 1]],
    [[-1, 1]], [[0, 1441]], [[2, 2]], [[9, 3]], [[0.5, 2]], [[null, 1]], [[0, 1, 2]],
  ]) assert.equal(encodeNativeCaseInput(id, { appointments }), null);
});

test('真值表用例覆盖六组输入和逐项判题边界', () => {
  const id = 'logic-gate-trace';
  const exercise = codingExercises.find(item => item.id === id);
  assert.deepEqual(exercise.links, {
    lesson: '#/learn/cs-digital/digital-logic',
    graph: '#/map/node/a-digital-logic',
    lab: '#/experiments/gates/from/a-digital-logic',
  });
  assert.equal(exercise.cases.length, 6);
  const examples = exercise.cases.filter(item => item.example);
  assert.deepEqual(examples[0].input.inputs.map(row => row.join('')),
    ['000', '001', '010', '011', '100', '101', '110', '111']);
  assert.deepEqual(examples[1].input.inputs, examples[2].input.inputs);
  assert.deepEqual([examples[1].expected[0].first, examples[2].expected[0].first], [1, 0]);
  const firstGate = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] };
  for (const { input: { gate, inputs }, expected } of exercise.cases) {
    assert.deepEqual(expected, inputs.map(([a, b, c]) => {
      const first = firstGate[gate][2 * a + b];
      return { first, output: c === 1 ? 1 - first : first };
    }));
  }
  for (const input of [
    { gate: 'NOT', inputs: [] },
    { gate: 'AND', inputs: [[0, 1]] },
    { gate: 'AND', inputs: [[0, 1, 2]] },
    { gate: 'AND', inputs: [[false, 1, 0]] },
    { gate: 'AND', inputs: [[0, '1', 0]] },
    { gate: 'AND', inputs: Array.from({ length: 25 }, () => [0, 0, 0]) },
  ]) assert.equal(encodeNativeCaseInput(id, input), null);
});

test('系统判题接受空日志、边界整数和 Unicode 标识，拒绝无效记录', () => {
  const cache = 'direct-cache-trace';
  const paging = 'page-fault-counter';
  const schedule = 'scheduler-log-metrics';
  const max = Number.MAX_SAFE_INTEGER;
  const id = '任务🧪\n1';
  const correct = {
    jobs: [{ id, arrival: max - 2 }],
    runs: [{ id, start: max - 2, end: max - 1 }, { id, start: max - 1, end: max }],
  };
  for (const [exercise, input] of [
    [cache, { lineBytes: 2, addresses: Array(64).fill(63) }],
    [paging, { capacity: 8, pages: Array(60).fill(31) }],
    [schedule, correct],
    [schedule, { jobs: [], runs: [] }],
  ]) assert.deepEqual(JSON.parse(encodeNativeCaseInput(exercise, input)), input);
  for (const [exercise, input] of [
    [cache, { lineBytes: 3, addresses: [] }],
    [cache, { lineBytes: 8, addresses: [64] }],
    [cache, { lineBytes: 8, addresses: Array(65).fill(0) }],
    [paging, { capacity: 0, pages: [] }],
    [paging, { capacity: 8, pages: [32] }],
    [paging, { capacity: 8, pages: Array(61).fill(0) }],
    [schedule, { ...correct, jobs: [...correct.jobs, ...correct.jobs] }],
    [schedule, { ...correct, runs: [] }],
    [schedule, { ...correct, runs: [...correct.runs].reverse() }],
    [schedule, { ...correct, runs: [{ id: '未知', start: max - 1, end: max }] }],
    [schedule, { ...correct, runs: [{ id, start: max, end: max + 1 }] }],
    [schedule, { ...correct, runs: [{ id, start: 0.5, end: 2 }] }],
  ]) assert.equal(encodeNativeCaseInput(exercise, input), null);
});

test('空间判题保留真实小数和极端尺度，允许完整 16×16 遮挡用例', () => {
  const lighting = {normal:[0,0,1e-200], light:[0,3e200,4e200], material:[1,.5,.25], strength:.5};
  assert.deepEqual(JSON.parse(encodeNativeCaseInput('diffuse-lighting',lighting)),lighting);
  assert.equal(encodeNativeCaseInput('diffuse-lighting',{...lighting,normal:[0,0,0]}),null);
  assert.equal(encodeNativeCaseInput('diffuse-lighting',{...lighting,material:[1,.5,1.1]}),null);
  const fragments = Array.from({length:512}, (_, index) => ({
    x:index%16, y:Math.floor(index/16)%16, id:'观测面 🧪', depth:[998999,999999],
  }));
  const input = {width:16,height:16,rule:'less',fragments};
  const source = JSON.stringify(input);
  assert.ok(source.length>12000);
  assert.deepEqual(readCustomCodeInput(source,'depth-buffer-replay').input,input);
  assert.equal(typeof readCustomCodeInput(source).error,'string');
  assert.deepEqual(JSON.parse(encodeNativeCaseInput('depth-buffer-replay',input)),input);
  assert.equal(encodeNativeCaseInput('depth-buffer-replay',{...input,width:0}),null);
  assert.equal(encodeNativeCaseInput('raster-coverage-audit',{reference:[1],hits:[1,2]}),null);
});

test('语言只在支持它的题目上恢复，另有各自的代码草稿', () => {
  const supported = codingExercises.find(exercise => exercise.id === 'study-minutes');
  const ordinary = codingExercises.find(exercise => exercise.id === 'valid-study-records');
  const existing = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key,value) => values.set(key,value),
  } });
  try {
    assert.equal(readCodingLanguage(supported), 'javascript');
    for (const language of ['java', 'c', 'cpp']) {
      writeCodingLanguage(language);
      assert.equal(readCodingLanguage(supported), language);
      assert.equal(readCodingLanguage(ordinary), 'javascript');
      assert.equal(readCodingLanguage(supported), language);
      assert.equal(readCodingLanguage(), language);
      assert.equal(writeCodeDraft('native-unique-test', language, 'draft for ' + language), true);
    }
    for (const language of ['java', 'c', 'cpp']) {
      assert.equal(readCodeDraft('native-unique-test',language), 'draft for ' + language);
    }
    writeCodingLanguage('python');
    assert.equal(readCodingLanguage(ordinary), 'python');
  } finally {
    if (existing) Object.defineProperty(globalThis, 'localStorage', existing);
    else delete globalThis.localStorage;
  }
});

test('编程练习回到实际可读的计算机课程、关联知识点和支持项目', () => {
  const courseById = new Map(courses.map(course => [course.id, course]));
  const knownIds = new Set(knowledge.map(node => node.id));
  const projectIds = new Set(projects.map(project => project.id));
  for (const item of codingExercises) {
    const [, , courseId, chapterId] = item.links.lesson.split('/');
    const nodeId = item.links.graph.split('/').at(-1);
    const chapter = courseById.get(courseId)?.chapters.find(entry => entry.id === chapterId);
    assert.ok(chapter && computerChapterIds.has(chapterId), item.id + '/lesson');
    assert.ok(knownIds.has(nodeId) && computerKnowledgeIds.has(nodeId), item.id + '/graph');
    assert.ok(chapter.concepts.includes(nodeId), item.id + '/lesson→graph');

    if (item.links.lab === '#/spatial-computing') {
      assert.equal(item.id, projectionExerciseId);
      assert.equal(chapter.id, 'cs-graphics-projection');
    } else if (item.links.lab === '#/algorithm-workbench/sort') {
      assert.equal(item.id, stableSortExerciseId);
      assert.ok(traceModes.sort.companionChapters.includes(chapter.id));
    } else if (item.links.lab === '#/algorithm-workbench/path') {
      assert.equal(item.id, pathExerciseId);
      assert.equal(chapter.id, traceModes.path.chapter);
    } else if (item.links.lab === '#/algorithm-workbench/astar') {
      assert.equal(item.id, 'astar-reopen');
      assert.equal(chapter.id, traceModes.astar.chapter);
      assert.equal(courseId, traceModes.astar.course);
    } else if (item.links.lab === '#/computer-visual/traversal/shorter') {
      assert.deepEqual([item.id,chapter.id], chapter.id==='cs-graphs-2'
        ? ['graph-route-bfs','cs-graphs-2'] : ['graph-route-traversal','cs-graphs-3']);
    } else if (item.links.lab === '#/computer-studio/project/sensor') {
      assert.equal(item.id, sensorLogExerciseId);
      assert.equal(chapter.id, 'cs-embedded-greenhouse-logger-case');
    } else if (item.links.lab && item.links.lab !== '#/reproduce') {
      const [, route, labId, originMarker, origin] = item.links.lab.split('/');
      assert.equal(route, 'experiments', item.id + '/lab route');
      assert.ok(labDefinitions[labId] && computerLabIds.has(labId), item.id + '/lab');
      if (originMarker) {
        assert.equal(originMarker, 'from', item.id + '/lab origin marker');
        assert.equal(origin, nodeId, item.id + '/lab origin');
        assert.ok(labLessons(labId).some(entry => entry.chapter.id === chapterId), item.id + '/lab→lesson');
      }
    }
    if (item.links.project) {
      const projectId = item.links.project.split('/').at(-1);
      assert.ok(projectIds.has(projectId) && computerProjectIds.has(projectId), item.id + '/project');
    }
  }
  const inquiries = codingExercises.filter(item => item.links.lesson.startsWith('#/learn/cs-research-methods/'));
  assert.deepEqual(inquiries.map(item => item.id), ['paired-timing', 'audit-repeatability']);
  assert.ok(inquiries.every(item => item.level === 'research'));
});

test('UTF-8 练习核对逐标量的真实编码长度，覆盖三个临界点及空文本', () => {
  const exercise = codingExercises.find(item => item.id === utf8ExerciseId);
  const encoder = new TextEncoder();
  assert.equal(exercise.level, 'foundation');
  assert.equal(exercise.links.lesson, '#/learn/cs-computer-use/cs-computer-use-editor');
  assert.deepEqual(exercise.cases.map(item => item.expected.perScalar), [
    [1, 3, 4], [2, 1, 2], [], [1, 1, 1, 1, 1, 1, 1], [1, 2], [2, 3], [3, 4],
  ]);
  for (const { input, expected } of exercise.cases) {
    assert.deepEqual(expected.perScalar, [...input.text].map(scalar => encoder.encode(scalar).length));
    assert.equal(expected.totalBytes, encoder.encode(input.text).length);
  }
});

test('UTF-8 代码与实验链接靠示例参数重建同一份文字', () => {
  const accent = utf8CodingCase('accent');
  assert.equal(accent.input.text, 'ée\u0301');
  assert.deepEqual(accent.expected, { perScalar: [2, 1, 2], totalBytes: 5 });
  assert.equal(utf8CodingReplay(accent.input), '#/experiments/textBytes/sample/accent');
  assert.equal(utf8CodingHref('accent'), '#/code/utf8-byte-budget/trace/accent');
  assert.equal(utf8CodingCase('toString'), null);
  assert.equal(utf8CodingHref('missing'), '#/code/utf8-byte-budget');
  assert.equal(utf8CodingReplay({ text: accent.input.text.normalize('NFC') }), null);
  assert.match(codingWorkspacePage(utf8ExerciseId, true, 'accent'), /data-coding-sample="accent"/u);
  assert.match(codingWorkspacePage(utf8ExerciseId, true, 'accent'), /运行当前文字/u);
  assert.doesNotMatch(codingWorkspacePage(utf8ExerciseId, false, 'accent'), /运行当前文字/u);
  assert.doesNotMatch(codingWorkspacePage(utf8ExerciseId, true, 'missing'), /运行当前文字/u);
});

test('空间投影代码链接以场景参数重建输入，刷新后仍可打开同组数据', () => {
  const config = { object:'pyramid', mode:'orthographic', vertex:4, x:18, yaw:-13, pitch:32, focal:3.6, distance:8.2 };
  const href = projectionCodingHref(config);
  const [, , exerciseId, marker, encoded] = href.split('/');
  assert.equal(exerciseId, projectionExerciseId);
  assert.equal(marker, 'trace');
  const data = projectionCodingCase(encoded);
  assert.equal(data.input.vertices.length, 5);
  assert.equal(data.input.view.mode, 'orthographic');
  assert.equal(data.input.view.distance, 8.2);
  assert.equal(data.expected.at(-1).id, 'A');
  assert.ok(data.expected.every(({ grid }) => grid.every(Number.isInteger)));
  assert.equal(data.replay.href, '#/spatial-computing/replay/' + encoded);
  assert.match(codingWorkspacePage(exerciseId, true, encoded), /运行本次实验顶点/u);
  assert.doesNotMatch(codingWorkspacePage(exerciseId, true, encoded + '&distance=3'), /运行本次实验顶点/u);
  assert.equal(projectionCodingCase('object=__proto__'), null);
});

test('FIFO 缺页案例保留命中时的装入次序，并按真实淘汰逐项核对', () => {
  const exercise = codingExercises.find(item => item.id === 'page-fault-counter');
  assert.equal(exercise.level, 'systems');
  assert.equal(exercise.links.lesson, '#/learn/cs-os/cs-os-working-set');
  const [three, four, ...extra] = exercise.cases;
  assert.ok(three.example && four.example);
  assert.deepEqual(three.input.pages, four.input.pages);
  assert.deepEqual([three.input.capacity, four.input.capacity], [3, 4]);
  assert.deepEqual([three.expected.faults, four.expected.faults], [9, 10]);
  assert.ok(extra.some(item => item.input.pages.length === 0));
  for (const { input, expected } of exercise.cases) {
    const loadedAt = new Map();
    const evicted = [];
    let faults = 0;
    for (const [index, page] of input.pages.entries()) {
      if (loadedAt.has(page)) continue;
      faults++;
      if (loadedAt.size === input.capacity) {
        const oldest = [...loadedAt].reduce((oldestSoFar, entry) => entry[1] < oldestSoFar[1] ? entry : oldestSoFar);
        evicted.push(oldest[0]);
        loadedAt.delete(oldest[0]);
      }
      loadedAt.set(page, index);
    }
    assert.deepEqual({ faults, evicted }, expected, JSON.stringify(input));
  }
});

test('像素核对题复用三角网格末帧，并分别计算覆盖差异与重复', () => {
  const exercise = codingExercises.find(item => item.id === 'raster-coverage-audit');
  const examples = exercise.cases.filter(entry => entry.example);
  for (const [index, edgeRule] of ['inclusive', 'inside'].entries()) {
    const raster = triangleRaster({ side: 2, edgeRule }, 8);
    assert.deepEqual(examples[index].input.hits, raster.cells.map(cell => cell.owners.length));
    assert.equal(examples[index].expected.repeated, raster.overlap);
    assert.equal(examples[index].expected.missing, raster.missed);
  }
  for (const { input: { reference, hits }, expected, label } of exercise.cases) {
    const coveredCells = new Set(hits.flatMap((count, index) => count > 0 ? [index] : []));
    const referenceCells = new Set(reference.flatMap((covered, index) => covered ? [index] : []));
    const shared = [...coveredCells].filter(index => referenceCells.has(index)).length;
    assert.deepEqual({
      shared,
      missing: referenceCells.size - shared,
      extra: coveredCells.size - shared,
      repeated: hits.filter(count => count > 1).length,
      union: new Set([...coveredCells, ...referenceCells]).size,
    }, expected, label);
  }
});

test('预约重放和轨迹偏离题锁定截止点、日志次序和最终状态掩盖的错误', () => {
  const replay = codingExercises.find(item => item.id === 'replay-pickup-deadline');
  const divergence = codingExercises.find(item => item.id === 'first-replay-divergence');
  const actionState = { pickup: 'picked-up', cancel: 'cancelled' };
  const replayPrefix = ({ expiresAt, events }, isExpired) => events.map((_, index) => {
    const terminal = events.slice(0, index + 1).find(event => isExpired(event.at, expiresAt) || event.action !== 'inspect');
    if (!terminal) return 'held';
    return isExpired(terminal.at, expiresAt) ? 'expired' : actionState[terminal.action];
  });
  for (const { input, expected, label } of replay.cases) {
    assert.deepEqual(replayPrefix(input, (time, deadline) => time >= deadline), expected, label);
  }
  for (const { input: { reference, candidate }, expected, label } of divergence.cases) {
    const offsets = Array.from({ length: Math.max(reference.length, candidate.length) }, (_, index) => index);
    const offset = offsets.find(index => reference[index] !== candidate[index]);
    assert.deepEqual(offset === undefined ? null : {
      index: offset, expected: reference[offset] ?? null, actual: candidate[offset] ?? null,
    }, expected, label);
  }
  const deadlineCase = replay.cases[1];
  assert.equal(replayPrefix(deadlineCase.input, (time, deadline) => time > deadline)[1], 'picked-up');
  const inspectCase = { expiresAt: 10, events: [9, 10, 11].map(at => ({ at, action: 'inspect' })) };
  assert.deepEqual({
    reference: replayPrefix(inspectCase, (time, deadline) => time >= deadline),
    candidate: replayPrefix(inspectCase, (time, deadline) => time > deadline),
  }, divergence.cases[0].input);
});

test('调度日志从各自到达时刻核算响应、周转和实际 CPU 用时', () => {
  const exercise = codingExercises.find(item => item.id === 'scheduler-log-metrics');
  assert.equal(exercise.level, 'systems');
  assert.equal(exercise.links.lab, '#/experiments/scheduler/from/n-cs-os-cpu-scheduling');
  const [rotation, withIdle, ...extra] = exercise.cases;
  assert.ok(rotation.example && withIdle.example);
  assert.deepEqual(rotation.expected.map(item => [item.response,item.turnaround,item.cpu]),
    [[0,6,3],[2,4,2],[4,5,1]]);
  assert.deepEqual(withIdle.expected.map(item => [item.response,item.turnaround,item.cpu]),
    [[0,1,1],[0,7,3]]);
  assert.ok(extra.some(item => item.input.jobs.length === 0 && item.input.runs.length === 0));
  for (const { input, expected } of exercise.cases) {
    const result = input.jobs.map(({id,arrival}) => {
      const runs = input.runs.filter(run => run.id === id);
      return {
        id,
        response: Math.min(...runs.map(run => run.start)) - arrival,
        turnaround: Math.max(...runs.map(run => run.end)) - arrival,
        cpu: runs.reduce((time, run) => time + run.end - run.start, 0),
      };
    });
    assert.deepEqual(result, expected);
  }
});

test('表达式栈机的公开样例对应编译实验的实际指令和结果', () => {
  const exercise = codingExercises.find(item => item.id === 'expression-stack-machine');
  assert.equal(exercise.level, 'systems');
  assert.equal(exercise.links.lesson, '#/learn/cs-compilers/cs-compilers-4');
  const samples = exercise.cases.filter(item => item.example);
  for (const [index, [source, bindingText]] of [['2 + 3 * 4', ''], ['-(x - 7) / 2', 'x=2']].entries()) {
    const { bindings, diagnostic, variants } = analyzeExpression(source, bindingText);
    assert.equal(diagnostic, null);
    assert.deepEqual({
      instructions: variants.raw.instructions.map(({ start, end, ...instruction }) => instruction),
      bindings,
    }, samples[index].input);
    assert.deepEqual({ value: variants.raw.result }, samples[index].expected);
    assert.equal(variants.folded.result, variants.raw.result);
  }
});

test('快照练习按实际提交边界返回版本，保留读视图的原有顺序', () => {
  const exercise = codingExercises.find(item => item.id === 'snapshot-visible-value');
  assert.equal(exercise.links.lesson, '#/learn/cs-database/database-transaction');
  assert.equal(exercise.links.lab, '#/experiments/transactionReplay/from/k-database-transaction');
  assert.deepEqual(exercise.cases[0].expected.map(row => row.commit), [0,4,2,0]);
  for (const { input, expected } of exercise.cases) {
    const descending = [...input.versions].sort((a,b) => b.commit - a.commit);
    const visible = input.snapshots.map(snapshot => descending.find(row => row.commit <= snapshot) ?? null);
    assert.deepEqual(visible, expected);
  }
});

test('调度、编译与事务交接保留各自快照，并限定在相应练习的轨迹入口', () => {
  assert.equal(readSchedulingCodingCase(), null);
  const experiment = { input: { jobs: [{ id: 'A', arrival: 0 }], runs: [{ id: 'A', start: 0, end: 2 }] },
    expected: [{ id: 'A', response: 0, turnaround: 2, cpu: 2 }] };
  storeSchedulingCodingCase(experiment);
  experiment.input.runs[0].end = 9;
  const retrieved = readSchedulingCodingCase();
  assert.equal(retrieved.input.runs[0].end, 2);
  assert.equal(retrieved.expected[0].cpu, 2);
  retrieved.expected[0].cpu = 7;
  assert.equal(readSchedulingCodingCase().expected[0].cpu, 2);
  const traceControl = /data-code-run="lab"/u;
  assert.doesNotMatch(codingWorkspacePage('scheduler-log-metrics'), traceControl);
  assert.match(codingWorkspacePage('scheduler-log-metrics', true), traceControl);
  assert.doesNotMatch(codingWorkspacePage('page-fault-counter', true), traceControl);
  assert.doesNotMatch(codingWorkspacePage('expression-stack-machine', true), traceControl);

  const compiler = { input: { instructions: [{ op: 'PUSH', arg: 7 }], bindings: {} }, expected: { value: 7 } };
  storeCompilerCodingCase(compiler);
  compiler.input.instructions[0].arg = 8;
  assert.deepEqual(readLabCodingCase('expression-stack-machine'), {
    input: { instructions: [{ op: 'PUSH', arg: 7 }], bindings: {} }, expected: { value: 7 },
  });
  assert.equal(readSchedulingCodingCase().expected[0].cpu, 2);
  assert.match(codingWorkspacePage('scheduler-log-metrics', true), /运行本次调度记录/u);
  assert.match(codingWorkspacePage('expression-stack-machine', true), /运行本次编译指令/u);
  assert.doesNotMatch(codingWorkspacePage('expression-stack-machine'), traceControl);

  assert.equal(readLabCodingCase('snapshot-visible-value'), null);
  const transaction = {
    input: { versions: [{ commit: 0, value: 200 }], snapshots: [0,0] },
    expected: [{ commit: 0, value: 200 }, { commit: 0, value: 200 }],
  };
  storeTransactionCodingCase(transaction);
  transaction.input.snapshots.push(2);
  assert.deepEqual(readLabCodingCase('snapshot-visible-value').input.snapshots, [0,0]);
  assert.deepEqual(readLabCodingCase('expression-stack-machine').expected, { value: 7 });
  assert.equal(readSchedulingCodingCase().expected[0].cpu, 2);
  assert.match(codingWorkspacePage('snapshot-visible-value', true), /运行本次事务快照/u);
  assert.doesNotMatch(codingWorkspacePage('snapshot-visible-value'), traceControl);
});

test('课内下一步只链接当前章节配套的代码任务', async () => {
  const documentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { querySelector: () => ({}) } });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => null, setItem() {} } });
  try {
    const { lesson } = await import('../src/pages/learning.js');
    for (const exercise of codingExercises) {
      const [, , courseId, chapterId] = exercise.links.lesson.split('/');
      const html = lesson(courseId, chapterId);
      const hrefs = [...html.matchAll(/href="#\/code\/([a-z0-9-]+)"/gu)].map(match => match[1]);
      const expectedIds = codingExercises.filter(item => item.links.lesson === exercise.links.lesson).map(item => item.id);
      assert.deepEqual([...new Set(hrefs)], expectedIds, chapterId);
      const jumpNav = html.match(/<nav class="lesson-jumps"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
      assert.ok(jumpNav?.includes('href="#/code/' + expectedIds[0] + '"'), chapterId);
    }
    assert.doesNotMatch(lesson('cs-research-methods', 'cs-research-methods-baseline'), /href="#\/code\//u);
  } finally {
    if (documentDescriptor) Object.defineProperty(globalThis, 'document', documentDescriptor); else delete globalThis.document;
    if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor); else delete globalThis.localStorage;
  }
});

test('算法工作台与代码题共用当前查找输入与首个命中的约定', () => {
  const values = [-5, -2, -2, 0, 7];
  storeSearchCodingCase({ values, target: -2 });
  values[1] = 8;
  const caseRecord = readLabCodingCase('first-sensor-reading');
  assert.deepEqual(caseRecord, { input: { readings: [-5, -2, -2, 0, 7], target: -2 }, expected: 1 });
  assert.match(codingWorkspacePage('first-sensor-reading', true), /运行当前查找数据/u);
  assert.equal(searchCodingCase().replay.href, searchCodingReplay(caseRecord.input));
  assert.doesNotMatch(codingWorkspacePage('first-sensor-reading'), /运行当前查找数据/u);

  for (const input of [caseRecord.input, { readings: [], target: -5 }]) {
    const href = searchCodingReplay(input);
    assert.ok(href.startsWith('#/algorithm-workbench/search/'));
    const trace = readTraceLink('search', href.split('/').at(-1));
    assert.deepEqual(trace.input.values, input.readings);
    assert.equal(trace.input.target, input.target);
    assert.equal(trace.step, 0);
  }
});

test('查找链接保留输入、目标和返回步骤，不受旧会话或其他题目影响', () => {
  for (const [values, target, expected] of [
    ['-2, 1, 4, 4, 7', 4, 2], ['-99, -99, 99', -99, 0], ['1, 3, 8', 5, -1], ['', 0, -1],
  ]) {
    const input = readTraceInput('search', values, String(target));
    const last = Math.max(...algorithmTraces('search', input).map(frames => frames.length)) - 1;
    for (const step of new Set([0, 1, last])) {
      const href = searchCodingHref(input, step);
      const token = href.split('/').at(-1);
      assert.equal(href, '#/code/' + searchExerciseId + '/trace/' + token);
      storeSearchCodingCase({ values:[21, 22], target:21 });
      const record = searchCodingCase(token);
      assert.deepEqual(record.input, { readings:input.values, target });
      assert.equal(record.expected, expected);
      assert.deepEqual(readTraceLink('search', record.replay.href.split('/').at(-1)), { input, step });
      const page = codingWorkspacePage(searchExerciseId, true, token);
      assert.ok(page.includes('data-coding-sample="' + token + '"'));
      assert.ok(page.includes('data-code-lab-return href="' + record.replay.href + '"'));
      assert.match(page, /data-code-replay/u);
      assert.match(page, /运行当前查找数据/u);
    }
    assert.equal(searchCodingCase(searchCodingHref(input, last + 1).split('/').at(-1)), null);
  }
  for (const token of ['', '%', 'wrong', encodeURIComponent('["5, 1","1",0]'), encodeURIComponent('["1,2","2",0]')]) {
    assert.equal(searchCodingCase(token), null);
    assert.doesNotMatch(codingWorkspacePage(searchExerciseId, true, token), /运行当前查找数据|data-code-lab-return/u);
  }
});
