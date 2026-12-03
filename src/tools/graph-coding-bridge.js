import { traversalScenarios } from '../labs/traversal-comparison.js';

export const graphBfsExerciseId = 'graph-route-bfs';
export const graphTraversalExerciseId = 'graph-route-traversal';

const scenarios = new Map(traversalScenarios.map(scenario => [scenario.id, scenario]));
const isGraphExercise = id => id === graphBfsExerciseId || id === graphTraversalExerciseId;

export function readGraphTraversalReplay(scenarioId, frameText) {
  const scenario = scenarios.get(scenarioId);
  if (!scenario || typeof frameText !== 'string') return null;
  const step = Number(frameText);
  return Number.isSafeInteger(step) && step >= 0 && step <= scenario.last && String(step) === frameText
    ? { scenarioId, step } : null;
}

export function graphCodingHref(exerciseId, scenarioId, step) {
  if (!isGraphExercise(exerciseId) || !Number.isSafeInteger(step)
    || !readGraphTraversalReplay(scenarioId, String(step))) return null;
  return '#/code/' + exerciseId + '/trace/' + scenarioId + '-' + step;
}

function terminalResult(frames) {
  const final = frames.at(-1);
  return { visited: [...final.visited], path: [...final.path] };
}

export function graphCodingCase(exerciseId, token) {
  if (!isGraphExercise(exerciseId) || typeof token !== 'string') return null;
  const split = token.lastIndexOf('-');
  if (split <= 0) return null;
  const replay = readGraphTraversalReplay(token.slice(0, split), token.slice(split + 1));
  if (!replay) return null;
  const { scenarioId, step } = replay;
  const { edges, start, target, breadth, depth } = scenarios.get(scenarioId);
  const bfs = terminalResult(breadth);
  return {
    input: { edges: edges.map(edge => [...edge]), start, target },
    expected: exerciseId === graphBfsExerciseId ? bfs : { bfs, dfs: terminalResult(depth) },
    replay: { href: '#/computer-visual/traversal/' + scenarioId + '/' + step, label: '回到同组图搜索推演' },
  };
}
