import test from 'node:test';
import assert from 'node:assert/strict';
import { motion, pendulum, circuit, regression, sampling } from '../src/labs/science-models.js';

const near = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} != ${expected}`);

test('motion: constant acceleration computes signed displacement, position and velocity', () => {
  const result = motion({ initialPosition: 10, initialVelocity: 3, acceleration: 2, time: 4 });
  assert.equal(result.displacement, 28); assert.equal(result.position, 38); assert.equal(result.velocity, 11);
  const reverse = motion({ initialPosition: 2, initialVelocity: 4, acceleration: -2, time: 5 });
  assert.equal(reverse.displacement, -5); assert.equal(reverse.position, -3); assert.equal(reverse.velocity, -6);
  assert.equal(motion({ time: 0 }).position, 0);
});
test('motion: input errors and overflow do not become plausible output', () => {
  assert.throws(() => motion({ time: -1 }), RangeError);
  assert.throws(() => motion({ time: NaN }), TypeError);
  assert.throws(() => motion({ time: 1, acceleration: '9.8' }), TypeError);
  assert.throws(() => motion({ time: 1e200, acceleration: 1 }), RangeError);
});
test('pendulum: length scales period by square root and amplitude assumptions are explicit', () => {
  const base = pendulum({ length: 1, gravity: Math.PI ** 2 });
  near(base.period, 2); near(base.frequency, 0.5);
  near(pendulum({ length: 4, gravity: Math.PI ** 2 }).period, 4);
  assert.equal(base.isApproximation, true); assert.equal(base.withinRecommendedRange, true);
  const large = pendulum({ length: 1, gravity: Math.PI ** 2, amplitudeDegrees: 60 });
  assert.equal(large.withinRecommendedRange, false); assert.match(large.note, /未修正/);
  near(large.period, base.period); // This approximate model intentionally does not pretend to correct amplitude.
  assert.match(pendulum({ length: 1, amplitudeDegrees: 0 }).note, /静止/);
  assert.throws(() => pendulum({ length: 0 }), RangeError);
  assert.throws(() => pendulum({ length: 1, gravity: -1 }), RangeError);
  assert.throws(() => pendulum({ length: 1, amplitudeDegrees: 180 }), RangeError);
});
test('circuit: series voltage drops add up and every resistor shares current', () => {
  const input = Object.freeze([10, 20]); const result = circuit({ resistances: input, voltage: 12, connection: 'series' });
  near(result.equivalentResistance, 30); near(result.totalCurrent, 0.4);
  result.branchCurrents.forEach((current) => near(current, 0.4));
  near(result.voltageDrops[0], 4); near(result.voltageDrops[1], 8);
  near(result.resistorPowers.reduce((a, b) => a + b, 0), result.totalPower);
  result.resistances[0] = 99; assert.equal(input[0], 10);
});
test('circuit: parallel branch currents add up and reversed polarity keeps positive dissipation', () => {
  const result = circuit({ resistances: [6, 3], voltage: -12, connection: 'parallel' });
  near(result.equivalentResistance, 2); near(result.totalCurrent, -6);
  assert.deepEqual(result.branchCurrents, [-2, -4]); assert.deepEqual(result.voltageDrops, [-12, -12]);
  near(result.totalPower, 72); result.resistorPowers.forEach((power) => assert.ok(power >= 0));
  near(circuit({ resistances: [7], voltage: 0, connection: 'parallel' }).totalCurrent, 0);
  for (const resistances of [[], [0], [-1]]) assert.throws(() => circuit({ resistances, voltage: 1 }), RangeError);
  assert.throws(() => circuit({ resistances: [1], voltage: 1, connection: 'mixed' }), RangeError);
});
test('regression: exact and noisy data have independently verifiable fits', () => {
  const exact = regression([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }]);
  near(exact.slope, 2); near(exact.intercept, 1); near(exact.rSquared, 1);
  assert.deepEqual(exact.fittedValues, [1, 3, 5]); assert.deepEqual(exact.residuals, [0, 0, 0]);
  const noisy = regression([{ x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 2 }]);
  near(noisy.slope, 0.5); near(noisy.intercept, 2 / 3); near(noisy.rSquared, 0.75); near(noisy.sumSquaredError, 1 / 6);
  near(noisy.residuals.reduce((a, b) => a + b, 0), 0);
});
test('regression: empty/constant-x data fail, constant-y R² is undefined', () => {
  assert.throws(() => regression([]), RangeError);
  assert.throws(() => regression([{ x: 1, y: 2 }]), RangeError);
  assert.throws(() => regression([{ x: 1, y: 2 }, { x: 1, y: 3 }]), RangeError);
  assert.throws(() => regression([{ x: 1, y: NaN }, { x: 2, y: 3 }]), TypeError);
  const constant = regression([{ x: 1, y: 0.1 }, { x: 2, y: 0.1 }, { x: 3, y: 0.1 }]);
  near(constant.slope, 0); assert.equal(constant.rSquared, null); near(constant.sumSquaredError, 0);
});
test('regression: centering handles a large x offset without changing the slope', () => {
  const result = regression([{ x: 1e9, y: 1 }, { x: 1e9 + 1, y: 3 }, { x: 1e9 + 2, y: 5 }]);
  near(result.slope, 2); near(result.intercept, 1 - 2e9); assert.deepEqual(result.fittedValues, [1, 3, 5]);
});
test('sampling: sample uses n-1, population uses n', () => {
  const result = sampling([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(result.count, 8); near(result.mean, 5); near(result.populationVariance, 4); near(result.populationStdDev, 2);
  near(result.sampleVariance, 32 / 7); near(result.sampleStdDev, Math.sqrt(32 / 7));
  assert.equal(result.sampleDenominator, 7); assert.equal(result.populationDenominator, 8);
});
test('sampling: empty and singleton data explicitly preserve undefined statistics', () => {
  const empty = sampling([]); assert.equal(empty.count, 0); assert.equal(empty.mean, null); assert.equal(empty.sampleStdDev, null);
  const single = sampling([-3]); assert.equal(single.mean, -3); assert.equal(single.sampleStdDev, null); assert.equal(single.populationStdDev, 0);
  assert.equal(sampling([0.1, 0.1, 0.1]).sampleStdDev, 0);
  assert.throws(() => sampling([1, '2']), TypeError);
  assert.throws(() => sampling([1, undefined]), TypeError);
  assert.throws(() => sampling(Array(2)), TypeError);
});
