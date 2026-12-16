// Bundle labs using the same workbench helpers together. Only the active lab's
// stylesheet is installed, even if a sibling is in the same downloaded module.
export const dedicatedGroups = {
  intro: ['terminalFiles', 'studyMinutes'],
  sql: ['sqlWorkbench', 'switchLearning'],
  systems: ['virtualMemoryTrace', 'pipelineCycle', 'boundedBuffer'],
  data: ['batchSavepoint', 'reportSave', 'journalCommit', 'packetRoute'],
  structures: ['arrayAddress', 'stack', 'intervalMerge', 'dependencyOrder'],
  geometry: ['affine2D', 'nearClipping', 'perspectiveUv', 'depthBuffer'],
  methods: ['gaussianElimination', 'pca', 'gradientBacktrack', 'ruleInference'],
  replay: ['scheduler', 'compilerTrace', 'transactionReplay'],
  analysis: ['priorityQueue', 'hashIndex', 'searchBenchmark', 'thresholdEvaluation'],
  networks: ['gitMerge', 'dnsCache', 'replicaRead'],
  metrics: ['diffuseLighting', 'kmeans', 'cableEcho'],
};

export const modelGroups = {
  address: ['cacheAddress', 'textBytes', 'huffmanBuild'],
  paths: ['countingProducts', 'signedRoutes', 'avlRotation', 'routingDijkstra',
    'kruskalForest', 'dfsTimeline', 'objectiveSweep', 'expressionTrace'],
  runtime: ['deadlockBench', 'queueFeedback', 'lostUpdate', 'binomialTrials',
    'externalMerge', 'parallelReduction', 'queryPlan', 'journalingRecovery', 'distributedQuorum'],
  signals: ['lineReflection', 'quarterWaveMatch', 'floatRounding', 'pointingTargets',
    'remainderMachine', 'prefixForwarding', 'eventDeduplication'],
  transforms: ['surfaceGradient', 'modularMeet', 'markovTraffic', 'imageConvolution',
    'triangleRaster', 'stateWorkflow'],
  numerical: ['nodeInterpolation', 'iterativeLinear', 'conjugateGradient', 'boundaryGrid', 'integratingFactor'],
  inference: ['twoPointCalibration', 'missingMechanism', 'intervalCoverage'],
  prediction: ['groupedValidation', 'neuralBackprop', 'embeddedSampling', 'safeguardedNewton', 'deletedResidual',
    'reviewThreshold', 'priorShift', 'trainingImputer', 'onlineVariance', 'residualMonitor'],
};

function files(groups) {
  return new Map(Object.entries(groups).flatMap(([group, types]) =>
    types.map(type => [type, 'lesson-lab-'+group+'.js'])));
}

const workbenches = files(dedicatedGroups);
const models = files(modelGroups);

export function lessonSimulationFile(type) {
  return workbenches.get(type) || (models.has(type) ? 'lesson-lab-model.js' : 'lesson-lab-engine.js');
}

export function lessonModelFile(type) {
  return models.get(type);
}
