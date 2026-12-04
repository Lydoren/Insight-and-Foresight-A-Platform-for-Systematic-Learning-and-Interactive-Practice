import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  pcaCodingCase, pcaCodingExpected, pcaCodingHref, pcaExerciseId,
  pcaPresets, pcaReconstruction, pcaReplayHref, readPcaReplay,
} from '../src/tools/pca-reconstruction.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual + ' ≠ ' + expected);

test('horizontal calibration separates fitted training error from the held-out probe', () => {
  const input = pcaPresets.calibration;
  const result = pcaReconstruction(input);
  assert.deepEqual(result.mean, [3, 3]);
  assert.deepEqual(result.covariance, [[2, 0], [0, 0.5]]);
  assert.deepEqual(result.axes, [[1, 0], [0, 1]]);
  assert.deepEqual(result.eigenvalues, [2, 0.5]);
  assert.equal(result.varianceRatio, 0.8);
  assert.equal(result.trainMse, 0.5);
  assert.deepEqual(result.training.map(row => row.scores), [[2], [-2], [0], [0]]);
  assert.deepEqual(result.training.map(row => row.squaredError), [0, 0, 1, 1]);
  assert.deepEqual(result.probe, {
    point: [5, 5], centered: [2, 2], scores: [2], reconstructed: [5, 3], squaredError: 4,
  });
  const changedProbe = pcaReconstruction({ ...input, probe: [-30, 30] });
  assert.deepEqual(changedProbe.training, result.training);
  assert.deepEqual(changedProbe.mean, result.mean);
  assert.deepEqual(changedProbe.covariance, result.covariance);
  assert.deepEqual(changedProbe.axes, result.axes);
  assert.deepEqual(changedProbe.eigenvalues, result.eigenvalues);
  assert.equal(changedProbe.trainMse, result.trainMse);
  assert.notEqual(changedProbe.probe.squaredError, result.probe.squaredError);
});

test('negative cross-covariance draws the principal axis downwards with positive x', () => {
  const input = pcaPresets.correlated;
  const result = pcaReconstruction(input);
  assert.deepEqual(result.mean, [3, 3]);
  assert.deepEqual(result.covariance, [[26, -18], [-18, 36.5]]);
  result.axes[0].forEach((value, index) => near(value, [0.6, -0.8][index]));
  result.axes[1].forEach((value, index) => near(value, [0.8, 0.6][index]));
  result.eigenvalues.forEach((value, index) => near(value, [50, 12.5][index]));
  near(result.varianceRatio, 0.8);
  near(result.trainMse, 12.5);
  near(result.probe.reconstructed[0], 5.16);
  near(result.probe.reconstructed[1], 0.12);
  near(result.probe.squaredError, 23.04);
  assert.deepEqual(pcaCodingExpected(input), {
    mean1000: [3000, 3000], covariance1000: [[26000, -18000], [-18000, 36500]],
    axis1000: [600, -800], eigenvalues1000: [50000, 12500], varianceRatio1000: 800,
    trainMse1000: 12500, probe: { scores1000: [3600], reconstructed1000: [5160, 120], error1000: 23040 },
  });
});

test('sample covariance changes variance scaling without changing reconstruction', () => {
  const input = pcaPresets.calibration;
  const population = pcaReconstruction(input);
  const sample = pcaReconstruction({ ...input, ddof: 1 });
  assert.deepEqual(sample.covariance, [[8 / 3, 0], [0, 2 / 3]]);
  assert.deepEqual(sample.eigenvalues, [8 / 3, 2 / 3]);
  assert.deepEqual(sample.axes, population.axes);
  assert.deepEqual(sample.training, population.training);
  assert.deepEqual(sample.probe, population.probe);
  near(sample.varianceRatio, population.varianceRatio);
});

test('vertical, isotropic, rank-one and zero-variance fits use stable orientations', () => {
  const vertical = pcaReconstruction({ points: [[1, 0], [1, 2], [1, 4]], probe: [5, 6], components: 2, ddof: 1 });
  assert.deepEqual(vertical.axes, [[0, 1], [-1, 0]]);
  assert.deepEqual(vertical.eigenvalues, [4, 0]);
  assert.deepEqual(vertical.probe.scores, [4, -4]);
  assert.deepEqual(vertical.probe.reconstructed, [5, 6]);
  assert.equal(vertical.probe.squaredError, 0);
  assert.equal(vertical.trainMse, 0);
  assert.equal(vertical.varianceRatio, 1);

  const isotropic = pcaReconstruction(pcaPresets.isotropic);
  assert.deepEqual(isotropic.axes, [[1, 0], [0, 1]]);
  assert.deepEqual(isotropic.eigenvalues, [2, 2]);
  assert.equal(isotropic.varianceRatio, 0.5);

  const rankOne = pcaReconstruction({ points: [[-2, -2], [0, 0], [2, 2]], probe: [1, 0], components: 1, ddof: 0 });
  near(rankOne.axes[0][0], Math.SQRT1_2);
  near(rankOne.axes[0][1], Math.SQRT1_2);
  assert.equal(rankOne.eigenvalues[1], 0);
  assert.equal(rankOne.varianceRatio, 1);
  near(rankOne.probe.squaredError, 0.5);

  const zeroInput = { points: [[-2, 7], [-2, 7]], probe: [3, 12], components: 1, ddof: 0 };
  const zero = pcaReconstruction(zeroInput);
  assert.deepEqual(zero.axes, [[1, 0], [0, 1]]);
  assert.equal(zero.trainMse, 0);
  assert.deepEqual(zero.eigenvalues, [0, 0]);
  assert.equal(zero.varianceRatio, null);
  assert.deepEqual(zero.probe.reconstructed, [3, 7]);
  assert.equal(zero.probe.squaredError, 25);
  assert.equal(pcaCodingExpected(zeroInput).varianceRatio1000, null);
  assert.equal(pcaReconstruction({ ...zeroInput, components: 2 }).varianceRatio, null);
});

test('answer rounding applies to a negative half thousandth without converting the model early', () => {
  const input = { points: [[-2, 2], [0, 0], [2, -2], [1, 1]], probe: [-1, 3], components: 1, ddof: 0 };
  assert.deepEqual(pcaCodingExpected(input), {
    mean1000: [250, 250], covariance1000: [[2188, -1812], [-1812, 2188]], axis1000: [707, -707],
    eigenvalues1000: [4000, 375], varianceRatio1000: 914, trainMse1000: 375,
    probe: { scores1000: [-2828], reconstructed1000: [-1750, 2250], error1000: 1125 },
  });
});

test('untrusted data must provide bounded pairs, enough samples and explicit exercise options', () => {
  const valid = pcaPresets.calibration;
  for (const input of [null, {}, { ...valid, points: [] }, { ...valid, points: Array(2) },
    { ...valid, points: [[0, 0], Array(2)] }, { ...valid, points: Array(13).fill([0, 0]) },
    { ...valid, probe: [31, 0] }, { ...valid, probe: [0, 0.5] }, { ...valid, probe: ['0', 0] },
    { ...valid, probe: [0, 0, 0] }, { ...valid, components: 3 }, { ...valid, ddof: 2 }]) {
    assert.equal(pcaReconstruction(input), null);
    assert.equal(pcaCodingExpected(input), null);
    assert.equal(pcaReplayHref(input, 0), null);
  }
});

test('same-data links preserve exact small inputs, ordering and every step', () => {
  const longest = { points: Array(12).fill([-30, -30]), probe: [-30, -30], components: 2, ddof: 1 };
  for (const input of [...Object.values(pcaPresets), longest]) {
    for (let step = 0; step <= 4; step++) {
      const link = pcaReplayHref(input, step);
      const token = link.split('/').at(-1);
      assert.equal(pcaCodingHref(input, step), '#/code/' + pcaExerciseId + '/trace/' + token);
      assert.deepEqual(readPcaReplay(token), { parameters: { input }, step });
      const linked = pcaCodingCase(token);
      assert.deepEqual(linked.input, input);
      assert.deepEqual(linked.expected, pcaCodingExpected(input));
      assert.equal(linked.replay.href, link);
    }
  }
  assert.equal(pcaReplayHref(longest, 4).split('/').at(-1).length, 112);
  assert.equal(pcaReplayHref(pcaPresets.calibration, 4), '#/experiments/pca/replay/v1.1.0.4.5_5.5_3~1_3~3_4~3_2');
});

test('replay rejects noncanonical numeric spellings, unsupported versions and URLs', () => {
  for (const step of [-1, 5, 0.5, '4', NaN]) assert.equal(pcaCodingHref(pcaPresets.calibration, step), null);
  const token = 'v1.1.0.4.5_5.5_3~1_3~3_4~3_2';
  for (const invalid of [null, '', token + '\n', token + '/0', token + '~', token.replace('v1', 'v3'),
    token.replace('.5_5.', '.05_5.'), token.replace('.5_5.', '.-0_5.'), token.replace('.5_5.', '.+5_5.'),
    token.replace('.0.4.', '.0.04.'), token.replace('.0.4.', '.0.5.'), token.replace('.5_5.', '.31_5.'),
    token.replace('.5_5.', '.5_.'), token.replace('5_3~1_3~3_4~3_2', '5_3')]) {
    assert.equal(readPcaReplay(invalid), null);
    assert.equal(pcaCodingCase(invalid), null);
  }
});
