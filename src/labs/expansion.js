import { mathExpansionDefinitions, mathExpansionModels, mathExpansionVisuals } from './expansion-math.js';
import { dynamicLabDefinitions, dynamicLabModels, dynamicLabVisuals } from './dynamic-lessons.js';
import { continuityDefinitions, continuityModels } from './continuity-models.js';
import { continuityVisuals } from './continuity-visuals.js';
import { definitions as coverageInteractionCS, models as interactionCSModels, visuals as interactionCSVisuals } from './coverage-interaction-cs.js';
import { definitions as coverageInteractionScience, models as interactionScienceModels, visuals as interactionScienceVisuals } from './coverage-interaction-science.js';
import { learningPathDefinitions, learningPathModels } from './learning-path-models.js';
import { learningPathVisuals } from './learning-path-visuals.js';
import * as mathPhysicsBench from './bench-math-physics.js';
import * as avlBench from './bench-avl.js';
import { pipelineDefinition, pipelineCycle, pipelineVisual } from './bench-pipeline.js';
import { phaseDefinition, phasePortrait, phaseVisual } from './bench-phase.js';
import { gridDefinition, boundaryGrid, gridVisual } from './bench-grid.js';
import { deadlockDefinition, deadlockBench, deadlockVisual } from './bench-deadlock.js';
import { spectrumDefinition, windowSpectrum, spectrumVisual } from './bench-spectrum.js';
import { quarterWaveDefinition, quarterWaveMatch, quarterWaveVisual } from './bench-quarter-wave.js';
import { externalMergeDefinition, externalMerge, externalMergeVisual } from './bench-external-merge.js';
import { priorShiftDefinition, priorShift, priorShiftVisual } from './bench-prior-shift.js';
import { conjugateGradientDefinition, conjugateGradient, conjugateGradientVisual } from './bench-conjugate-gradient.js';
import { filmInterferenceDefinition, filmInterference, filmInterferenceVisual } from './bench-film-interference.js';
import { triangleRasterDefinition, triangleRaster, triangleRasterVisual } from './bench-triangle-raster.js';
import { sequentialLooksDefinition, sequentialLooks, sequentialLooksVisual } from './bench-sequential-looks.js';
import { nodeInterpolationDefinition, nodeInterpolation, nodeInterpolationVisual } from './bench-node-interpolation.js';
import { pistonProcessesDefinition, pistonProcesses, pistonProcessesVisual } from './bench-piston-processes.js';
import { kruskalForestDefinition, kruskalForest, kruskalForestVisual } from './bench-kruskal-forest.js';
import { onlineVarianceDefinition, onlineVariance, onlineVarianceVisual } from './bench-online-variance.js';
import { textBytesDefinition,textBytes,textBytesVisual } from './bench-text-bytes.js';
import { cacheAddressDefinition,cacheAddress,cacheAddressVisual } from './bench-cache-address.js';
import { didDefinition, trendDifference, didVisual } from './bench-did.js';
import * as regressionBench from './bench-regression.js';
import { teachingMathCsDefinitions, teachingMathCsModels, teachingMathCsVisuals } from './teaching-math-cs.js';
import { teachingPhysicsDataDefinitions, teachingPhysicsDataModels, teachingPhysicsDataVisuals } from './teaching-physics-data.js';
import { coverageMathDefinitions, coverageMathModels, coverageMathVisuals } from './coverage-math.js';
import { coverageCsDefinitions, coverageCsModels, coverageCsVisuals } from './coverage-cs.js';
import { coveragePhysicsDefinitions, coveragePhysicsModels, coveragePhysicsVisuals } from './coverage-physics.js';
import { coverageDataDefinitions, coverageDataModels, coverageDataVisuals } from './coverage-data.js';
import { foundationDefinitions, foundationModels, foundationVisuals } from './coverage-foundations.js';
import { csExpansionDefinitions, csExpansionModels, csExpansionVisuals } from './expansion-cs.js';
import { physicsExpansionDefinitions, physicsExpansionModels, physicsExpansionVisuals } from './expansion-physics.js';
import { dataExpansionDefinitions, dataExpansionModels, dataExpansionVisuals } from './expansion-data.js';

import { nextMathDefinitions, nextMathModels, nextMathVisuals } from './next-math.js';
import { nextCsDefinitions, nextCsModels, nextCsVisuals } from './next-cs.js';
import { nextPhysicsDefinitions, nextPhysicsModels, nextPhysicsVisuals } from './next-physics.js';
import { nextDataDefinitions, nextDataModels, nextDataVisuals } from './next-data.js';

import { deepenMathDefinitions, deepenMathModels, deepenMathVisuals } from './deepen-math.js';
import { deepenCsDefinitions, deepenCsModels, deepenCsVisuals } from './deepen-cs.js';
import { deepenPhysicsDefinitions, deepenPhysicsModels, deepenPhysicsVisuals } from './deepen-physics.js';
import { deepenDataDefinitions, deepenDataModels, deepenDataVisuals } from './deepen-data.js';

import { mathCsDefinitions, mathCsModels, mathCsVisuals } from './extension-math-cs.js';
import { physicsDataDefinitions, physicsDataModels, physicsDataVisuals } from './extension-physics-data.js';

import { sequenceMathDefinitions, sequenceMathModels, sequenceMathVisuals } from './sequence-math.js';
import { topicsMathDefinitions, topicsMathModels, topicsMathVisuals } from './topics-math.js';
import { methodsMathDefinitions, methodsMathModels, methodsMathVisuals } from './methods-math.js';
import { applicationMathDefinitions, applicationMathModels, applicationMathVisuals } from './application-math.js';
import { sequenceCsDefinitions, sequenceCsModels, sequenceCsVisuals } from './sequence-cs.js';
import { topicsCsDefinitions, topicsCsModels, topicsCsVisuals } from './topics-cs.js';
import { methodsCsDefinitions, methodsCsModels, methodsCsVisuals } from './methods-cs.js';
import { applicationCsDefinitions, applicationCsModels, applicationCsVisuals } from './application-cs.js';
import { sequencePhysicsDefinitions, sequencePhysicsModels, sequencePhysicsVisuals } from './sequence-physics.js';
import { topicsPhysicsDefinitions, topicsPhysicsModels, topicsPhysicsVisuals } from './topics-physics.js';
import { methodsPhysicsDefinitions, methodsPhysicsModels, methodsPhysicsVisuals } from './methods-physics.js';
import { applicationPhysicsDefinitions, applicationPhysicsModels, applicationPhysicsVisuals } from './application-physics.js';
import { sequenceDataDefinitions, sequenceDataModels, sequenceDataVisuals } from './sequence-data.js';
import { topicsDataDefinitions, topicsDataModels, topicsDataVisuals } from './topics-data.js';
import { methodsDataDefinitions, methodsDataModels, methodsDataVisuals } from './methods-data.js';
import { applicationDataDefinitions, applicationDataModels, applicationDataVisuals } from './application-data.js';
export const expansionDefinitions = {
  pipelineCycle:pipelineDefinition,
  phasePortrait:phaseDefinition,
  boundaryGrid:gridDefinition,
  deadlockBench:deadlockDefinition,
  windowSpectrum:spectrumDefinition,
  quarterWaveMatch:quarterWaveDefinition,
  externalMerge:externalMergeDefinition,
  priorShift:priorShiftDefinition,
  conjugateGradient:conjugateGradientDefinition,
  filmInterference:filmInterferenceDefinition,
  triangleRaster:triangleRasterDefinition,
  sequentialLooks:sequentialLooksDefinition,
  nodeInterpolation:nodeInterpolationDefinition,
  pistonProcesses:pistonProcessesDefinition,
  kruskalForest:kruskalForestDefinition,
  onlineVariance:onlineVarianceDefinition,
  textBytes:textBytesDefinition,
  cacheAddress:cacheAddressDefinition,
  trendDifference:didDefinition,
  ...mathPhysicsBench.definitions, ...avlBench.definitions, ...regressionBench.definitions,
  ...teachingMathCsDefinitions, ...teachingPhysicsDataDefinitions,
  ...coverageInteractionCS, ...coverageInteractionScience, ...learningPathDefinitions,
  ...continuityDefinitions,
  ...dynamicLabDefinitions,
  ...coverageMathDefinitions, ...coverageCsDefinitions, ...coveragePhysicsDefinitions, ...coverageDataDefinitions, ...foundationDefinitions,
  ...mathExpansionDefinitions,
  ...nextMathDefinitions,
  ...deepenMathDefinitions,
  ...sequenceMathDefinitions,
  ...topicsMathDefinitions,
  ...methodsMathDefinitions,
  ...applicationMathDefinitions,
  ...csExpansionDefinitions,
  ...nextCsDefinitions,
  ...deepenCsDefinitions,
  ...sequenceCsDefinitions,
  ...topicsCsDefinitions,
  ...methodsCsDefinitions,
  ...applicationCsDefinitions,
  ...physicsExpansionDefinitions,
  ...nextPhysicsDefinitions,
  ...deepenPhysicsDefinitions,
  ...sequencePhysicsDefinitions,
  ...topicsPhysicsDefinitions,
  ...methodsPhysicsDefinitions,
  ...applicationPhysicsDefinitions,
  ...dataExpansionDefinitions,
  ...nextDataDefinitions,
  ...deepenDataDefinitions,
  ...sequenceDataDefinitions,
  ...topicsDataDefinitions,
  ...methodsDataDefinitions,
  ...applicationDataDefinitions,
  ...mathCsDefinitions,
  ...physicsDataDefinitions,
};

export const expansionModels = {
  pipelineCycle,
  phasePortrait,
  boundaryGrid,
  deadlockBench,
  windowSpectrum,
  quarterWaveMatch,
  externalMerge,
  priorShift,
  conjugateGradient,
  filmInterference,
  triangleRaster,
  sequentialLooks,
  nodeInterpolation,
  pistonProcesses,
  kruskalForest,
  onlineVariance,
  textBytes,
  cacheAddress,
  trendDifference,
  ...mathPhysicsBench.models, ...avlBench.models, ...regressionBench.models,
  ...teachingMathCsModels, ...teachingPhysicsDataModels,
  ...interactionCSModels, ...interactionScienceModels, ...learningPathModels,
  ...continuityModels,
  ...dynamicLabModels,
  ...coverageMathModels, ...coverageCsModels, ...coveragePhysicsModels, ...coverageDataModels, ...foundationModels,
  ...mathExpansionModels,
  ...nextMathModels,
  ...deepenMathModels,
  ...sequenceMathModels,
  ...topicsMathModels,
  ...methodsMathModels,
  ...applicationMathModels,
  ...csExpansionModels,
  ...nextCsModels,
  ...deepenCsModels,
  ...sequenceCsModels,
  ...topicsCsModels,
  ...methodsCsModels,
  ...applicationCsModels,
  ...physicsExpansionModels,
  ...nextPhysicsModels,
  ...deepenPhysicsModels,
  ...sequencePhysicsModels,
  ...topicsPhysicsModels,
  ...methodsPhysicsModels,
  ...applicationPhysicsModels,
  ...dataExpansionModels,
  ...nextDataModels,
  ...deepenDataModels,
  ...sequenceDataModels,
  ...topicsDataModels,
  ...methodsDataModels,
  ...applicationDataModels,
  ...mathCsModels,
  ...physicsDataModels,
};

export const expansionVisuals = {
  pipelineCycle:pipelineVisual,
  phasePortrait:phaseVisual,
  boundaryGrid:gridVisual,
  deadlockBench:deadlockVisual,
  windowSpectrum:spectrumVisual,
  quarterWaveMatch:quarterWaveVisual,
  externalMerge:externalMergeVisual,
  priorShift:priorShiftVisual,
  conjugateGradient:conjugateGradientVisual,
  filmInterference:filmInterferenceVisual,
  triangleRaster:triangleRasterVisual,
  sequentialLooks:sequentialLooksVisual,
  nodeInterpolation:nodeInterpolationVisual,
  pistonProcesses:pistonProcessesVisual,
  kruskalForest:kruskalForestVisual,
  onlineVariance:onlineVarianceVisual,
  textBytes:textBytesVisual,
  cacheAddress:cacheAddressVisual,
  trendDifference:didVisual,
  ...mathPhysicsBench.visuals, ...avlBench.visuals, ...regressionBench.visuals,
  ...teachingMathCsVisuals, ...teachingPhysicsDataVisuals,
  ...interactionCSVisuals, ...interactionScienceVisuals, ...learningPathVisuals,
  ...continuityVisuals,
  ...dynamicLabVisuals,
  ...coverageMathVisuals, ...coverageCsVisuals, ...coveragePhysicsVisuals, ...coverageDataVisuals, ...foundationVisuals,
  ...mathExpansionVisuals,
  ...nextMathVisuals,
  ...deepenMathVisuals,
  ...sequenceMathVisuals,
  ...topicsMathVisuals,
  ...methodsMathVisuals,
  ...applicationMathVisuals,
  ...csExpansionVisuals,
  ...nextCsVisuals,
  ...deepenCsVisuals,
  ...sequenceCsVisuals,
  ...topicsCsVisuals,
  ...methodsCsVisuals,
  ...applicationCsVisuals,
  ...physicsExpansionVisuals,
  ...nextPhysicsVisuals,
  ...deepenPhysicsVisuals,
  ...sequencePhysicsVisuals,
  ...topicsPhysicsVisuals,
  ...methodsPhysicsVisuals,
  ...applicationPhysicsVisuals,
  ...dataExpansionVisuals,
  ...nextDataVisuals,
  ...deepenDataVisuals,
  ...sequenceDataVisuals,
  ...topicsDataVisuals,
  ...methodsDataVisuals,
  ...applicationDataVisuals,
  ...mathCsVisuals,
  ...physicsDataVisuals,
};
