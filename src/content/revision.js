import { revisionMathChapters } from './revision-math.js';
import { revisionCsChapters } from './revision-cs.js';
import { revisionPhysicsChapters } from './revision-physics.js';
import { revisionDataChapters } from './revision-data.js';
import { dynamicMathRevision } from './dynamic-math-revision.js';
import { dynamicCsRevision } from './dynamic-cs-revision.js';
import { dynamicPhysicsRevision } from './dynamic-physics-revision.js';
import { dynamicDataRevision } from './dynamic-data-revision.js';
import { continuityMathRevision } from './continuity-math.js';
import { continuityCsRevision } from './continuity-cs.js';
import { continuityPhysicsRevision } from './continuity-physics.js';
import { continuityDataRevision } from './continuity-data.js';
import { undergraduateRevision } from './undergraduate-depth.js';

export const revisedChapters = {
  ...revisionMathChapters, ...revisionCsChapters, ...revisionPhysicsChapters, ...revisionDataChapters,
  ...dynamicMathRevision, ...dynamicCsRevision, ...dynamicPhysicsRevision, ...dynamicDataRevision,
  ...continuityMathRevision, ...continuityCsRevision, ...continuityPhysicsRevision, ...continuityDataRevision,
  ...undergraduateRevision,
};

export const experimentBindings = {
  'ode-equilibrium': 'phasePortrait',
  'math-numerical-linear-temperature-model-verification': 'boundaryGrid',
  'cs-concurrent-locks-deadlock': 'deadlockBench',
  'math-fourier-harmonic-acceptance-case': 'windowSpectrum',
  'physics-transmission-lines-matching-and-power': 'quarterWaveMatch',
  'cs-db-internals-join-plans': 'externalMerge',
  'data-classification-transfer': 'priorShift',
  'math-numerical-linear-sequential-and-sparse-updates': 'conjugateGradient',
  'physics-wave-optics-fringe-measurement': 'filmInterference',
  'cs-graphics-triangle-rasterization': 'triangleRaster',
  'data-experiment-design-decision-rules': 'sequentialLooks',
  'math-numerical-transfer': 'nodeInterpolation',
  'physics-thermodynamics-heat-capacity-adiabatic': 'pistonProcesses',
  'cs-graph-algorithms-minimum-spanning-tree': 'kruskalForest',
  'data-pipeline-partition-aggregate': 'onlineVariance',
  'cs-information-coding-symbols-and-bits': 'textBytes',
  'cs-memory-4': 'cacheAddress',
  'causal-case': 'trendDifference',
  'cs-architecture-5': 'pipelineCycle',
  'ode-separation': 'integratingFactor',
  'cs-trees-2': 'avlRotation',
  'physics-quantum-operators-and-measurement': 'spinAnalyzer',
  'residual-pattern': 'deletedResidual',
  'math-optimization-6': 'objectiveSweep',
  'cs-graphs-3': 'dfsTimeline',
  'physics-statics-5': 'impactRestitution',
  'data-features-missing': 'trainingImputer',
  'cs-floating-point-rounding-scale': 'floatRounding',
  'cs-hci-usability-comparison': 'pointingTargets',
  'physics-similarity-competing-similarity': 'scaleFlume',
  'data-operations-drift': 'residualMonitor',
  'numerical-case': 'safeguardedNewton',
  'cs-embedded-buffer-and-time-budget': 'embeddedSampling',
  'physics-statistical-partition-function': 'boltzmannLevels',
  'data-neural-backpropagation': 'neuralBackprop',
  'math-complex-analysis-complex-derivative':'complexQuotient',
  'cs-computability-finite-state':'remainderMachine',
  'physics-measurement-calibration':'twoPointCalibration',
  'data-pipeline-idempotent-merge':'eventDeduplication',
  'math-multivariable-gradient-direction': 'surfaceGradient',
  'cs-graphs-5': 'routingDijkstra',
  'physics-rotation-inertia': 'rotorInertia',
  'data-logistic-queue-classifier': 'reviewThreshold',
  'math-random-variables-binomial': 'binomialTrials',
  'cs-concurrent-lost-update': 'lostUpdate',
  'physics-thermodynamics-entropy': 'thermalBalance',
  'data-model-training-model-selection': 'groupedValidation',
};

export function reviseCourses(courses) {
  const known = new Set(courses.flatMap(course => course.chapters.map(chapter => chapter.id)));
  for (const id of [...Object.keys(revisedChapters), ...Object.keys(experimentBindings)]) {
    if (!known.has(id)) throw new Error('Unknown revised chapter: ' + id);
  }
  return courses.map(course => ({
    ...course,
    chapters: course.chapters.map(chapter => {
      const revision = revisedChapters[chapter.id];
      return {
        ...chapter,
        ...(revision ? {
          body: revision.body,
          ...(revision.keyPoints ? { keyPoints: revision.keyPoints } : {}),
          formula: revision.depth.formula,
          example: revision.depth.scenario,
          depth: { ...chapter.depth, ...revision.depth },
        } : {}),
        ...(experimentBindings[chapter.id] ? { simulation: experimentBindings[chapter.id] } : {}),
      };
    }),
  }));
}

export function revisionQuestions(courses) {
  return courses.flatMap(course => course.chapters.flatMap(chapter => {
    const revision = revisedChapters[chapter.id];
    if (!revision) return [];
    return revision.questions.map((question, index) => ({
      id: 'q-revision-' + chapter.id + '-' + (index + 1),
      subject: course.subject, courseId: course.id, chapterId: chapter.id,
      concept: chapter.concepts[0], title: chapter.title + ' · ' + (index + 1),
      prompt: question.prompt, choices: question.options, answer: question.answer,
      explanation: question.explanation, hints: [question.hint],
      ...(question.assessmentType ? { assessmentType: question.assessmentType } : {}),
      reasoning: [question.explanation], source: '平台原创教学练习',
    }));
  }));
}
