import { astarTrace, readAstarInput } from '../labs/astar-reopening.js';
import { traceLink } from './algorithm-workbench.js';

export const astarExerciseId = 'astar-reopen';

// The paired experiment advances both traces with one slider. An earlier
// stopping strategy remains at its last frame while the other one finishes.
function experiment(input, step) {
  if (!Number.isInteger(input?.estimate) || !Number.isInteger(step) || step < 0) return null;
  let config;
  try {
    config = readAstarInput(input.network, String(input.estimate));
  } catch {
    return null;
  }
  const locked = astarTrace(config, false);
  const reopened = astarTrace(config, true);
  if (step >= Math.max(locked.length, reopened.length)) return null;
  return { config, locked: locked.at(-1), reopened: reopened.at(-1) };
}

export function astarCodingHref(input, step = 0) {
  const run = experiment(input, step);
  if (!run) return null;
  const { network, estimate } = run.config;
  return '#/code/' + astarExerciseId + '/trace/v1.' + network + '.' + estimate + '.' + step;
}

export function astarReplayHref(input, step = 0) {
  const run = experiment(input, step);
  return run ? traceLink('astar', run.config, step) : null;
}

export function astarCodingCase(token) {
  if (typeof token !== 'string' || token.length > 24) return null;
  const fields = /^v1\.(campus|blocked)\.([0-6])\.(0|[1-9]\d?)$/u.exec(token);
  if (!fields) return null;
  const input = { network: fields[1], estimate: Number(fields[2]) };
  const step = Number(fields[3]);
  const run = experiment(input, step);
  if (!run) return null;
  return {
    input,
    expected: {
      lockedCost: run.locked.result.cost,
      reopenCost: run.reopened.result.cost,
      reopens: run.reopened.reopens,
    },
    replay: { href: traceLink('astar', run.config, step), label: '回到 A* 的原推演步骤' },
    note: '两种策略都要运行到终点出队或队列清空。回放会保留你刚才观察的那一步。',
  };
}
