export const affineExerciseId = 'affine-transform-replay';

export const affineOrders = Object.freeze([
  ['scale', 'rotate', 'translate'],
  ['scale', 'translate', 'rotate'],
  ['rotate', 'scale', 'translate'],
  ['rotate', 'translate', 'scale'],
  ['translate', 'scale', 'rotate'],
  ['translate', 'rotate', 'scale'],
].map(order => Object.freeze(order)));

export const affineDefaultConfig = Object.freeze({
  point: Object.freeze([1, 2]),
  direction: Object.freeze([1, 2]),
  scale: Object.freeze([2, 2]),
  turn: 1,
  translation: Object.freeze([3, 1]),
  order: affineOrders[0],
});

const identity = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const orderToken = order => order.map(operation => operation[0]).join('');
const orderByToken = new Map(affineOrders.map(order => [orderToken(order), order]));
const inRange = (value, min, max) => Number.isInteger(value) && min <= value && value <= max;
const isPair = (pair, min, max) => Array.isArray(pair) && pair.length === 2
  && inRange(pair[0], min, max) && inRange(pair[1], min, max);
const copyPair = ([x, y]) => [x + 0, y + 0];
const validStep = step => inRange(step, 0, affineDefaultConfig.order.length);

export function readAffineConfig(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const { point, direction, scale, turn, translation, order } = input;
  const knownOrder = Array.isArray(order) && order.length === affineDefaultConfig.order.length
    && affineOrders.find(candidate => candidate.every((operation, index) => operation === order[index]));
  if (!isPair(point, -6, 6) || !isPair(direction, -6, 6) || !isPair(scale, -3, 3)
    || !inRange(turn, -1, 2) || !isPair(translation, -6, 6) || !knownOrder) return null;
  return {
    point: copyPair(point),
    direction: copyPair(direction),
    scale: copyPair(scale),
    turn: turn + 0,
    translation: copyPair(translation),
    order: [...knownOrder],
  };
}

function multiply(left, right) {
  return left.map(row => right[0].map((_, column) =>
    row.reduce((sum, value, index) => sum + value * right[index][column], 0)));
}

function transform(matrix, [x, y], weight) {
  return matrix.slice(0, 2).map(([a, b, c]) => a * x + b * y + c * weight + 0);
}

export function affineTrace(input = affineDefaultConfig) {
  const config = readAffineConfig(input);
  if (!config) return null;
  const { point, direction, scale: [sx, sy], turn, translation: [tx, ty], order } = config;
  const rotation = [
    [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
    identity(),
    [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[-1, 0, 0], [0, -1, 0], [0, 0, 1]],
  ];
  const matrices = {
    scale: [[sx, 0, 0], [0, sy, 0], [0, 0, 1]],
    rotate: rotation[turn + 1],
    translate: [[1, 0, tx], [0, 1, ty], [0, 0, 1]],
  };
  let matrix = identity();
  const frames = [{ operation: null, point, direction, matrix }];
  for (const operation of order) {
    // The new operation acts on the column-vector result of the previous steps.
    matrix = multiply(matrices[operation], matrix);
    frames.push({
      operation,
      point: transform(matrix, point, 1),
      direction: transform(matrix, direction, 0),
      matrix,
    });
  }
  return frames;
}

export function encodeAffineConfig(input = affineDefaultConfig) {
  const config = readAffineConfig(input);
  if (!config) return null;
  return [...config.point, ...config.direction, ...config.scale, config.turn,
    ...config.translation, orderToken(config.order)].join('.');
}

export function decodeAffineConfig(token) {
  // Nine signed single-digit integers and an operation order.
  if (typeof token !== 'string' || token.length > 30) return null;
  const parts = token.split('.');
  if (parts.length !== 10) return null;
  const values = parts.slice(0, 9);
  if (!values.every(value => /^-?[0-6]$/u.test(value))) return null;
  const [x, y, dx, dy, sx, sy, turn, tx, ty] = values.map(Number);
  const config = readAffineConfig({
    point: [x, y], direction: [dx, dy], scale: [sx, sy], turn,
    translation: [tx, ty], order: orderByToken.get(parts[9]),
  });
  return config && encodeAffineConfig(config) === token ? config : null;
}

export function affineCodingHref(config, step) {
  const token = encodeAffineConfig(config);
  return token && validStep(step) ? '#/code/' + affineExerciseId + '/trace/' + token + '~' + step : null;
}

export function affineCodingCase(token) {
  if (typeof token !== 'string' || token.length > 32) return null;
  const parts = token.split('~');
  if (parts.length !== 2) return null;
  const [configToken, frame] = parts;
  const step = Number(frame);
  const input = decodeAffineConfig(configToken);
  if (!input || !validStep(step) || String(step) !== frame) return null;
  return {
    input,
    expected: { steps: affineTrace(input).map(({ point, direction }) => ({ point, direction })) },
    replay: {
      href: '#/experiments/affine2D/replay/' + configToken + '/' + step,
      label: '回到同组二维仿射推演',
    },
  };
}
