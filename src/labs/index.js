import { mountSimulation as mountClassic, miniSVG as classicMiniSVG } from './simulations.js';
import { mountScience, scienceMiniSVG } from './science.js';
import { mountExtension, extensionMiniSVG } from './extension.js';
import { mountAdvanced, advancedMiniSVG } from './advanced.js';
import { advancedDefinitions } from './advanced-config.js';
import { extensionDefinitions } from './extension-config.js';
import { mountRuleInference, ruleInferenceDefinition, ruleInferenceThumbnail } from './rule-inference-ui.js';
import { mountSwitchLearning, switchLearningDefinition, switchLearningThumbnail } from './switch-learning-ui.js';
import { mountVirtualMemory, virtualMemoryDefinition, virtualMemoryThumbnail } from './virtual-memory-ui.js';
import { mountCpuScheduling } from './cpu-scheduling-ui.js';
import { compilerTraceDefinition, compilerTraceThumbnail, mountCompilerTrace } from './compiler-trace-ui.js';
import { mountTransactionReplay, transactionReplayDefinition, transactionReplayThumbnail } from './transaction-replay-ui.js';
import { mountSqlWorkbench, sqlWorkbenchDefinition, sqlWorkbenchThumbnail } from './sql-workbench-ui.js';
import { mountPriorityQueue, priorityQueueDefinition, priorityQueueThumbnail } from './priority-queue-ui.js';
import { hashIndexDefinition, hashIndexThumbnail, mountHashIndex } from './hash-index-ui.js';
import { mountSearchBenchmark, searchBenchmarkDefinition, searchBenchmarkThumbnail } from './search-benchmark-ui.js';
import { mountThresholdEvaluation, thresholdEvaluationDefinition, thresholdEvaluationThumbnail } from './threshold-evaluation-ui.js';
import { gitMergeDefinition, gitMergeThumbnail, mountGitMerge } from './git-merge-ui.js';
import { dnsCacheDefinition, dnsCacheThumbnail, mountDnsCache } from './dns-cache-ui.js';
import { mountReplicaRead, replicaReadDefinition, replicaReadThumbnail } from './replica-read-ui.js';
import { depthBufferDefinition, depthBufferThumbnail, mountDepthBuffer } from './depth-buffer-ui.js';
import { diffuseLightingDefinition, diffuseLightingThumbnail, mountDiffuseLighting } from './diffuse-lighting-ui.js';
import { studyMinutesDefinition, studyMinutesThumbnail, mountStudyMinutes } from './study-minutes-ui.js';
import { kmeansDefinition, kmeansThumbnail, mountKmeans } from './kmeans-workbench-ui.js';
import { cableEchoDefinition, cableEchoThumbnail, mountCableEcho } from './cable-echo-ui.js';
import { affineTransformDefinition, affineTransformThumbnail, mountAffineTransform } from './affine-transform-ui.js';
import { intervalMergeDefinition, intervalMergeThumbnail, mountIntervalMerge } from './interval-merge-ui.js';
import { groupedValidationThumbnail, mountGroupedValidation } from './grouped-validation-ui.js';
import { mountPcaReconstruction, pcaReconstructionThumbnail } from './pca-reconstruction-ui.js';
import { mountReportSave, reportSaveDefinition, reportSaveThumbnail } from './report-save-ui.js';
import { mountTerminalFiles, terminalFilesDefinition, terminalFilesThumbnail } from './terminal-files-ui.js';
import { mountDependencyOrder, dependencyOrderDefinition, dependencyOrderThumbnail } from './dependency-order-ui.js';
import { mountPipelinePractice, pipelinePracticeThumbnail } from './pipeline-practice-ui.js';
import { mountElimination, eliminationDefinition, eliminationThumbnail } from './elimination-workbench-ui.js';
import { mountNearClip, nearClipDefinition, nearClipThumbnail } from './near-clipping-ui.js';
import { mountBoundedBuffer, boundedBufferDefinition, boundedBufferThumbnail } from './bounded-buffer-ui.js';
import { mountStackQueue } from './stack-queue-ui.js';
import { avlRotationThumbnail, mountAvlRotation } from './avl-rotation-ui.js';
import { huffmanLearningThumbnail, mountHuffmanLearning } from './huffman-learning-ui.js';
import { mountPerspectiveUv, perspectiveUvDefinition, perspectiveUvThumbnail } from './perspective-uv-ui.js';
import { gradientBacktrackDefinition, gradientBacktrackThumbnail, mountGradientBacktrack } from './gradient-backtrack-ui.js';
import { journalCommitDefinition, journalCommitThumbnail, mountJournalCommit } from './journal-commit-ui.js';
import { packetRouteDefinition, packetRouteThumbnail, mountPacketRoute } from './packet-route-ui.js';
import { arrayAddressDefinition, arrayAddressThumbnail, mountArrayAddress } from './array-address-ui.js';
import { batchSavepointDefinition, batchSavepointThumbnail, mountBatchSavepoint } from './batch-savepoint-ui.js';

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

const scienceTypes = new Set(['motion', 'pendulum', 'circuit', 'regression', 'sampling']);
export function mountSimulation(host, type, options = {}) {
  if (type==='ruleInference') return mountRuleInference(host,options);
  if (type==='switchLearning') return mountSwitchLearning(host,options);
  if (type==='virtualMemoryTrace') return mountVirtualMemory(host,options);
  if (type==='scheduler') return mountCpuScheduling(host,options);
  if (type==='compilerTrace') return mountCompilerTrace(host,options);
  if (type==='transactionReplay') return mountTransactionReplay(host,options);
  if (type==='sqlWorkbench') return mountSqlWorkbench(host,options);
  if (type==='priorityQueue') return mountPriorityQueue(host,options);
  if (type==='hashIndex') return mountHashIndex(host,options);
  if (type==='searchBenchmark') return mountSearchBenchmark(host,options);
  if (type==='thresholdEvaluation') return mountThresholdEvaluation(host,options);
  if (type==='gitMerge') return mountGitMerge(host,options);
  if (type==='dnsCache') return mountDnsCache(host,options);
  if (type==='replicaRead') return mountReplicaRead(host,options);
  if (type==='depthBuffer') return mountDepthBuffer(host,options);
  if (type==='diffuseLighting') return mountDiffuseLighting(host,options);
  if (type==='affine2D') return mountAffineTransform(host,options);
  if (type==='intervalMerge') return mountIntervalMerge(host,options);
  if (type==='groupedValidation') return mountGroupedValidation(host,options);
  if (type==='pca' && !options.legacyPca) return mountPcaReconstruction(host,options);
  if (type==='reportSave') return mountReportSave(host,options);
  if (type==='terminalFiles') return mountTerminalFiles(host,options);
  if (type==='dependencyOrder') return mountDependencyOrder(host,options);
  if (type==='pipelineCycle') return mountPipelinePractice(host,options);
  if (type==='gaussianElimination') return mountElimination(host,options);
  if (type==='nearClipping') return mountNearClip(host,options);
  if (type==='perspectiveUv') return mountPerspectiveUv(host,options);
  if (type==='gradientBacktrack') return mountGradientBacktrack(host,options);
  if (type==='journalCommit') return mountJournalCommit(host,options);
  if (type==='packetRoute') return mountPacketRoute(host,options);
  if (type==='arrayAddress') return mountArrayAddress(host,options);
  if (type==='batchSavepoint') return mountBatchSavepoint(host,options);
  if (type==='boundedBuffer') return mountBoundedBuffer(host,options);
  if (type==='stack') return mountStackQueue(host,options);
  if (type==='avlRotation' && host.closest('.avl-page')) return mountAvlRotation(host,options);
  if (type==='huffmanBuild' && host.closest('.huf-page')) return mountHuffmanLearning(host,options);
  if (type==='studyMinutes') return mountStudyMinutes(host,options);
  if (type==='kmeans' && !options.legacyKmeans) return mountKmeans(host,options);
  if (type==='cableEcho') return mountCableEcho(host,options);
  if (Object.hasOwn(advancedDefinitions,type)) return mountAdvanced(host,type,options);
  if (Object.hasOwn(extensionDefinitions,type)) return mountExtension(host,type,options);
  const wrapped = { ...options, onSave: typeof options.onSave === 'function' ? record => options.onSave({ ...record, result: { ...record.result, observation: host.querySelector('[data-existing-observation]')?.value.trim() || '' } }) : undefined };
  const cleanup = scienceTypes.has(type) ? mountScience(host, type, wrapped) : mountClassic(host, type, wrapped);
  const guide = {derivative:'先预测 Δx 接近 0 时割线斜率的变化，再调节参数验证。哪些条件下不能直接把平均变化率当作瞬时变化率？',vector:'先估计合向量的方向，再改变一个分量。试着找出两个非零向量相加等于零的条件。',function:'保持 a 不变，只改变 b；顶点的横坐标和图像的对称性怎样变化？',matrix:'比较单位矩阵、旋转矩阵与行列式为零的矩阵，观察面积与维度是否保持。',binary:'寻找一个数组中不存在的数，记录左右边界如何越过；为什么必须先排序？',sort:'分别记录冒泡与选择排序的比较过程，区分“比较次数”与“交换次数”。',motion:'把加速度设为负值，找出速度变为零的时刻；位置在此之后会如何变化？',pendulum:'把摆长增为四倍，周期是否也是四倍？再观察大摆角时近似条件的提示。',circuit:'保持电源电压不变，对比串联与并联；解释每个电阻上的电压、电流为什么不同。',regression:'保持多数数据不变，移动一个点；比较斜率和 R²，讨论高 R² 能否证明因果关系。',sampling:'加入一个特别大的观测值，比较均值、样本标准差与总体口径标准差。'}[type];
  const observation = document.createElement('section'); observation.className='lab-observation lab-existing-observation';
  const label=document.createElement('label');label.textContent='观察与解释';label.htmlFor='existing-observation-'+type;
  const prompt=document.createElement('p');prompt.textContent=guide||'比较两组参数，解释结果的差异。';
  const input=document.createElement('textarea');input.id=label.htmlFor;input.dataset.existingObservation='';input.maxLength=800;input.placeholder='记录观察后，点击上方“保存实验记录”一同保存。';
  observation.append(label,prompt,input);host.append(observation);
  return ()=>{cleanup?.();observation.remove();};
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
