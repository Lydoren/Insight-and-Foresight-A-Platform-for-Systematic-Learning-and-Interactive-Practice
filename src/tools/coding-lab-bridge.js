import { algorithmTraces, readTraceInput, readTraceLink, traceLink } from './algorithm-workbench.js';
import { decodeHashIndex, encodeHashIndex, hashIndexTrace } from './hash-index.js';
import { decodePriorityQueue, encodePriorityQueue, priorityQueueTrace } from './priority-queue.js';
import { numericSummary } from './data-analysis.js';
import { decodeSearchEvidence, encodeSearchEvidence } from './search-benchmark.js';
import { decodeThresholdReplay, encodeThresholdReplay, summarizeThreshold } from './threshold-evaluation.js';
import { decodeGitMergeScenario, gitMergePlan, mergeFiles } from './git-merge.js';
import { decodeDnsCacheConfig, dnsCachePlan, encodeDnsCacheConfig } from './dns-cache.js';
import { decodeReplicaReadConfig, encodeReplicaReadConfig, replicaReadPlan } from './replica-read.js';
import { decodeDepthBufferConfig, depthBufferPlan, encodeDepthBufferConfig } from './depth-buffer.js';
import { decodeDiffuseLightingConfig, diffuseLightingPlan, diffuseResult, encodeDiffuseLightingConfig } from './diffuse-lighting.js';
import { auditSensorLog, sensorAuditResult } from './sensor-log.js';
import { decodeStudyMinutesConfig, encodeStudyMinutesConfig, studyMinutesPlan } from './study-minutes-trace.js';
import { decodeKmeansConfig, encodeKmeansConfig, kmeansTrace } from './kmeans-trace.js';
import { decodeCompilerProjectState, encodeCompilerProjectState, compilerReplayHref } from './compiler-project-state.js';
import { analyzeExpression } from './expression-compiler.js';
import {
  cableEchoConstants, cableEchoObservation, cableEchoPlan, cableEchoResult, decodeCableEchoConfig, encodeCableEchoConfig,
} from './cable-echo.js';
import { textBytes, textSamples } from '../labs/computer-observation-models.js';
import { decodeProjection, encodeProjection, spatialProjection } from '../labs/spatial-projection.js';
import { normalizedScreenPoint, screenGridThousandths } from '../components/spatial-diagrams.js';
import { csExpansionModels } from '../labs/expansion-cs.js';
import { sequenceCsDefinitions, sequenceCsModels } from '../labs/sequence-cs.js';

export const utf8ExerciseId = 'utf8-byte-budget';
export const projectionExerciseId = 'camera-grid-projection';
export const stableSortExerciseId = 'stable-work-order';
export const pathExerciseId = 'campus-route-costs';
export const knapsackExerciseId = 'knapsack-capacity-limit';
export const priorityQueueExerciseId = 'stable-dispatch-queue';
export const serviceQueueExerciseId = 'service-queue';
export const hashIndexExerciseId = 'parcel-hash-index';
export const searchBenchmarkExerciseId = 'paired-timing';
export const thresholdExerciseId = 'ticket-threshold-audit';
export const gitMergeExerciseId = 'three-way-config-merge';
export const dnsCacheExerciseId = 'dns-cache-replay';
export const replicaReadExerciseId = 'replica-read-replay';
export const depthBufferExerciseId = 'depth-buffer-replay';
export const diffuseLightingExerciseId = 'diffuse-lighting';
export const sensorLogExerciseId = 'sensor-log-audit';
export const studyMinutesExerciseId = 'study-minutes';
export const filteredStudyMinutesExerciseId = 'filtered-study-minutes';
export const kmeansExerciseId = 'kmeans-iteration';
export const cableEchoExerciseId = 'cable-echo-check';
export const compilerExerciseId = 'expression-stack-machine';

function compileCodingCase(state) {
  const report = analyzeExpression(state.source, state.bindings);
  const variant = report.variants?.[state.folded ? 'folded' : 'raw'];
  if (report.diagnostic || !Number.isFinite(variant?.result) || variant.instructions.length > 120) return null;
  const instructions = variant.instructions.map(({ op, arg }) => arg === undefined ? { op } : { op, arg });
  return {
    input: { instructions, bindings: report.bindings },
    expected: { value: variant.result },
    replay: { href: compilerReplayHref(state, variant.frames.length - 1), label: '回推演核对同组栈指令' },
  };
}

export function compilerCodingHref(state) {
  const token = encodeCompilerProjectState(state);
  return token && compilerCodingCase(token) ? '#/code/' + compilerExerciseId + '/trace/' + token : null;
}

export function compilerCodingCase(token) {
  if (token === undefined) return readLabCodingCase(compilerExerciseId);
  const state = decodeCompilerProjectState(token);
  return state ? compileCodingCase(state) : null;
}

export function cableEchoCodingHref(config) {
  const token = encodeCableEchoConfig(config);
  return token ? '#/code/' + cableEchoExerciseId + '/trace/' + token : null;
}

export function cableEchoCodingCase(token) {
  const config = decodeCableEchoConfig(token);
  if (!config) return null;
  const input = cableEchoObservation(config);
  const atNs = input.echo?.roundTripNs ?? cableEchoPlan(config).observed.far?.atNs ?? 0;
  const frame = atNs / cableEchoConstants.sampleIntervalNs;
  return {
    input,
    expected: cableEchoResult(input),
    replay: { href: '#/experiments/cableEcho/replay/' + token + '/' + frame, label: '回实验核对同组电缆读数' },
  };
}

const kmeansUpdateHref = token => '#/experiments/kmeans/replay/' + token + '/2';

export function kmeansCodingHref(config) {
  const token = encodeKmeansConfig(config);
  return token ? '#/code/' + kmeansExerciseId + '/trace/' + token : null;
}

export function kmeansCodingCase(token) {
  const config = decodeKmeansConfig(token);
  if (!config) return null;
  const { points, seedIds } = config;
  const [, assignment, update] = kmeansTrace(config).frames;
  const milli = value => Math.floor(value * 1000 + 0.5);
  return {
    input: { points, seedIds },
    expected: {
      labels: assignment.labels,
      centersMilli: update.centers.map(({ x, y }) => [milli(x), milli(y)]),
    },
    replay: { href: kmeansUpdateHref(token), label: '回实验核对同组质心' },
  };
}

export function kmeansReferenceHref(input) {
  if (!Array.isArray(input?.points) || !Array.isArray(input.seedIds)) return null;
  const { points, seedIds } = input;
  const token = encodeKmeansConfig({ dataset: 'clear', k: seedIds.length, start: 'a', points, seedIds });
  return token ? kmeansUpdateHref(token) : null;
}

const studyMinutesExercises = { total:studyMinutesExerciseId, filtered:filteredStudyMinutesExerciseId };
const studyMinutesReplayRoute = '#/experiments/studyMinutes/replay/';

export function studyMinutesCodingHref(config) {
  const token = encodeStudyMinutesConfig(config);
  const task = config?.task ?? 'total';
  const id = Object.hasOwn(studyMinutesExercises,task) ? studyMinutesExercises[task] : null;
  return token && id ? '#/code/' + id + '/trace/' + token : null;
}

export function studyMinutesCodingCase(id,token) {
  const config = decodeStudyMinutesConfig(token);
  if (!config || studyMinutesExercises[config.task] !== id) return null;
  const input = config.task==='filtered'
    ? {minutes:config.minutes,minMinutes:config.minimum} : {minutes:config.minutes};
  const { result } = studyMinutesPlan({...config,variant:'correct'});
  const diagnosing = config.variant==='reset';
  return {
    input,
    expected:result,
    replay:{
      href:studyMinutesReplayRoute + token,
      label:diagnosing ? '返回这组的错误示范' : '查看这组的参考流程',
    },
    note:diagnosing ? '返回实验会保留「每轮清零」示范。本题按正确的累计结果验收。' : '',
  };
}

export function studyMinutesReferenceHref(id,input) {
  const task = id===studyMinutesExerciseId?'total':id===filteredStudyMinutesExerciseId?'filtered':null;
  if (!task || !Array.isArray(input?.minutes) || (task==='filtered' && !Number.isInteger(input.minMinutes))) return null;
  const token = encodeStudyMinutesConfig({task,minutes:input.minutes,
    minimum:task==='total'?0:input.minMinutes,variant:'correct'});
  return token ? studyMinutesReplayRoute+token : null;
}

const sensorConfigFields = [
  'startMs','periodMs','slotCount','toleranceMs','adcMax','codeA','millivoltsA','codeB','millivoltsB',
];
const sensorLogTokenLimit = 2048;
const sensorLogSampleLimit = 128;
const sensorLogCodeRoute = '#/code/' + sensorLogExerciseId;
const sensorLogProjectRoute = '#/computer-studio/project/sensor';

export function encodeSensorLogCase(input) {
  if (!Array.isArray(input?.samples) || input.samples.length > sensorLogSampleLimit) return null;
  try {
    const { config, rows } = auditSensorLog(input);
    const values = sensorConfigFields.map(field => config[field])
      .concat(rows.flatMap(({ timestampMs, adc }) => [timestampMs, adc]));
    const token = 'v1.' + values.map(value => value.toString(36)).join('.');
    return token.length <= sensorLogTokenLimit ? token : null;
  } catch {
    return null;
  }
}

export function decodeSensorLogCase(token) {
  if (typeof token !== 'string' || token.length > sensorLogTokenLimit) return null;
  const [version,...parts] = token.split('.');
  const sampleTerms = parts.length-sensorConfigFields.length;
  if (version !== 'v1' || sampleTerms < 0 || sampleTerms % 2 !== 0 || sampleTerms / 2 > sensorLogSampleLimit
      || !parts.every(part => /^(?:0|-?[1-9a-z][0-9a-z]*)$/u.test(part))) return null;
  const values = parts.map(part => Number.parseInt(part,36));
  if (!values.every(Number.isSafeInteger)) return null;
  const input = {
    config:Object.fromEntries(sensorConfigFields.map((field,index) => [field,values[index]])),
    samples:Array.from({length:sampleTerms/2}, (_,index) => {
      const position = sensorConfigFields.length + 2*index;
      return [values[position],values[position+1]];
    }),
  };
  return encodeSensorLogCase(input) === token ? input : null;
}

export function sensorLogCodingHref(input) {
  const token = encodeSensorLogCase(input);
  return token ? sensorLogCodeRoute + '/trace/' + token : sensorLogCodeRoute;
}

export function sensorLogCodingCase(token) {
  const input = decodeSensorLogCase(token);
  if (!input) return null;
  return {
    input,
    expected: sensorAuditResult(input),
    replay: {
      href: sensorLogProjectRoute + '/' + token,
      label: '回传感器项目核对同组日志',
    },
  };
}

export function diffuseLightingCodingHref(config) {
  const token = encodeDiffuseLightingConfig(config);
  return token ? '#/code/' + diffuseLightingExerciseId + '/trace/' + token : null;
}

export function diffuseLightingCodingCase(token) {
  const config = decodeDiffuseLightingConfig(token);
  const plan = config ? diffuseLightingPlan(config) : null;
  if (!plan) return null;
  return {
    input: plan.input,
    expected: diffuseResult(plan.input),
    replay: {
      href: '#/experiments/diffuseLighting/replay/' + token,
      label: '回光照实验核对同组颜色',
    },
  };
}

export function depthBufferCodingHref(config) {
  const token = encodeDepthBufferConfig(config);
  return token ? '#/code/' + depthBufferExerciseId + '/trace/' + token : null;
}

export function depthBufferCodingCase(token) {
  const config = decodeDepthBufferConfig(token);
  const plan = config ? depthBufferPlan(config) : null;
  if (!plan) return null;
  const { input, result:{pixels,passed,rejected} } = plan;
  return {
    input,
    expected:{pixels,passed,rejected},
    replay: {
      href: '#/experiments/depthBuffer/replay/' + token,
      label: '回遮挡实验核对同组像素',
    },
  };
}

export function replicaReadCodingHref(config) {
  const token = encodeReplicaReadConfig(config);
  return token ? '#/code/' + replicaReadExerciseId + '/trace/' + token : null;
}

export function replicaReadCodingCase(token) {
  const config = decodeReplicaReadConfig(token);
  const plan = config ? replicaReadPlan(config) : null;
  if (!plan) return null;
  return {
    input: plan.input,
    expected: plan.reads,
    replay: {
      href: '#/experiments/replicaRead/replay/' + token,
      label: '回副本实验核对同组读取',
    },
  };
}

export function dnsCacheCodingHref(config) {
  const token = encodeDnsCacheConfig(config);
  return token ? '#/code/' + dnsCacheExerciseId + '/trace/' + token : null;
}

export function dnsCacheCodingCase(token) {
  const config = decodeDnsCacheConfig(token);
  if (!config) return null;
  const { input, answers } = dnsCachePlan(config);
  return {
    input,
    expected: answers,
    replay: {
      href: '#/experiments/dnsCache/replay/' + token,
      label: '回 DNS 实验核对同组查询',
    },
  };
}

export function gitMergeCodingHref(id) {
  const scenario = decodeGitMergeScenario(id);
  return scenario ? '#/code/' + gitMergeExerciseId + '/trace/' + scenario : null;
}

export function gitMergeCodingCase(token) {
  const plan = gitMergePlan(token);
  if (!plan) return null;
  return {
    input: plan.input,
    expected: mergeFiles(plan.input),
    replay: {
      href: '#/experiments/gitMerge/replay/' + plan.scenarioId,
      label: '回版本实验核对同组快照',
    },
  };
}

export function thresholdCodingHref(config) {
  return '#/code/' + thresholdExerciseId + '/trace/' + encodeThresholdReplay(config);
}

function thresholdCounts({ tp, fp, tn, fn, cost }) {
  return { tp, fp, tn, fn, cost };
}

export function thresholdCodingCase(token) {
  const config = decodeThresholdReplay(token);
  if (!config) return null;
  const { rows, overall, groups } = summarizeThreshold(config);
  return {
    input: {
      rows: rows.map(({ id, score, actual, group }) => ({ id, score, actual, group })),
      threshold: config.threshold,
      fpCost: config.fpCost,
      fnCost: config.fnCost,
    },
    expected: {
      overall: thresholdCounts(overall),
      groups: groups.map(entry => ({ group: entry.group, ...thresholdCounts(entry) })),
    },
    replay: {
      href: '#/experiments/thresholdEvaluation/replay/' + token,
      label: '回阈值实验核对同组数据',
    },
  };
}

export function searchBenchmarkCodingHref(evidence) {
  return '#/code/' + searchBenchmarkExerciseId + '/trace/' + encodeSearchEvidence(evidence);
}

export function searchBenchmarkCodingCase(token) {
  const evidence = decodeSearchEvidence(token);
  if (!evidence) return null;
  const baseline = evidence.rounds.map(round => round.linear);
  const candidate = evidence.rounds.map(round => round.build + round.binary);
  const deltas = candidate.map((time, index) => time - baseline[index]);
  return {
    input: { baseline, candidate, unit: 'us' },
    expected: {
      medianDelta: numericSummary(deltas).median,
      faster: deltas.filter(delta => delta < 0).length,
      equal: deltas.filter(delta => delta === 0).length,
      slower: deltas.filter(delta => delta > 0).length,
    },
    replay: {
      href: '#/experiments/searchBenchmark/replay/' + token,
      label: '回查找实验核对原始计时',
    },
  };
}

export function hashIndexCodingHref(input) {
  return '#/code/' + hashIndexExerciseId + '/trace/' + encodeHashIndex(input);
}

export function hashIndexCodingCase(token) {
  const input = decodeHashIndex(token);
  if (!input) return null;
  const { report } = hashIndexTrace(input).at(-1);
  return {
    input,
    expected: report,
    replay: {
      href: '#/experiments/hashIndex/replay/' + token,
      label: '回哈希索引实验核对同组结果',
    },
  };
}

export function priorityQueueCodingHref(operations) {
  return '#/code/' + priorityQueueExerciseId + '/trace/' + encodePriorityQueue(operations);
}

export function priorityQueueCodingCase(token) {
  const operations = decodePriorityQueue(token);
  if (!operations) return null;
  const { output } = priorityQueueTrace(operations).at(-1);
  return {
    input: { operations },
    expected: output,
    replay: {
      href: '#/experiments/priorityQueue/replay/' + token,
      label: '回优先队列实验核对同组结果',
    },
  };
}

const queueFeedbackRoute = '#/experiments/queueFeedback/replay/';
const queueFieldRanges = sequenceCsDefinitions.queueFeedback.fields;
const packetId = number => 'P' + number;

export function queueFeedbackReplayParameters(token) {
  const match = typeof token === 'string' && /^(feedback|fixed)-(\d{1,2})-(\d{1,2})-(\d{1,2})$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, mode, ...fields] = match;
  const values = fields.map(Number);
  if (values.join('-') !== fields.join('-') ||
    queueFieldRanges.some(([, , min, max], index) => values[index] < min || values[index] > max)) return null;
  return { mode, ...Object.fromEntries(queueFieldRanges.map(([name], index) => [name, values[index]])) };
}

export function serviceQueueCodingHref({ mode, initialRate, service, capacity }, frame) {
  const token = [mode, initialRate, service, capacity].join('-');
  const href = '#/code/' + serviceQueueExerciseId;
  return queueFeedbackReplayParameters(token) && Number.isSafeInteger(frame) && frame >= 0
    ? href + '/trace/' + token + '-' + frame
    : href;
}

export function serviceQueueCodingCase(token) {
  if (typeof token !== 'string') return null;
  const lastDash = token.lastIndexOf('-');
  const scenario = token.slice(0, lastDash);
  const parameters = queueFeedbackReplayParameters(scenario);
  const frame = Number(token.slice(lastDash + 1));
  if (!parameters || !Number.isSafeInteger(frame) || String(frame) !== token.slice(lastDash + 1) || frame < 0) return null;
  const result = sequenceCsModels.queueFeedback(parameters, frame);
  if (result.step !== frame) return null;
  const completed = result.history.slice(1);
  const commands = completed.flatMap(({ admitted, sent }) => [
    ...admitted.map(number => ['join', packetId(number)]),
    ...sent.map(() => ['serve']),
  ]);
  return {
    input: { commands },
    expected: { served: completed.flatMap(({ sent }) => sent.map(packetId)), waiting: result.queue.map(packetId) },
    replay: { href: queueFeedbackRoute + scenario + '/' + frame, label: '回排队实验核对已完成轮次' },
    note: '代码题使用已经入队和送出的包。实验中的丢弃与未完成轮次不计入这组输入。',
  };
}

function traceCodingHref(exerciseId, mode, input) {
  const token = traceLink(mode, input, 0).split('/').at(-1);
  return '#/code/' + exerciseId + '/trace/' + token;
}

function readTraceCodingData(mode, token) {
  const record = readTraceLink(mode, token);
  if (!record || !traceLink(mode, record.input, 0).endsWith('/' + token)) return null;
  const { input } = record;
  const frames = algorithmTraces(mode, input);
  const finalStep = Math.max(...frames.map(trace => trace.length)) - 1;
  return { input, finals: frames.map(trace => trace.at(-1)), href: traceLink(mode, input, finalStep) };
}

export function pathCodingHref(input) {
  return traceCodingHref(pathExerciseId, 'path', input);
}

export function pathCodingCase(token) {
  const record = readTraceCodingData('path', token);
  if (!record) return null;
  const { input, finals: [breadthFirst, dijkstra], href } = record;
  return {
    input: { edges: input.edges },
    expected: {
      fewestHops: breadthFirst.distances.E ?? null,
      leastCost: dijkstra.distances.E ?? null,
    },
    replay: { href, label: '回图上选路核对同组结果' },
  };
}

export function stableSortCodingHref(input) {
  return traceCodingHref(stableSortExerciseId, 'sort', input);
}

export function stableSortCodingCase(token) {
  const record = readTraceCodingData('sort', token);
  if (!record) return null;
  const { input, finals: [insertion], href } = record;
  const orders = input.values.map((priority, index) => ({ id: 'T' + (index + 1), priority }));
  return {
    input: { orders },
    expected: insertion.values.map(({ index }) => orders[index].id),
    replay: { href, label: '回排序工作台核对同组结果' },
  };
}

export function knapsackCodingHref(input) {
  return traceCodingHref(knapsackExerciseId, 'knapsack', input);
}

export function knapsackCodingCase(token) {
  const record = readTraceCodingData('knapsack', token);
  if (!record) return null;
  const { input, finals: [enumeration], href } = record;
  return {
    input: { capacity: input.capacity, items: input.items.map(({ weight, value }) => ({ weight, value })) },
    expected: enumeration.best,
    replay: { href, label: '回背包工作台核对同组结果' },
  };
}

export function projectionCodingHref(settings) {
  return '#/code/' + projectionExerciseId + '/trace/' + encodeProjection(settings);
}

export function projectionCodingCase(encoded) {
  if (typeof encoded !== 'string' || encoded.length > 256) return null;
  const config = decodeProjection(encoded);
  if (encodeProjection(config) !== encoded) return null;
  const { view, points } = spatialProjection(config);
  return {
    input: { view, vertices: points.map(({ id,camera }) => ({ id,camera })) },
    expected: points.map(({ id,screen }) => ({
      id,
      grid: screen ? normalizedScreenPoint(screen,view).map(screenGridThousandths) : null,
    })),
    replay: { href: '#/spatial-computing/replay/' + encoded, label: '回实验核对同组投影' },
  };
}

export function utf8ReplaySample(sample) {
  return typeof sample === 'string' && Object.hasOwn(textSamples, sample) ? sample : null;
}

export function utf8CodingHref(sample) {
  const id = utf8ReplaySample(sample);
  return '#/code/' + utf8ExerciseId + (id ? '/trace/' + id : '');
}

export function utf8CodingCase(sample) {
  const id = utf8ReplaySample(sample);
  if (!id) return null;
  const { text, groups, byteCount } = textBytes({ sample: id }, Number.MAX_SAFE_INTEGER);
  return {
    input: { text },
    expected: { perScalar: groups.map(group => group.bytes.length), totalBytes: byteCount },
  };
}

export function utf8CodingReplay({ text }) {
  const sample = Object.keys(textSamples).find(key => textSamples[key] === text);
  return sample ? '#/experiments/textBytes/sample/' + sample : null;
}

const casesByExercise = new Map();

export function readLabCodingCase(exerciseId) {
  const data = casesByExercise.get(exerciseId);
  return data === undefined ? null : structuredClone(data);
}

export function storeSchedulingCodingCase(data) {
  casesByExercise.set('scheduler-log-metrics', structuredClone(data));
}

export function readSchedulingCodingCase() {
  return readLabCodingCase('scheduler-log-metrics');
}

export function storeCompilerCodingCase(data) {
  casesByExercise.set(compilerExerciseId, structuredClone(data));
}

export function storeTransactionCodingCase(data) {
  casesByExercise.set('snapshot-visible-value', structuredClone(data));
}

export function storeSearchCodingCase({ values, target }) {
  casesByExercise.set('first-sensor-reading', {
    input: { readings: [...values], target },
    expected: values.indexOf(target),
  });
}

export function searchCodingReplay({ readings, target }) {
  try {
    const input = readTraceInput('search', readings.join(', '), String(target));
    return traceLink('search', input, 0);
  } catch {
    return null;
  }
}

export const reductionExerciseId = 'parallel-reduction-rounds';

export function reductionReplayParameters(token) {
  const match = typeof token === 'string' && /^([234])-([1-8])-(power|odd)$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, exponent, workers, sizeMode] = match;
  return { exponent: Number(exponent), workers: Number(workers), sizeMode };
}

export function reductionCodingHref({ exponent, workers, sizeMode }) {
  const token = [exponent, workers, sizeMode].join('-');
  const href = '#/code/' + reductionExerciseId;
  return reductionReplayParameters(token) ? href + '/trace/' + token : href;
}

export function reductionCodingCase(token) {
  const parameters = reductionReplayParameters(token);
  if (!parameters) return null;
  const { levels, work, totalSteps, idleSlots, sum } = csExpansionModels.parallelReduction(parameters, Number.MAX_SAFE_INTEGER);
  return {
    input: { values: levels[0], workers: parameters.workers },
    expected: { levels, work, rounds: totalSteps, idleSlots, sum },
    replay: { href: '#/experiments/parallelReduction/sample/' + token, label: '回归约实验核对同组排程' },
  };
}
