import { graphBfsExerciseId, graphCodingCase, graphTraversalExerciseId } from './graph-coding-bridge.js';
import { rasterCodingCase, rasterCoverageExerciseId } from './raster-coding-bridge.js';
import { affineCodingCase, affineExerciseId } from './affine-transform.js';
import { cacheCodingCase, cacheTraceExerciseId } from './cache-coding-bridge.js';
import { pagingCodingCase, pagingExerciseId } from './paging-coding-bridge.js';
import { schedulingCodingCase, schedulingExerciseId } from './scheduling-coding-bridge.js';
import { logicGateCodingCase, logicGateExerciseId } from './logic-gate-bridge.js';
import { intervalCodingCase, intervalExerciseId } from './interval-merge.js';
import { groupAuditCodingCase, groupAuditExerciseId } from './grouped-validation-audit.js';
import { pcaCodingCase, pcaExerciseId } from './pca-reconstruction.js';
import { reportSaveCodingCase, reportSaveExerciseId } from './report-save-replay.js';
import { dependencyOrderCodingCase, dependencyOrderExerciseId } from './dependency-order.js';
import { pipelinePracticeCodingCase, pipelinePracticeExerciseId } from './pipeline-practice.js';
import { eliminationCodingCase, eliminationExerciseId } from './elimination-workbench.js';
import { nearClipCodingCase, nearClipExercise } from './near-clipping.js';
import { boundedBufferCodingCase, boundedBufferExercise } from './bounded-buffer.js';
import { perspectiveUvCodingCase, perspectiveUvExerciseId } from '../labs/perspective-uv.js';
import { gradientBacktrackCodingCase, gradientBacktrackExerciseId } from '../labs/gradient-backtrack.js';
import { journalCommitCodingCase, journalCommitExerciseId } from '../labs/journal-commit.js';
import { packetRouteCodingCase, packetRouteExerciseId } from '../labs/packet-route.js';
import { batchSavepointCodingCase, batchSavepointExerciseId } from '../labs/batch-savepoint.js';
import {
  cableEchoCodingCase, cableEchoExerciseId,
  compilerCodingCase, compilerExerciseId,
  depthBufferCodingCase, depthBufferExerciseId,
  diffuseLightingCodingCase, diffuseLightingExerciseId,
  dnsCacheCodingCase, dnsCacheExerciseId,
  gitMergeCodingCase, gitMergeExerciseId,
  hashIndexCodingCase, hashIndexExerciseId,
  kmeansCodingCase, kmeansExerciseId, kmeansReferenceHref,
  knapsackCodingCase, knapsackExerciseId,
  pathCodingCase, pathExerciseId,
  priorityQueueCodingCase, priorityQueueExerciseId,
  projectionCodingCase, projectionExerciseId, readLabCodingCase, searchCodingReplay,
  reductionCodingCase, reductionExerciseId,
  replicaReadCodingCase, replicaReadExerciseId,
  searchBenchmarkCodingCase, searchBenchmarkExerciseId,
  sensorLogCodingCase, sensorLogExerciseId,
  serviceQueueCodingCase, serviceQueueExerciseId,
  stableSortCodingCase, stableSortExerciseId,
  filteredStudyMinutesExerciseId, studyMinutesCodingCase, studyMinutesExerciseId, studyMinutesReferenceHref,
  thresholdCodingCase, thresholdExerciseId,
  utf8CodingCase, utf8CodingReplay, utf8ExerciseId,
} from './coding-lab-bridge.js';

const labInputLabels = {
  [cableEchoExerciseId]:'本次电缆读数',
  'first-sensor-reading':'当前查找数据',
  [utf8ExerciseId]:'当前文字',
  [projectionExerciseId]:'本次实验顶点',
  [rasterCoverageExerciseId]:'本次像素网格',
  [affineExerciseId]:'本次仿射变换',
  [stableSortExerciseId]:'本次排序工单',
  [pathExerciseId]:'本次校园路线',
  [graphBfsExerciseId]:'本次无权图',
  [graphTraversalExerciseId]:'本次无权图',
  [knapsackExerciseId]:'本次限重清单',
  [priorityQueueExerciseId]:'本次任务序列',
  [serviceQueueExerciseId]:'本次排队事件',
  [hashIndexExerciseId]:'本次索引操作',
  [reductionExerciseId]:'当前归约设置',
  [searchBenchmarkExerciseId]:'本次实测配对',
  [thresholdExerciseId]:'本次阈值样本',
  [gitMergeExerciseId]:'本次分支快照',
  [dnsCacheExerciseId]:'本次 DNS 事件',
  [replicaReadExerciseId]:'本次副本读取日志',
  [depthBufferExerciseId]:'本次片元序列',
  [diffuseLightingExerciseId]:'本次光照输入',
  [sensorLogExerciseId]:'本次传感器日志',
  [studyMinutesExerciseId]:'本次学习记录',
  [filteredStudyMinutesExerciseId]:'本次学习记录',
  [kmeansExerciseId]:'本次传感器坐标',
  [cacheTraceExerciseId]:'本次缓存访问',
  [pagingExerciseId]:'本次虚拟页访问',
  [schedulingExerciseId]:'本次调度记录',
  [logicGateExerciseId]:'本次电路的八组输入',
  [intervalExerciseId]:'本次设备预约记录',
  [groupAuditExerciseId]:'本次划分记录',
  [pcaExerciseId]:'本次传感器读数',
  [reportSaveExerciseId]:'本次保存方案与中断点',
  [eliminationExerciseId]:'本次增广矩阵与舍入规则',
  [nearClipExercise]:'本次近面深度与三角形',
  [boundedBufferExercise]:'本次容量、初始值与调度',
  [perspectiveUvExerciseId]:'本次所选像素与顶点数据',
  [gradientBacktrackExerciseId]:'本轮回溯起点与试探参数',
  [journalCommitExerciseId]:'这次中断的落盘日志',
  [packetRouteExerciseId]:'本次合成拓扑与初始报文',
  [batchSavepointExerciseId]:'本次保存点实验的真实批次',
  [compilerExerciseId]:'本次编译指令',
  'snapshot-visible-value':'本次事务快照',
};
const labReplay = {
  'first-sensor-reading': { href: searchCodingReplay, label: '看同组输入的参考轨迹' },
  [utf8ExerciseId]: { href: utf8CodingReplay, label: '回实验逐步核对同组文字' },
  [studyMinutesExerciseId]: { href: input => studyMinutesReferenceHref(studyMinutesExerciseId,input), label:'查看这组的参考流程' },
  [filteredStudyMinutesExerciseId]: { href: input => studyMinutesReferenceHref(filteredStudyMinutesExerciseId,input), label:'查看这组的参考流程' },
  [kmeansExerciseId]: { href: kmeansReferenceHref, label: '回实验核对同组质心' },
};
const linkLabCases = {
  [cableEchoExerciseId]: cableEchoCodingCase,
  [compilerExerciseId]: compilerCodingCase,
  [utf8ExerciseId]: utf8CodingCase,
  [projectionExerciseId]: projectionCodingCase,
  [rasterCoverageExerciseId]: rasterCodingCase,
  [affineExerciseId]: affineCodingCase,
  [cacheTraceExerciseId]: cacheCodingCase,
  [pagingExerciseId]: pagingCodingCase,
  [schedulingExerciseId]: token => token === undefined ? readLabCodingCase(schedulingExerciseId) : schedulingCodingCase(token),
  [logicGateExerciseId]: logicGateCodingCase,
  [intervalExerciseId]: intervalCodingCase,
  [groupAuditExerciseId]: groupAuditCodingCase,
  [pcaExerciseId]: pcaCodingCase,
  [reportSaveExerciseId]: reportSaveCodingCase,
  [dependencyOrderExerciseId]: dependencyOrderCodingCase,
  [pipelinePracticeExerciseId]: pipelinePracticeCodingCase,
  [eliminationExerciseId]: eliminationCodingCase,
  [nearClipExercise]: nearClipCodingCase,
  [boundedBufferExercise]: boundedBufferCodingCase,
  [perspectiveUvExerciseId]: perspectiveUvCodingCase,
  [gradientBacktrackExerciseId]: gradientBacktrackCodingCase,
  [journalCommitExerciseId]: journalCommitCodingCase,
  [packetRouteExerciseId]: packetRouteCodingCase,
  [batchSavepointExerciseId]: batchSavepointCodingCase,
  [stableSortExerciseId]: stableSortCodingCase,
  [pathExerciseId]: pathCodingCase,
  [graphBfsExerciseId]: token => graphCodingCase(graphBfsExerciseId, token),
  [graphTraversalExerciseId]: token => graphCodingCase(graphTraversalExerciseId, token),
  [knapsackExerciseId]: knapsackCodingCase,
  [priorityQueueExerciseId]: priorityQueueCodingCase,
  [serviceQueueExerciseId]: serviceQueueCodingCase,
  [hashIndexExerciseId]: hashIndexCodingCase,
  [reductionExerciseId]: reductionCodingCase,
  [searchBenchmarkExerciseId]: searchBenchmarkCodingCase,
  [thresholdExerciseId]: thresholdCodingCase,
  [gitMergeExerciseId]: gitMergeCodingCase,
  [dnsCacheExerciseId]: dnsCacheCodingCase,
  [replicaReadExerciseId]: replicaReadCodingCase,
  [depthBufferExerciseId]: depthBufferCodingCase,
  [diffuseLightingExerciseId]: diffuseLightingCodingCase,
  [sensorLogExerciseId]: sensorLogCodingCase,
  [studyMinutesExerciseId]: token => studyMinutesCodingCase(studyMinutesExerciseId,token),
  [filteredStudyMinutesExerciseId]: token => studyMinutesCodingCase(filteredStudyMinutesExerciseId,token),
  [kmeansExerciseId]: kmeansCodingCase,
};

export const codingReplayIds = Object.keys(labReplay);
export const codingGraphExercises = [graphBfsExerciseId, graphTraversalExerciseId];

export function prepareCodingTrace() {
  return null;
}

export function labCaseFor(id, sampleId) {
  const fromLink = linkLabCases[id];
  const record = fromLink ? fromLink(sampleId) : readLabCodingCase(id);
  return record && { ...record, label:labInputLabels[id], lab:true };
}

export function hasLinkedCodingCase(id) {
  return Object.hasOwn(linkLabCases,id);
}

export function codingGraphFollowup(id, sampleId) {
  if (!codingGraphExercises.includes(id)) return null;
  const first = id===graphBfsExerciseId;
  const next = first ? graphTraversalExerciseId : graphBfsExerciseId;
  const href = '#/code/'+next+(graphCodingCase(id,sampleId)?'/trace/'+sampleId:'');
  return { href, label:first?'接着对照深度优先':'先练广度优先' };
}

export function codingCaseReplay(id, input) {
  const replay = labReplay[id];
  const href = replay?.href(input);
  return href ? { href, label:replay.label } : null;
}
