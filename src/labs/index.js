import * as dedicated from './dedicated-mounts.js';
import { mountGeneralSimulation, scienceTypes } from './general-simulation.js';
import { miniSVG as classicMiniSVG } from './simulations.js';
import { scienceMiniSVG } from './science.js';
import { extensionMiniSVG } from './extension.js';
import { advancedMiniSVG } from './advanced.js';
import { advancedDefinitions } from './advanced-config.js';
import { extensionDefinitions } from './extension-config.js';
import { ruleInferenceDefinition, ruleInferenceThumbnail } from './rule-inference-ui.js';
import { switchLearningDefinition, switchLearningThumbnail } from './switch-learning-ui.js';
import { virtualMemoryDefinition, virtualMemoryThumbnail } from './virtual-memory-ui.js';
import { compilerTraceDefinition, compilerTraceThumbnail } from './compiler-trace-ui.js';
import { transactionReplayDefinition, transactionReplayThumbnail } from './transaction-replay-ui.js';
import { sqlWorkbenchDefinition, sqlWorkbenchThumbnail } from './sql-workbench-ui.js';
import { priorityQueueDefinition, priorityQueueThumbnail } from './priority-queue-ui.js';
import { hashIndexDefinition, hashIndexThumbnail } from './hash-index-ui.js';
import { searchBenchmarkDefinition, searchBenchmarkThumbnail } from './search-benchmark-ui.js';
import { thresholdEvaluationDefinition, thresholdEvaluationThumbnail } from './threshold-evaluation-ui.js';
import { gitMergeDefinition, gitMergeThumbnail } from './git-merge-ui.js';
import { dnsCacheDefinition, dnsCacheThumbnail } from './dns-cache-ui.js';
import { replicaReadDefinition, replicaReadThumbnail } from './replica-read-ui.js';
import { depthBufferDefinition, depthBufferThumbnail } from './depth-buffer-ui.js';
import { diffuseLightingDefinition, diffuseLightingThumbnail } from './diffuse-lighting-ui.js';
import { studyMinutesDefinition, studyMinutesThumbnail } from './study-minutes-ui.js';
import { kmeansDefinition, kmeansThumbnail } from './kmeans-workbench-ui.js';
import { cableEchoDefinition, cableEchoThumbnail } from './cable-echo-ui.js';
import { affineTransformDefinition, affineTransformThumbnail } from './affine-transform-ui.js';
import { intervalMergeDefinition, intervalMergeThumbnail } from './interval-merge-ui.js';
import { groupedValidationThumbnail, mountGroupedValidation } from './grouped-validation-ui.js';
import { pcaReconstructionThumbnail } from './pca-reconstruction-ui.js';
import { reportSaveDefinition, reportSaveThumbnail } from './report-save-ui.js';
import { terminalFilesDefinition, terminalFilesThumbnail } from './terminal-files-ui.js';
import { dependencyOrderDefinition, dependencyOrderThumbnail } from './dependency-order-ui.js';
import { pipelinePracticeThumbnail } from './pipeline-practice-ui.js';
import { eliminationDefinition, eliminationThumbnail } from './elimination-workbench-ui.js';
import { nearClipDefinition, nearClipThumbnail } from './near-clipping-ui.js';
import { boundedBufferDefinition, boundedBufferThumbnail } from './bounded-buffer-ui.js';
import { avlRotationThumbnail, mountAvlRotation } from './avl-rotation-ui.js';
import { huffmanLearningThumbnail, mountHuffmanLearning } from './huffman-learning-ui.js';
import { perspectiveUvDefinition, perspectiveUvThumbnail } from './perspective-uv-ui.js';
import { gradientBacktrackDefinition, gradientBacktrackThumbnail } from './gradient-backtrack-ui.js';
import { journalCommitDefinition, journalCommitThumbnail } from './journal-commit-ui.js';
import { packetRouteDefinition, packetRouteThumbnail } from './packet-route-ui.js';
import { arrayAddressDefinition, arrayAddressThumbnail } from './array-address-ui.js';
import { batchSavepointDefinition, batchSavepointThumbnail } from './batch-savepoint-ui.js';

export const labDefinitions = Object.freeze({
  derivative: { label: '割线与切线', subject: 'math' },
  vector: { label: '向量合成', subject: 'math' },
  function: { label: '二次函数', subject: 'math' },
  matrix: { label: '矩阵变换', subject: 'math' },
  binary: { label: '二分查找', subject: 'cs' },
  sort: { label: '排序比较', subject: 'cs' },
  motion: { label: '运动小车', subject: 'physics' },
  pendulum: { label: '单摆周期', subject: 'physics' },
  circuit: { label: '串并联电路', subject: 'physics' },
  regression: { label: '线性回归', subject: 'data' },
  sampling: { label: '样本统计', subject: 'data' },
  ruleInference: ruleInferenceDefinition,
  switchLearning: switchLearningDefinition,
  virtualMemoryTrace: virtualMemoryDefinition,
  compilerTrace: compilerTraceDefinition,
  transactionReplay: transactionReplayDefinition,
  sqlWorkbench: sqlWorkbenchDefinition,
  priorityQueue: priorityQueueDefinition,
  hashIndex: hashIndexDefinition,
  searchBenchmark: searchBenchmarkDefinition,
  thresholdEvaluation: thresholdEvaluationDefinition,
  gitMerge: gitMergeDefinition,
  dnsCache: dnsCacheDefinition,
  replicaRead: replicaReadDefinition,
  depthBuffer: depthBufferDefinition,
  diffuseLighting: diffuseLightingDefinition,
  affine2D: affineTransformDefinition,
  intervalMerge: intervalMergeDefinition,
  reportSave: reportSaveDefinition,
  terminalFiles: terminalFilesDefinition,
  dependencyOrder: dependencyOrderDefinition,
  gaussianElimination: eliminationDefinition,
  nearClipping: nearClipDefinition,
  perspectiveUv: perspectiveUvDefinition,
  gradientBacktrack: gradientBacktrackDefinition,
  journalCommit: journalCommitDefinition,
  packetRoute: packetRouteDefinition,
  arrayAddress: arrayAddressDefinition,
  batchSavepoint: batchSavepointDefinition,
  boundedBuffer: boundedBufferDefinition,
  studyMinutes: studyMinutesDefinition,
  ...Object.fromEntries(Object.entries(advancedDefinitions).map(([key,value])=>[key,{label:value.label,subject:value.subject}])),
  ...Object.fromEntries(Object.entries(extensionDefinitions).map(([key,value])=>[key,{label:value.label,subject:value.subject}])),
  kmeans: kmeansDefinition,
  cableEcho: cableEchoDefinition,
});

export function mountSimulation(host, type, options = {}) {
  if (type==='groupedValidation') return mountGroupedValidation(host,options);
  if (type==='avlRotation' && host.closest('.avl-page')) return mountAvlRotation(host,options);
  if (type==='huffmanBuild' && host.closest('.huf-page')) return mountHuffmanLearning(host,options);
  const legacy = (type === 'kmeans' && options.legacyKmeans) || (type === 'pca' && options.legacyPca);
  if (!legacy && Object.hasOwn(dedicated, type)) return dedicated[type](host, options);
  return mountGeneralSimulation(host, type, options);
}
export function miniSVG(type) {
  if (type==='avlRotation') return avlRotationThumbnail();
  if (type==='huffmanBuild') return huffmanLearningThumbnail();
  if (type==='affine2D') return affineTransformThumbnail();
  if (type==='intervalMerge') return intervalMergeThumbnail();
  if (type==='groupedValidation') return groupedValidationThumbnail();
  if (type==='pca') return pcaReconstructionThumbnail();
  if (type==='reportSave') return reportSaveThumbnail();
  if (type==='terminalFiles') return terminalFilesThumbnail();
  if (type==='dependencyOrder') return dependencyOrderThumbnail();
  if (type==='pipelineCycle') return pipelinePracticeThumbnail();
  if (type==='gaussianElimination') return eliminationThumbnail();
  if (type==='nearClipping') return nearClipThumbnail();
  if (type==='perspectiveUv') return perspectiveUvThumbnail();
  if (type==='gradientBacktrack') return gradientBacktrackThumbnail();
  if (type==='journalCommit') return journalCommitThumbnail();
  if (type==='packetRoute') return packetRouteThumbnail();
  if (type==='arrayAddress') return arrayAddressThumbnail();
  if (type==='batchSavepoint') return batchSavepointThumbnail();
  if (type==='boundedBuffer') return boundedBufferThumbnail();
  if (type==='ruleInference') return ruleInferenceThumbnail();
  if (type==='switchLearning') return switchLearningThumbnail();
  if (type==='virtualMemoryTrace') return virtualMemoryThumbnail();
  if (type==='compilerTrace') return compilerTraceThumbnail();
  if (type==='transactionReplay') return transactionReplayThumbnail();
  if (type==='sqlWorkbench') return sqlWorkbenchThumbnail();
  if (type==='priorityQueue') return priorityQueueThumbnail();
  if (type==='hashIndex') return hashIndexThumbnail();
  if (type==='searchBenchmark') return searchBenchmarkThumbnail();
  if (type==='thresholdEvaluation') return thresholdEvaluationThumbnail();
  if (type==='gitMerge') return gitMergeThumbnail();
  if (type==='dnsCache') return dnsCacheThumbnail();
  if (type==='replicaRead') return replicaReadThumbnail();
  if (type==='depthBuffer') return depthBufferThumbnail();
  if (type==='diffuseLighting') return diffuseLightingThumbnail();
  if (type==='studyMinutes') return studyMinutesThumbnail();
  if (type==='kmeans') return kmeansThumbnail();
  if (type==='cableEcho') return cableEchoThumbnail();
  if (Object.hasOwn(advancedDefinitions,type)) return advancedMiniSVG(type);
  if (Object.hasOwn(extensionDefinitions,type)) return extensionMiniSVG(type);
  return scienceTypes.has(type) ? scienceMiniSVG(type) : classicMiniSVG(type);
}
