import { triangleRaster } from '../labs/bench-triangle-raster.js';

export const rasterCoverageExerciseId = 'raster-coverage-audit';
const gridSize = 8;
const edgeRules = new Set(['top-left', 'inclusive', 'inside']);
const replayRoute = '#/experiments/triangleRaster/replay/';

const integerIn = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;

export function readRasterReplay(token) {
  const match = typeof token === 'string' && /^([2-6])\.(top-left|inclusive|inside)\.([0-7])\.([0-8])$/u.exec(token);
  if (!match || match[0] !== token) return null;
  const [, side, edgeRule, probeColumn, step] = match;
  return { parameters: { side: Number(side), edgeRule, probeColumn: Number(probeColumn) }, step: Number(step) };
}

export function rasterCodingHref(config, step) {
  const { side, edgeRule, probeColumn } = config ?? {};
  if (!integerIn(side, 2, 6) || !edgeRules.has(edgeRule)
      || !integerIn(probeColumn, 0, gridSize - 1) || !integerIn(step, 0, gridSize)) return null;
  const token = [side, edgeRule, probeColumn, step].join('.');
  return '#/code/' + rasterCoverageExerciseId + '/trace/' + token;
}

export function rasterCodingCase(token) {
  const replay = readRasterReplay(token);
  if (!replay) return null;
  const { parameters } = replay;
  const { side, edgeRule } = parameters;
  const reference = Array.from({ length: gridSize * gridSize }, (_, index) => {
    const x = index % gridSize;
    const y = Math.floor(index / gridSize);
    return Number(x >= 1 && x <= side && y >= 1 && y <= side);
  });
  const hits = Array(gridSize * gridSize).fill(0);
  for (const { x, y, owners } of triangleRaster(parameters, gridSize).cells) {
    hits[y * gridSize + x] = owners.length;
  }

  // The square has side² sample points, with one on the shared diagonal per interior row.
  const union = side * side;
  const missing = edgeRule === 'inside' ? side : 0;
  const repeated = edgeRule === 'inclusive' ? side : 0;
  return {
    label: '三角网格的完整覆盖记录',
    input: { reference, hits },
    expected: { shared: union - missing, missing, extra: 0, repeated, union },
    replay: { href: replayRoute + token, label: '回三角网格实验查看离开时的帧' },
    note: '代码题核对全部 8 行的覆盖结果。返回实验会恢复离开时的扫描行和探针列。',
  };
}
