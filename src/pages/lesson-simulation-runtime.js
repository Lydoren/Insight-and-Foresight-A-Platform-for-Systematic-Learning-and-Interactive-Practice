import { simulationSessionKey } from '../labs/simulation-session-key.js';
import { experimentSessions, rememberExperiment } from '../core/experiment-sessions.js';
import { appendStoredExperiment } from '../core/experiment-storage.js';
import { notify } from '../core/notify.js';

// Styles use the same cascade order as scripts/site-styles.json.
const orderedStyles = [
  ['labs/simulations.css'],
  ['labs/science.css','motion','pendulum','circuit','regression','sampling'],
  ['labs/extension.css'],
  ['labs/advanced.css'],
  ['labs/affine-transform.css','affine2D'],
  ['styles/workspaces-v3.css'],
  ['styles/workspace-v4.css'],
  ['styles/experiments-v4.css'],
  ['styles/subject-tactile.css'],
  ['styles/priority-queue.css','priorityQueue'],
  ['styles/hash-index.css','hashIndex'],
  ['styles/search-benchmark.css','searchBenchmark'],
  ['styles/threshold-evaluation.css','thresholdEvaluation'],
  ['styles/git-merge.css','gitMerge'],
  ['styles/dns-cache.css','dnsCache'],
  ['styles/replica-read.css','replicaRead'],
  ['styles/depth-buffer.css','depthBuffer'],
  ['styles/diffuse-lighting.css','diffuseLighting'],
  ['styles/study-minutes-trace.css','studyMinutes'],
  ['styles/kmeans-workbench.css','kmeans'],
  ['styles/cable-echo.css','cableEcho'],
  ['styles/rule-inference.css','ruleInference'],
  ['styles/switch-learning.css','switchLearning'],
  ['styles/virtual-memory.css','virtualMemoryTrace'],
  ['styles/cpu-scheduling.css','scheduler'],
  ['styles/compiler-trace.css','compilerTrace'],
  ['styles/transaction-replay.css','transactionReplay'],
  ['styles/sql-workbench.css','sqlWorkbench'],
  ['styles/logic-gate.css','gates'],
  ['styles/interval-merge.css','intervalMerge'],
  ['styles/grouped-validation.css','groupedValidation'],
  ['styles/pca-reconstruction.css','pca'],
  ['styles/report-save.css','reportSave'],
  ['styles/dependency-order.css','dependencyOrder'],
  ['styles/pipeline-practice.css','pipelineCycle'],
  ['styles/elimination-workbench.css','gaussianElimination'],
  ['styles/near-clipping.css','nearClipping'],
  ['styles/perspective-uv.css','perspectiveUv'],
  ['styles/gradient-backtrack.css','gradientBacktrack'],
  ['styles/journal-commit.css','journalCommit'],
  ['styles/packet-route.css','packetRoute'],
  ['styles/batch-savepoint.css','batchSavepoint'],
  ['styles/bounded-buffer.css','boundedBuffer'],
  ['styles/terminal-files.css','terminalFiles'],
];

export function lessonSimulationStyles(type) {
  return orderedStyles.filter(([, ...types]) => !types.length || types.includes(type)).map(([path]) => 'src/'+path);
}

export function withLessonSimulation(mount, host, type, chapterId) {
  if (!host || !type) return () => {};
  const key = simulationSessionKey(type, chapterId);
  return mount(host, type, {
    chapterId,
    session: experimentSessions.get(key),
    onSuspend: snapshot => rememberExperiment(key, snapshot),
    onSave(record) {
      const saved = appendStoredExperiment(record);
      notify(saved ? '实验参数与结果已保存' : '当前浏览器无法保存，请导出记录备份');
      return saved;
    },
  });
}
