import { addressWorkloads, cacheAddress, directCacheTrace } from '../labs/computer-observation-models.js';

export const cacheTraceExerciseId = 'direct-cache-trace';
const replayRoute = '#/experiments/cacheAddress/replay/';

export function readCacheReplay(token) {
  const match = typeof token === 'string' && /^([1-3])\.(sequential|reuse|stride)\.([0-8])$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, linePower, workload, step] = match;
  return { parameters: { linePower: Number(linePower), workload }, step: Number(step) };
}

export function cacheCodingHref(config, step) {
  const { linePower, workload } = config ?? {};
  if (!Number.isInteger(linePower) || linePower < 1 || linePower > 3
    || typeof workload !== 'string' || !Object.hasOwn(addressWorkloads, workload)
    || !Number.isInteger(step) || step < 0 || step > addressWorkloads[workload].length) return null;
  return '#/code/' + cacheTraceExerciseId + '/trace/' + [linePower, workload, step].join('.');
}

export function cacheCodingCase(token) {
  const replay = readCacheReplay(token);
  if (!replay) return null;
  const { addresses, lineBytes } = cacheAddress(replay.parameters, replay.step);
  const input = { lineBytes, addresses: [...addresses] };
  return {
    label: '这组缓存访问',
    input,
    expected: directCacheTrace(input),
    replay: { href: replayRoute + token, label: '回缓存实验查看离开时的步骤' },
    note: '练习核对这组地址的全部读取。返回实验时会恢复原来的访问顺序、缓存行大小和进度。',
  };
}
