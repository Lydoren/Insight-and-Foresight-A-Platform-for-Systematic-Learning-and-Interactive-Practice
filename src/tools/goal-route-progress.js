import { computerLearningPaths } from '../content/computer-learning-paths.js';

const pathsById = new Map(computerLearningPaths.map(path => [path.id, path]));

export function normalizeGoalPath(value) {
  return pathsById.has(value) ? value : null;
}

function checkedSteps(path, progress) {
  if (progress === null || typeof progress !== 'object') return [];
  const prototype = Object.getPrototypeOf(progress);
  if ((prototype !== Object.prototype && prototype !== null) || !Object.hasOwn(progress, path.id)) return [];
  const stored = progress[path.id];
  if (!Array.isArray(stored)) return [];
  const checked = new Set(stored);
  return path.steps.map(step => step.id).filter(id => checked.has(id));
}

export function normalizeGoalRouteProgress(value) {
  const progress = {};
  for (const path of computerLearningPaths) {
    const steps = checkedSteps(path, value);
    if (steps.length) progress[path.id] = steps;
  }
  return progress;
}

export function goalRouteProgress(path, state) {
  const knownPath = pathsById.get(path?.id);
  if (!knownPath) return { completed: 0, total: 0, nextStepId: null };
  const checked = checkedSteps(knownPath, state?.goalRouteProgress);
  const next = knownPath.steps.find(step => !checked.includes(step.id));
  return { completed: checked.length, total: knownPath.steps.length, nextStepId: next?.id ?? null };
}

// Return the updated progress map for the caller to assign and save.
export function setGoalStep(state, pathId, stepId, checked) {
  const progress = normalizeGoalRouteProgress(state?.goalRouteProgress);
  const path = pathsById.get(pathId);
  if (typeof checked !== 'boolean' || !path?.steps.some(step => step.id === stepId)) return progress;

  const selected = new Set(progress[pathId]);
  if (checked) selected.add(stepId);
  else selected.delete(stepId);
  if (selected.size) progress[pathId] = path.steps.map(step => step.id).filter(id => selected.has(id));
  else delete progress[pathId];
  return progress;
}
