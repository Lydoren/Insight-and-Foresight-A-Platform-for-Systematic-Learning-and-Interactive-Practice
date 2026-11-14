import { mathExpansionDefinitions, mathExpansionModels, mathExpansionVisuals } from './expansion-math.js';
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
import { sequenceCsDefinitions, sequenceCsModels, sequenceCsVisuals } from './sequence-cs.js';
import { sequencePhysicsDefinitions, sequencePhysicsModels, sequencePhysicsVisuals } from './sequence-physics.js';
import { sequenceDataDefinitions, sequenceDataModels, sequenceDataVisuals } from './sequence-data.js';
export const expansionDefinitions = {
  ...mathExpansionDefinitions,
  ...nextMathDefinitions,
  ...deepenMathDefinitions,
  ...sequenceMathDefinitions,
  ...csExpansionDefinitions,
  ...nextCsDefinitions,
  ...deepenCsDefinitions,
  ...sequenceCsDefinitions,
  ...physicsExpansionDefinitions,
  ...nextPhysicsDefinitions,
  ...deepenPhysicsDefinitions,
  ...sequencePhysicsDefinitions,
  ...dataExpansionDefinitions,
  ...nextDataDefinitions,
  ...deepenDataDefinitions,
  ...sequenceDataDefinitions,
  ...mathCsDefinitions,
  ...physicsDataDefinitions,
};

export const expansionModels = {
  ...mathExpansionModels,
  ...nextMathModels,
  ...deepenMathModels,
  ...sequenceMathModels,
  ...csExpansionModels,
  ...nextCsModels,
  ...deepenCsModels,
  ...sequenceCsModels,
  ...physicsExpansionModels,
  ...nextPhysicsModels,
  ...deepenPhysicsModels,
  ...sequencePhysicsModels,
  ...dataExpansionModels,
  ...nextDataModels,
  ...deepenDataModels,
  ...sequenceDataModels,
  ...mathCsModels,
  ...physicsDataModels,
};

export const expansionVisuals = {
  ...mathExpansionVisuals,
  ...nextMathVisuals,
  ...deepenMathVisuals,
  ...sequenceMathVisuals,
  ...csExpansionVisuals,
  ...nextCsVisuals,
  ...deepenCsVisuals,
  ...sequenceCsVisuals,
  ...physicsExpansionVisuals,
  ...nextPhysicsVisuals,
  ...deepenPhysicsVisuals,
  ...sequencePhysicsVisuals,
  ...dataExpansionVisuals,
  ...nextDataVisuals,
  ...deepenDataVisuals,
  ...sequenceDataVisuals,
  ...mathCsVisuals,
  ...physicsDataVisuals,
};
