import { mathExpansionDefinitions, mathExpansionModels, mathExpansionVisuals } from './expansion-math.js';
import { csExpansionDefinitions, csExpansionModels, csExpansionVisuals } from './expansion-cs.js';
import { physicsExpansionDefinitions, physicsExpansionModels, physicsExpansionVisuals } from './expansion-physics.js';
import { dataExpansionDefinitions, dataExpansionModels, dataExpansionVisuals } from './expansion-data.js';

import { nextMathDefinitions, nextMathModels, nextMathVisuals } from './next-math.js';
import { nextCsDefinitions, nextCsModels, nextCsVisuals } from './next-cs.js';
import { nextPhysicsDefinitions, nextPhysicsModels, nextPhysicsVisuals } from './next-physics.js';
import { nextDataDefinitions, nextDataModels, nextDataVisuals } from './next-data.js';

export const expansionDefinitions = {
  ...mathExpansionDefinitions,
  ...nextMathDefinitions,
  ...csExpansionDefinitions,
  ...nextCsDefinitions,
  ...physicsExpansionDefinitions,
  ...nextPhysicsDefinitions,
  ...dataExpansionDefinitions,
  ...nextDataDefinitions,
};

export const expansionModels = {
  ...mathExpansionModels,
  ...nextMathModels,
  ...csExpansionModels,
  ...nextCsModels,
  ...physicsExpansionModels,
  ...nextPhysicsModels,
  ...dataExpansionModels,
  ...nextDataModels,
};

export const expansionVisuals = {
  ...mathExpansionVisuals,
  ...nextMathVisuals,
  ...csExpansionVisuals,
  ...nextCsVisuals,
  ...physicsExpansionVisuals,
  ...nextPhysicsVisuals,
  ...dataExpansionVisuals,
  ...nextDataVisuals,
};
