import { mathExpansionDefinitions, mathExpansionModels, mathExpansionVisuals } from './expansion-math.js';
import { csExpansionDefinitions, csExpansionModels, csExpansionVisuals } from './expansion-cs.js';
import { physicsExpansionDefinitions, physicsExpansionModels, physicsExpansionVisuals } from './expansion-physics.js';
import { dataExpansionDefinitions, dataExpansionModels, dataExpansionVisuals } from './expansion-data.js';

export const expansionDefinitions = {
  ...mathExpansionDefinitions,
  ...csExpansionDefinitions,
  ...physicsExpansionDefinitions,
  ...dataExpansionDefinitions,
};

export const expansionModels = {
  ...mathExpansionModels,
  ...csExpansionModels,
  ...physicsExpansionModels,
  ...dataExpansionModels,
};

export const expansionVisuals = {
  ...mathExpansionVisuals,
  ...csExpansionVisuals,
  ...physicsExpansionVisuals,
  ...dataExpansionVisuals,
};
