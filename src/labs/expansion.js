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

export const expansionDefinitions = {
  ...mathExpansionDefinitions,
  ...nextMathDefinitions,
  ...deepenMathDefinitions,
  ...csExpansionDefinitions,
  ...nextCsDefinitions,
  ...deepenCsDefinitions,
  ...physicsExpansionDefinitions,
  ...nextPhysicsDefinitions,
  ...deepenPhysicsDefinitions,
  ...dataExpansionDefinitions,
  ...nextDataDefinitions,
  ...deepenDataDefinitions,
};

export const expansionModels = {
  ...mathExpansionModels,
  ...nextMathModels,
  ...deepenMathModels,
  ...csExpansionModels,
  ...nextCsModels,
  ...deepenCsModels,
  ...physicsExpansionModels,
  ...nextPhysicsModels,
  ...deepenPhysicsModels,
  ...dataExpansionModels,
  ...nextDataModels,
  ...deepenDataModels,
};

export const expansionVisuals = {
  ...mathExpansionVisuals,
  ...nextMathVisuals,
  ...deepenMathVisuals,
  ...csExpansionVisuals,
  ...nextCsVisuals,
  ...deepenCsVisuals,
  ...physicsExpansionVisuals,
  ...nextPhysicsVisuals,
  ...deepenPhysicsVisuals,
  ...dataExpansionVisuals,
  ...nextDataVisuals,
  ...deepenDataVisuals,
};
