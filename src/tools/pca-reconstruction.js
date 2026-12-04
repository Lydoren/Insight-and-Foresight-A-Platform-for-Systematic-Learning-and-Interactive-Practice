export const pcaExerciseId = 'sensor-pca-reconstruction';

const minimumSamples = 2;
const maximumSamples = 12;
const limit = 30;
const lastStep = 4;
const replayRoute = '#/experiments/pca/replay/';

function preset(points, probe) {
  return Object.freeze({
    points: Object.freeze(points.map(point => Object.freeze(point))),
    probe: Object.freeze(probe),
    components: 1,
    ddof: 0,
  });
}

export const pcaPresets = Object.freeze({
  calibration: preset([[5, 3], [1, 3], [3, 4], [3, 2]], [5, 5]),
  correlated: preset([[9, -5], [-3, 11], [7, 6], [-1, 0]], [9, 3]),
  isotropic: preset([[2, 0], [-2, 0], [0, 2], [0, -2]], [2, 2]),
});

const integerIn = (value, low, high) => Number.isInteger(value) && low <= value && value <= high;
const isPair = pair => Array.isArray(pair) && pair.length === 2
  && integerIn(pair[0], -limit, limit) && integerIn(pair[1], -limit, limit);
const copyPair = ([x, y]) => [x + 0, y + 0];

function readInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { points, probe, components, ddof } = input;
  if (!Array.isArray(points) || points.length < minimumSamples || points.length > maximumSamples
    || ![1, 2].includes(components) || ![0, 1].includes(ddof) || !isPair(probe)) return null;
  const training = Array.from(points);
  if (!training.every(isPair)) return null;
  return { points: training.map(copyPair), probe: copyPair(probe), components, ddof: ddof + 0 };
}

function fitAxes(points, ddof) {
  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumXY = 0;
  let sumYY = 0;
  for (const [x, y] of points) {
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumXY += x * y;
    sumYY += y * y;
  }
  const xx = n * sumXX - sumX * sumX;
  const xy = n * sumXY - sumX * sumY;
  const yy = n * sumYY - sumY * sumY;
  const denominator = n * (n - ddof);
  const gap = Math.hypot(xx - yy, 2 * xy);
  const major = (xx + yy + gap) / 2;
  // The integer determinant keeps the minor eigenvalue accurate for near-collinear data.
  const minor = major === 0 ? 0 : (xx * yy - xy * xy) / major;

  let axis;
  if (xy === 0) {
    axis = xx >= yy ? [1, 0] : [0, 1];
  } else {
    const extent = (gap + Math.abs(xx - yy)) / 2;
    const [x, y] = xx >= yy ? [extent, xy] : [Math.abs(xy), Math.sign(xy) * extent];
    const norm = Math.hypot(x, y);
    axis = [x / norm, y / norm];
  }
  return {
    mean: [sumX / n, sumY / n],
    covariance: [[xx / denominator, xy / denominator], [xy / denominator, yy / denominator]],
    axes: [axis, [-axis[1] + 0, axis[0]]],
    eigenvalues: [major / denominator, minor / denominator],
  };
}

export function pcaReconstruction(input) {
  const data = readInput(input);
  if (!data) return null;
  const { points, probe, components, ddof } = data;
  const { mean, covariance, axes, eigenvalues } = fitAxes(points, ddof);
  const totalVariance = eigenvalues[0] + eigenvalues[1];
  const varianceRatio = totalVariance === 0 ? null
    : components === 2 ? 1 : eigenvalues[0] / totalVariance;
  const usedAxes = axes.slice(0, components);

  function project(point) {
    const centered = [point[0] - mean[0], point[1] - mean[1]];
    const scores = usedAxes.map(([x, y]) => x * centered[0] + y * centered[1] + 0);
    const reconstructed = components === 2 ? [...point]
      : [mean[0] + scores[0] * axes[0][0], mean[1] + scores[0] * axes[0][1]];
    const squaredError = (point[0] - reconstructed[0]) ** 2 + (point[1] - reconstructed[1]) ** 2;
    return { point, centered, scores, reconstructed, squaredError };
  }

  const training = points.map(project);
  const trainMse = training.reduce((sum, row) => sum + row.squaredError, 0) / points.length;
  return { mean, covariance, axes, eigenvalues, varianceRatio, trainMse, training, probe: project(probe) };
}

const thousandths = value => Math.floor(value * 1000 + 0.5 + 1e-9);

export function pcaCodingExpected(input) {
  const output = pcaReconstruction(input);
  if (!output) return null;
  const { mean, covariance, axes, eigenvalues, varianceRatio, trainMse, probe } = output;
  return {
    mean1000: mean.map(thousandths),
    covariance1000: covariance.map(row => row.map(thousandths)),
    axis1000: axes[0].map(thousandths),
    eigenvalues1000: eigenvalues.map(thousandths),
    varianceRatio1000: varianceRatio === null ? null : thousandths(varianceRatio),
    trainMse1000: thousandths(trainMse),
    probe: {
      scores1000: probe.scores.map(thousandths),
      reconstructed1000: probe.reconstructed.map(thousandths),
      error1000: thousandths(probe.squaredError),
    },
  };
}

function replayToken(input, step) {
  const data = readInput(input);
  if (!data || !integerIn(step, 0, lastStep)) return null;
  const { components, ddof, probe, points } = data;
  const encodePair = pair => pair.join('_');
  return ['v1', components, ddof, step, encodePair(probe), points.map(encodePair).join('~')].join('.');
}

export function pcaReplayHref(input, step) {
  const token = replayToken(input, step);
  return token ? replayRoute + token : null;
}

export function pcaCodingHref(input, step) {
  const token = replayToken(input, step);
  return token ? '#/code/' + pcaExerciseId + '/trace/' + token : null;
}

function decodePair(encoded) {
  const parts = encoded.split('_');
  return parts.every(value => /^-?\d{1,2}$/u.test(value)) ? parts.map(Number) : null;
}

export function readPcaReplay(token) {
  if (typeof token !== 'string' || token.length > 112) return null;
  const parts = token.split('.');
  if (parts.length !== 6 || parts[0] !== 'v1') return null;
  const [, components, ddof, frame, probe, points] = parts;
  const step = Number(frame);
  const input = readInput({
    components: Number(components), ddof: Number(ddof),
    probe: decodePair(probe), points: points.split('~').map(decodePair),
  });
  return input && replayToken(input, step) === token ? { parameters: { input }, step } : null;
}

export function pcaCodingCase(token) {
  const replay = readPcaReplay(token);
  if (!replay) return null;
  const { input } = replay.parameters;
  return {
    label: '同组传感器样本',
    input,
    expected: pcaCodingExpected(input),
    replay: { href: replayRoute + token, label: '回主成分实验查看原步骤' },
    note: '代码题使用与实验相同的训练点、主成分数和分母。探针只参与投影与重建。',
  };
}
