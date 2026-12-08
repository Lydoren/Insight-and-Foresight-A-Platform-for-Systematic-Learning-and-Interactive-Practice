import { labDefinitions } from '../labs/index.js';
import { availableComputerExperiments } from './computer-visual-data.js';

export const computerVisualEntries = availableComputerExperiments;
export const computerVisualLabLabels = Object.fromEntries(Object.entries(labDefinitions)
  .map(([id, { label }]) => [id, label]));
