import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  affineCodingCase, affineCodingHref, affineDefaultConfig, affineExerciseId, affineOrders,
  affineTrace, decodeAffineConfig, encodeAffineConfig, readAffineConfig,
} from '../src/tools/affine-transform.js';

const asymmetric = {
  point: [1, -2], direction: [3, 4], scale: [-2, 3], turn: 1,
  translation: [4, -5], order: affineOrders[0],
};

test('default trace separates the translated point from the direction', () => {
  assert.deepEqual(affineTrace(), [
    { operation: null, point: [1, 2], direction: [1, 2], matrix: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
    { operation: 'scale', point: [2, 4], direction: [2, 4], matrix: [[2, 0, 0], [0, 2, 0], [0, 0, 1]] },
    { operation: 'rotate', point: [-4, 2], direction: [-4, 2], matrix: [[0, -2, 0], [2, 0, 0], [0, 0, 1]] },
    { operation: 'translate', point: [-1, 3], direction: [-4, 2], matrix: [[0, -2, 3], [2, 0, 1], [0, 0, 1]] },
  ]);
});

function directSteps(start, order, isPoint) {
  let [x, y] = start;
  return [start, ...order.map(operation => {
    if (operation === 'scale') [x, y] = [-2 * x, 3 * y];
    if (operation === 'rotate') [x, y] = [-y, x];
    if (operation === 'translate' && isPoint) [x, y] = [x + 4, y - 5];
    return [x, y];
  })];
}

test('each of the six orders matches independent coordinate updates and matrix fixtures', () => {
  const matrices = {
    srt: [[0, -3, 4], [-2, 0, -5], [0, 0, 1]],
    str: [[0, -3, 5], [-2, 0, 4], [0, 0, 1]],
    rst: [[0, 2, 4], [3, 0, -5], [0, 0, 1]],
    rts: [[0, 2, -8], [3, 0, -15], [0, 0, 1]],
    tsr: [[0, -3, 15], [-2, 0, -8], [0, 0, 1]],
    trs: [[0, 2, -10], [3, 0, 12], [0, 0, 1]],
  };
  assert.equal(affineOrders.length, 6);
  assert.equal(new Set(affineOrders.map(order => order.join(','))).size, 6);
  for (const order of affineOrders) {
    const key = order.map(operation => operation[0]).join('');
    const frames = affineTrace({ ...asymmetric, order });
    assert.deepEqual(frames.map(frame => frame.operation), [null, ...order], key);
    assert.deepEqual(frames.map(frame => frame.point), directSteps(asymmetric.point, order, true), key);
    assert.deepEqual(frames.map(frame => frame.direction), directSteps(asymmetric.direction, order, false), key);
    assert.deepEqual(frames.at(-1).matrix, matrices[key], key);
  }
});

test('all quarter turns, degenerate scales and zero signs are exact', () => {
  for (const [turn, expected] of [[-1, [2, -1]], [0, [1, 2]], [1, [-2, 1]], [2, [-1, -2]]]) {
    const config = { ...affineDefaultConfig, turn, scale: [1, 1], translation: [0, 0] };
    assert.deepEqual(affineTrace(config).at(-1).point, expected);
    assert.deepEqual(affineTrace(config).at(-1).direction, expected);
  }
  const config = { ...affineDefaultConfig, point: [-0, 6], direction: [6, -0],
    scale: [-3, -0], turn: 2, translation: [-0, -6] };
  const frames = affineTrace(config);
  assert.deepEqual(frames[0].point, [0, 6]);
  assert.deepEqual(frames.at(-1), { operation: 'translate', point: [0, -6], direction: [18, 0],
    matrix: [[3, 0, 0], [0, 0, -6], [0, 0, 1]] });
  for (const { point, direction, matrix } of frames) {
    assert.ok([...point, ...direction, ...matrix.flat()].every(value => !Object.is(value, -0)));
  }
});

test('accepted fields are copied and invalid ranges or operation lists return null', () => {
  const copy = readAffineConfig(affineDefaultConfig);
  assert.deepEqual(copy, affineDefaultConfig);
  copy.point[0] = 4;
  copy.order.reverse();
  assert.deepEqual(affineDefaultConfig.point, [1, 2]);
  assert.deepEqual(affineDefaultConfig.order, ['scale', 'rotate', 'translate']);
  const invalid = [
    null, [], { ...copy, point: [1, 7] }, { ...copy, point: Array(2) },
    { ...copy, direction: [0.1, 0] }, { ...copy, direction: ['0', 1] },
    { ...copy, scale: [-4, 1] }, { ...copy, scale: [Infinity, 0] },
    { ...copy, turn: -2 }, { ...copy, turn: 3 }, { ...copy, translation: [1, -7] },
    { ...copy, order: ['scale', 'rotate', 'scale'] },
    { ...copy, order: ['scale', 'rotate', 'skew'] },
    { ...copy, order: ['scale', 'rotate'] },
  ];
  for (const config of invalid) {
    assert.equal(readAffineConfig(config), null);
    assert.equal(affineTrace(config), null);
    assert.equal(encodeAffineConfig(config), null);
  }
});

test('the URL codec round trips every order and rejects ambiguous routes', () => {
  const maxLength = { point: [-6, -6], direction: [-6, -6], scale: [-3, -3], turn: -1,
    translation: [-6, -6], order: affineOrders[0] };
  assert.equal(encodeAffineConfig(maxLength).length, 30);
  for (const order of affineOrders) {
    const config = { ...maxLength, order };
    assert.deepEqual(decodeAffineConfig(encodeAffineConfig(config)), config);
  }
  const token = encodeAffineConfig();
  assert.equal(token, '1.2.1.2.2.2.1.3.1.srt');
  for (const malformed of [null, '', '01' + token.slice(1), '+' + token, '7' + token.slice(1),
    '-0' + token.slice(1), token + '/0', token + '\n', token.replace('srt', 'SRT'),
    token.replace('srt', 'sst'), token.replace('srt', 'rt'), token.replace('.1.3.', '.3.3.')]) {
    assert.equal(decodeAffineConfig(malformed), null);
  }
});

test('coding deep links preserve the chosen step but grade the full trace', () => {
  const config = { ...asymmetric, order: affineOrders[4] };
  const configToken = encodeAffineConfig(config);
  const expected = {
    steps: [
      { point: [1, -2], direction: [3, 4] },
      { point: [5, -7], direction: [3, 4] },
      { point: [-10, -21], direction: [-6, 12] },
      { point: [21, -10], direction: [-12, -6] },
    ],
  };
  for (const step of [0, 1, 2, 3]) {
    const token = configToken + '~' + step;
    assert.equal(affineCodingHref(config, step), '#/code/' + affineExerciseId + '/trace/' + token);
    assert.deepEqual(affineCodingCase(token), {
      input: config, expected,
      replay: {
        href: '#/experiments/affine2D/replay/' + configToken + '/' + step,
        label: '回到同组二维仿射推演',
      },
    });
  }
  for (const step of [-1, 4, '1', 0.5, NaN]) assert.equal(affineCodingHref(config, step), null);
  for (const suffix of ['', '~', '~4', '~01', '~-0', '~+0', '~0~1', '~1\n', '~3/']) {
    assert.equal(affineCodingCase(configToken + suffix), null);
  }
  assert.equal(affineCodingHref(null, 0), null);
});
