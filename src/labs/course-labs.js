import { courses } from '../content/index.js';
import { learningSystems } from '../content/course-system.js';
import { labDefinitions } from './index.js';
import { advancedDefinitions } from './advanced-config.js';

const courseMap = new Map(courses.map((course, index) => [course.id, { course, index }]));
const chapterLinks = new Map();
for (const course of courses) {
  for (const chapter of course.chapters) {
    if (!chapter.simulation) continue;
    const existing = chapterLinks.get(chapter.simulation) || [];
    chapterLinks.set(chapter.simulation, [...existing, { course, chapter }]);
  }
}

const extraLabChapters = {
  arrayAddress: ['cs-sequences-1'],
  textBytes: ['cs-cli-project-read-json'],
  studyMinutes: ['programming-variables', 'programming-functions', 'programming-errors'],
  cableEcho: ['physics-transmission-lines-pulse-timing', 'physics-transmission-lines-matching-and-power'],
  phasePortrait: ['ode-euler','ode-case'],
  boundaryGrid: ['math-pde-laplace-equation', 'math-pde-cooling-grid-case'],
  externalMerge: ['algorithms-sort'],
  knapsack: ['cs-algorithm-design-rolling-capacity'],
  windowSpectrum: ['math-fourier-period-and-orthogonality'],
  quarterWaveMatch: ['physics-transmission-lines-reflection-and-load'],
  priorShift: ['class-imbalance'],
  conjugateGradient: ['math-numerical-linear-conditioning-and-perturbation'],
  gaussianElimination: ['linear-system', 'math-numerical-linear-equations-and-residuals'],
  filmInterference: ['optics-refraction'],
  triangleRaster: ['cs-graphics-projection','cs-graphics-depth-and-color'],
  sequentialLooks: ['data-experiment-design-error-rates','multiple-comparisons'],
  dependencyOrder: ['math-discrete-application'],
  kruskalForest: ['cs-graphs-6','cs-graph-algorithms-route-network-audit'],
  onlineVariance: ['data-grouping','cs-floating-point-cancellation'],
  trendDifference: ['causal-adjustment','data-causality-transfer'],
  outlier: ['residual-pattern'],
  deletedResidual: ['regression-fit', 'data-model-explanation-coefficients'],
  integratingFactor: ['ode-case'],
  avlRotation: ['cs-trees-6'],
  spinAnalyzer: ['physics-quantum-two-level-time-evolution'],
  objectiveSweep: ['math-optimization-2', 'math-optimization-3'],
  impactRestitution: ['physics-statics-6'],
  safeguardedNewton: ['math-local-approximation-tangent-model'],
  embeddedSampling: ['cs-embedded-adc-and-sampling', 'cs-embedded-timer-period'],
  boltzmannLevels: ['physics-statistical-boltzmann-weights', 'physics-statistical-energy-fluctuations'],
  neuralBackprop: ['data-neural-forward-pass', 'data-neural-batch-and-step'],
  matrix: ['cs-graphics-homogeneous-transforms','linear-transform'],
  confidence: ['uncertainty-expression'],
  curveCurvature: ['vector-direction', 'math-vector-calculus-space-curves'],
  huffmanBuild: ['cs-trees-5'],
  priorityQueue: ['cs-trees-4'],
  pipelineCycle: ['cs-architecture-6'],
  boundedBuffer: ['cs-concurrent-locks-deadlock', 'cs-os-process-thread-states', 'cs-sequences-6'],
  hash: ['cs-trees-6'],
  hashIndex: ['cs-trees-6', 'cs-db-internals-index-selectivity'],
  searchBenchmark: ['binary-search', 'cs-research-methods-reproduction', 'cs-research-methods-claims',
    'cs-amortized-structures-benchmark-worst-and-total'],
  thresholdEvaluation: ['validation-nested', 'validation-release'],

  intervalCoverage: ['validation-nested'],
  functionProjection: ['math-spectral-orthogonal-fit'],
  pca: ['math-spectral-pca-calibration','data-dimension-covariance','data-dimension-projection-case'],
  reportSave: ['cs-file-systems-journal-replay', 'cs-file-systems-storage-benchmark', 'cs-io-systems-dma-and-durable-completion'],
  terminalFiles: ['cs-computer-use-paths'],
  stateWorkflow: ['database-transaction', 'web-state', 'security-identity'],
  transactionReplay: ['cs-database-transfer','cs-database-application','cs-software-design-state-invariants',
    'cs-engineering-application','data-pipeline-reproducible-release'],
  sqlWorkbench: ['database-keys','cs-data-transfer','data-grouping','cs-db-internals-index-selectivity',
    'cs-db-internals-join-plans','cs-db-internals-inventory-plan-case','data-pipeline-reproducible-release'],
  lineReflection: ['physics-ac-circuits-series-impedance'],
  spatialInterpolation: ['validation-folds'],
  projection: ['geometry-projection'],
  trig: ['trig-wave'],
  taylor: ['math-local-approximation-quadratic-correction'],
  bisection: ['numerical-case'],
  scheduler: ['cs-systems-application'],
  virtualMemoryTrace: ['cs-os-working-set','cs-memory-6'],
  expressionTrace: ['cs-compilers-3'],
  compilerTrace: ['cs-compilers-6','cs-language-types-syntax-and-trees'],
  resonance: ['waves-damping'],
  refraction: ['optics-refraction'],
  rc: ['physics-circuits-transfer'],
  selection: ['collection-stratified'],
  seasonalBacktest: ['time-evaluation'],
  heatDiffusion: ['math-pde-cooling-grid-case'],
  leastSquares: ['model-fitting', 'math-qr-calibration-design-and-residual'],
  surfaceGradient: ['math-gradient-methods-curvature-and-step'],
  induction: ['physics-electromagnetism-faraday-flux-change'],
  feedbackTank: ['control-feedback'],
  hydrogenSpectrum: ['physics-light-measurement-photoelectric-threshold', 'physics-modern-atomic-spectrum', 'physics-quantum-stationary-schrodinger-equation'],
  bandDispersion: ['physics-solid-state-electron-bands'],
  bayesianUpdate: ['data-statistical-models-prior-posterior'],
  remainderMachine: ['math-proof-induction'],
  modularMeet: ['math-algebraic-structures-congruence-synthesis'],
  fixedPointConvergence: ['math-real-analysis-cauchy-series', 'math-metric-topology-cauchy-and-completeness'],
  sort: ['cs-complexity-input-growth'],
  instruction: ['digital-instruction'],
  sliding: ['data-features-windows'],
  regression: ['data-model-explanation-coefficients'],
  sampling: ['physics-measurement-repeated-observations'],
  eventDeduplication: ['data-grouping'],
  bfs: ['cs-ai-foundations-state-space'],
  binary: ['testing-boundaries'],
  spring: ['materials-elastic'],
  coupledModes: ['physics-analytical-mechanics-coupled-tray-capstone'],
  twoPointCalibration: ['engineering-uncertainty', 'data-measurement-error-measurement-audit'],
};
const chapterOwners = new Map(courses.flatMap(course => course.chapters.map(chapter => [chapter.id, { course, chapter }])));

export function labLessons(id) {
  const linked = chapterLinks.get(id) || [];
  const suggested = Object.hasOwn(extraLabChapters, id)
    ? extraLabChapters[id].map(chapterId => chapterOwners.get(chapterId)) : [];
  const definition = advancedDefinitions[id];
  const course = courseMap.get(definition?.courseId)?.course;
  const chapter = course?.chapters.find(item => item.id === definition?.chapterId);
  const associated = [...linked, ...suggested.filter(item => !linked.some(link => link.chapter === item.chapter))];
  if (!chapter || associated.some(item => item.chapter === chapter)) return associated;
  return [{ course, chapter }, ...associated];
}

const labsByChapter = new Map();
for (const id of Object.keys(labDefinitions)) {
  for (const { chapter } of labLessons(id)) {
    const ids = labsByChapter.get(chapter.id) || [];
    ids.push(id);
    labsByChapter.set(chapter.id, ids);
  }
}

export function labsForChapter(chapterId) {
  return labsByChapter.get(chapterId) || [];
}

function placement(id, subject) {
  const linked = labLessons(id).find(item => item.course.subject === subject);
  if (linked) {
    return { course: linked.course.id, chapter: linked.course.chapters.indexOf(linked.chapter) };
  }
  return { course: undefined, chapter: Number.MAX_SAFE_INTEGER };
}

export function orderedLabStages(subject) {
  const system = learningSystems[subject];
  if (!system) return [];
  const placed = Object.entries(labDefinitions).filter(([, lab]) => lab.subject === subject)
    .map(([id, lab]) => ({ id, lab, ...placement(id, subject) }))
    .sort((a, b) => (courseMap.get(a.course)?.index ?? Infinity) - (courseMap.get(b.course)?.index ?? Infinity)
      || a.chapter - b.chapter);
  const stages = system.stages.map(({ id, title, courseIds }) => ({
    id, title, items: placed.filter(item => courseIds.includes(item.course)),
  }));
  const assigned = new Set(stages.flatMap(stage => stage.items.map(item => item.id)));
  const loose = placed.filter(item => !assigned.has(item.id));
  if (loose.length) stages.push({ id: 'additional', title: '拓展实验', items: loose });
  return stages.filter(stage => stage.items.length);
}
