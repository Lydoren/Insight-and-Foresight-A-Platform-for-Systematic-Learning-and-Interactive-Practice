export function schedulingScenarioForChapter(chapterId) {
  if (chapterId === 'cs-os-cpu-scheduling') return 'classroom';
  if (chapterId === 'cs-os-process-thread-states') return 'io';
  return 'legacy';
}

const chapterScoped = new Set([
  'compilerTrace', 'transactionReplay', 'sqlWorkbench', 'priorityQueue', 'hashIndex',
  'searchBenchmark', 'thresholdEvaluation', 'gitMerge', 'dnsCache', 'replicaRead',
  'depthBuffer', 'diffuseLighting', 'studyMinutes', 'cableEcho', 'kmeans',
]);

export function simulationSessionKey(type, chapterId, { legacyKmeans = false, legacyPca = false } = {}) {
  if (type === 'scheduler') return 'scheduler/'+schedulingScenarioForChapter(chapterId);
  if (type === 'kmeans' && legacyKmeans) return 'kmeans/classic';
  if (legacyPca) return 'pca/classic';
  return chapterScoped.has(type) ? type+'/'+(chapterId ?? 'entry') : type;
}
