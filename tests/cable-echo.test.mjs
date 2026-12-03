import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cableEchoBounds, cableEchoConstants, cableEchoDefaultConfig, cableEchoFrame,
  cableEchoObservation, cableEchoPlan, cableEchoPresets, cableEchoResult,
  decodeCableEchoConfig, encodeCableEchoConfig,
} from '../src/tools/cable-echo.js';

const preset = id => cableEchoPresets.find(item => item.id === id).config;

test('15 m at 0.20 m/ns gives the positive 75 Ω return and two independent decisions', () => {
  const plan = cableEchoPlan();
  assert.deepEqual(plan.config, cableEchoDefaultConfig);
  assert.equal(plan.coefficient, 1 / 5);
  assert.deepEqual(plan.timing, {
    oneWayNs: 75, roundTripNs: 150, sampleIntervalNs: 2, pulseWidthNs: 12, endNs: 166,
  });
  assert.deepEqual(plan.voltages, { incidentMv: 1000, echoMv: 200, farMv: 1200 });
  assert.deepEqual(plan.waveform, {
    source: [{ atNs: 0, endNs: 12, mv: 1000 }, { atNs: 150, endNs: 162, mv: 200 }],
    load: [{ atNs: 75, endNs: 87, mv: 1200 }],
  });
  assert.deepEqual(plan.observed, {
    echo: { atNs: 150, idealAtNs: 150, mv: 200 },
    far: { atNs: 76, idealAtNs: 75, mv: 1200 },
  });
  assert.deepEqual(plan.distance, { idealMm: 15000, estimateMm: 15000, lowerMm: 14250, upperMm: 15750 });
  assert.deepEqual(plan.acceptance, { echo: false, far: true, passed: false });
});

test('matched and weak matched loads have travel time and no source echo or inferred distance', () => {
  for (const [id, expectedPeak, passed] of [['matched', 1000, true], ['weak', 600, false]]) {
    const plan = cableEchoPlan(preset(id));
    assert.equal(plan.timing.roundTripNs, 150);
    assert.equal(plan.voltages.farMv, expectedPeak);
    assert.equal(plan.coefficient, 0);
    assert.equal(plan.observed.echo, null);
    assert.equal(plan.distance, null);
    assert.equal(plan.waveform.source.length, 1);
    assert.equal(plan.samples.source.find(sample => sample.atNs === 150).mv, 0);
    assert.deepEqual(cableEchoFrame(plan, 150).waves, []);
    assert.deepEqual(plan.acceptance, { echo: true, far: passed, passed });
    assert.deepEqual(cableEchoResult(cableEchoObservation(preset(id))), {
      distanceMm: null, distanceRangeMm: null, reflectionPermille: null, echoPass: true, farPass: passed,
    });
  }
});

test('open and short return the indicated signs, while short has no load pulse', () => {
  const open = cableEchoPlan(preset('open'));
  assert.equal(open.coefficient, 1);
  assert.deepEqual(open.voltages, { incidentMv: 1000, echoMv: 1000, farMv: 2000 });
  assert.deepEqual(open.acceptance, { echo: false, far: true, passed: false });
  const short = cableEchoPlan(preset('short'));
  assert.equal(short.coefficient, -1);
  assert.deepEqual(short.voltages, { incidentMv: 1000, echoMv: -1000, farMv: 0 });
  assert.equal(short.observed.echo.mv, -1000);
  assert.equal(short.observed.far, null);
  assert.deepEqual(short.waveform.load, []);
  assert.ok(short.samples.load.every(sample => sample.mv === 0));
  assert.deepEqual(short.acceptance, { echo: false, far: false, passed: false });
});

test('pulse front and tail travel in opposite directions and boundary reads are half open', () => {
  const plan = cableEchoPlan();
  assert.deepEqual(cableEchoFrame(plan, 0), {
    atNs: 0, sourceMv: 1000, loadMv: 0,
    waves: [{ kind: 'incident', direction: 'outbound', headMm: 0, tailMm: 0 }],
  });
  assert.equal(cableEchoFrame(plan, 11.999).sourceMv, 1000);
  assert.equal(cableEchoFrame(plan, 12).sourceMv, 0);
  assert.equal(cableEchoFrame(plan, 74.999).loadMv, 0);
  assert.deepEqual(cableEchoFrame(plan, 75), {
    atNs: 75, sourceMv: 0, loadMv: 1200,
    waves: [
      { kind: 'incident', direction: 'outbound', headMm: 15000, tailMm: 12600 },
      { kind: 'echo', direction: 'returning', headMm: 15000, tailMm: 15000 },
    ],
  });
  assert.equal(cableEchoFrame(plan, 87).loadMv, 0);
  assert.deepEqual(cableEchoFrame(plan, 150), {
    atNs: 150, sourceMv: 200, loadMv: 0,
    waves: [{ kind: 'echo', direction: 'returning', headMm: 0, tailMm: 2400 }],
  });
  assert.deepEqual(cableEchoFrame(plan, 162), { atNs: 162, sourceMv: 0, loadMv: 0, waves: [] });
  assert.equal(cableEchoFrame(plan, -1), null);
  assert.equal(cableEchoFrame(plan, Infinity), null);
  assert.equal(cableEchoFrame(plan, 167), null);
});

test('off-grid fronts separate ideal and sampled times, distances and waveform values', () => {
  const config = { ...cableEchoDefaultConfig, lengthMm: 15001 };
  const plan = cableEchoPlan(config);
  assert.deepEqual(plan.observed.echo, { atNs: 152, idealAtNs: 150.01, mv: 200 });
  assert.deepEqual(plan.observed.far, { atNs: 76, idealAtNs: 75.005, mv: 1200 });
  assert.deepEqual(plan.distance, { idealMm: 15001, estimateMm: 15200, lowerMm: 14440, upperMm: 15960 });
  assert.equal(cableEchoFrame(plan, 150).sourceMv, 0);
  assert.equal(cableEchoFrame(plan, 150.01).sourceMv, 200);
  assert.deepEqual(cableEchoResult(cableEchoObservation(config)), {
    distanceMm: 15200, distanceRangeMm: [14440, 15960], reflectionPermille: 200, echoPass: false, farPass: true,
  });
  for (const [i, sample] of plan.samples.source.entries()) {
    assert.equal(sample.atNs, i * cableEchoConstants.sampleIntervalNs);
    const frame = cableEchoFrame(plan, sample.atNs);
    assert.equal(frame.sourceMv, sample.mv);
    assert.deepEqual(plan.samples.load[i], { atNs: sample.atNs, mv: frame.loadMv });
  }
});

test('recorded rational voltages test exact strict echo and inclusive receiver thresholds', () => {
  const input = cableEchoObservation(cableEchoDefaultConfig);
  assert.deepEqual(input, {
    incidentMv: 1000, echo: { mv: [200, 1], roundTripNs: 150 },
    speedMmPerNs: 200, speedUncertaintyMmPerNs: 10, farMv: [1200, 1], thresholdMv: 800,
  });
  assert.deepEqual(cableEchoResult({
    ...input, echo: { mv: [-150, 3], roundTripNs: 25 },
    speedMmPerNs: 199, farMv: [4000, 5],
  }), {
    distanceMm: 2488, distanceRangeMm: [2363, 2613], reflectionPermille: -50, echoPass: false, farPass: true,
  });
  const under = cableEchoResult({ ...input, echo: { mv: [499, 10], roundTripNs: 150 }, farMv: [7999, 10] });
  assert.equal(under.reflectionPermille, 50, 'a rounded display can equal the threshold');
  assert.equal(under.echoPass, true, 'acceptance uses the unrounded value');
  assert.equal(under.farPass, false);
  assert.equal(cableEchoResult({ ...input, farMv: [800, 0] }), null);
  assert.equal(cableEchoResult({ ...input, echo: { mv: [0, 1], roundTripNs: 150 } }), null);
});

test('bounded configuration and sharing preserve every selected value but reject invalid tokens', () => {
  const minimum = { ...cableEchoDefaultConfig, ...Object.fromEntries(
    Object.entries(cableEchoBounds).map(([k, [min]]) => [k, min]),
  ) };
  const maximum = { ...cableEchoDefaultConfig, ...Object.fromEntries(
    Object.entries(cableEchoBounds).map(([k, [, max]]) => [k, max]),
  ) };
  for (const config of [minimum, maximum, ...cableEchoPresets.map(item => item.config)]) {
    const token = encodeCableEchoConfig(config);
    assert.match(token, /^[a-z0-9.]+$/);
    assert.deepEqual(decodeCableEchoConfig(token), config);
    assert.deepEqual(cableEchoPlan(decodeCableEchoConfig(token)), cableEchoPlan(config));
  }
  assert.equal(cableEchoPlan({ ...minimum, speedMmPerNs: 290 }).timing.roundTripNs > 12, true);
  for (const [name, [min, max]] of Object.entries(cableEchoBounds)) {
    for (const value of [min - 1, max + 1, min + 0.5, String(min), NaN]) {
      assert.equal(cableEchoPlan({ ...cableEchoDefaultConfig, [name]: value }), null);
      assert.equal(encodeCableEchoConfig({ ...cableEchoDefaultConfig, [name]: value }), null);
    }
  }
  const token = encodeCableEchoConfig(cableEchoDefaultConfig);
  for (const bad of [null, token.toUpperCase(), '0' + token, token + '/path', token + '.extra', '__proto__']) {
    assert.equal(decodeCableEchoConfig(bad), null);
  }
  for (const loadKind of ['__proto__', ['resistor'], '50', Infinity]) {
    assert.equal(cableEchoPlan({ ...cableEchoDefaultConfig, loadKind }), null);
  }
});
