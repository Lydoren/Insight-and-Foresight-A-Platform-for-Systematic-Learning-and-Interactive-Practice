export const cableEchoConstants = Object.freeze({
  characteristicOhms: 50,
  pulseWidthNs: 12,
  sampleIntervalNs: 2,
  speedUncertaintyMmPerNs: 10,
});

export const cableEchoBounds = Object.freeze({
  lengthMm: Object.freeze([3000, 100000]),
  speedMmPerNs: Object.freeze([100, 290]),
  amplitudeMv: Object.freeze([100, 2000]),
  loadOhms: Object.freeze([1, 1000]),
  thresholdMv: Object.freeze([50, 2500]),
});

export const cableEchoDefaultConfig = Object.freeze({
  lengthMm: 15000,
  speedMmPerNs: 200,
  amplitudeMv: 1000,
  loadKind: 'resistor',
  loadOhms: 75,
  thresholdMv: 800,
});

export const cableEchoPresets = Object.freeze([
  { id: 'resistor', label: '75 Ω 端接', config: cableEchoDefaultConfig },
  { id: 'matched', label: '50 Ω 匹配', config: { ...cableEchoDefaultConfig, loadOhms: 50 } },
  { id: 'open', label: '开路', config: { ...cableEchoDefaultConfig, loadKind: 'open' } },
  { id: 'short', label: '短路', config: { ...cableEchoDefaultConfig, loadKind: 'short' } },
  { id: 'weak', label: '匹配但激励偏弱', config: { ...cableEchoDefaultConfig, loadOhms: 50, amplitudeMv: 600 } },
].map(preset => Object.freeze({ ...preset, config: Object.freeze(preset.config) })));

const loadTokens = Object.freeze({ resistor: 'r', open: 'o', short: 's' });
const integerBetween = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;

function readConfig(input) {
  if (!input || typeof input !== 'object'
    || typeof input.loadKind !== 'string' || !Object.hasOwn(loadTokens, input.loadKind)) return null;
  for (const [name, bounds] of Object.entries(cableEchoBounds)) {
    if (!integerBetween(input[name], ...bounds)) return null;
  }
  const { lengthMm, speedMmPerNs, amplitudeMv, loadKind, loadOhms, thresholdMv } = input;
  return { lengthMm, speedMmPerNs, amplitudeMv, loadKind, loadOhms, thresholdMv };
}

function reduceFraction(numerator, denominator) {
  let a = Math.abs(numerator);
  let b = denominator;
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return [numerator / a, denominator / a];
}

function reflectionFraction({ loadKind, loadOhms }) {
  if (loadKind === 'open') return [1, 1];
  if (loadKind === 'short') return [-1, 1];
  const z0 = cableEchoConstants.characteristicOhms;
  return reduceFraction(loadOhms - z0, loadOhms + z0);
}

function echoPasses(incidentMv, [numerator, denominator]) {
  return 20 * Math.abs(numerator) < incidentMv * denominator;
}

function farPasses(thresholdMv, [numerator, denominator]) {
  return numerator >= thresholdMv * denominator;
}

function segment(atNs, pulseWidthNs, mv) {
  return { atNs, endNs: atNs + pulseWidthNs, mv };
}

function voltageAt(segments, atNs) {
  const pulse = segments.find(pulse => pulse.atNs <= atNs && atNs < pulse.endNs);
  return pulse?.mv ?? 0;
}

function firstObservation(samples, idealAtNs) {
  const first = samples.find(sample => sample.atNs >= idealAtNs && sample.mv !== 0);
  return first ? { ...first, idealAtNs } : null;
}

function measuredDistance(roundTripNs, speedMmPerNs, uncertainty) {
  return {
    estimateMm: roundTripNs * speedMmPerNs / 2,
    lowerMm: roundTripNs * (speedMmPerNs - uncertainty) / 2,
    upperMm: roundTripNs * (speedMmPerNs + uncertainty) / 2,
  };
}

export function cableEchoPlan(input = cableEchoDefaultConfig) {
  const config = readConfig(input);
  if (!config) return null;
  const { lengthMm, speedMmPerNs, amplitudeMv, thresholdMv } = config;
  const { pulseWidthNs, sampleIntervalNs, speedUncertaintyMmPerNs } = cableEchoConstants;
  const [numerator, denominator] = reflectionFraction(config);
  const echoFraction = reduceFraction(amplitudeMv * numerator, denominator);
  const farFraction = reduceFraction(amplitudeMv * (denominator + numerator), denominator);
  const echoMv = echoFraction[0] / echoFraction[1];
  const farMv = farFraction[0] / farFraction[1];
  const oneWayNs = lengthMm / speedMmPerNs;
  const roundTripNs = 2 * oneWayNs;
  const endNs = Math.ceil((roundTripNs + pulseWidthNs) / sampleIntervalNs) * sampleIntervalNs + 2 * sampleIntervalNs;

  // Allowed cable lengths keep the launch and first returned pulse separate at the source.
  const source = [segment(0, pulseWidthNs, amplitudeMv)];
  if (echoMv !== 0) source.push(segment(roundTripNs, pulseWidthNs, echoMv));
  const load = farMv === 0 ? [] : [segment(oneWayNs, pulseWidthNs, farMv)];
  const samples = { source: [], load: [] };
  for (let atNs = 0; atNs <= endNs; atNs += sampleIntervalNs) {
    samples.source.push({ atNs, mv: voltageAt(source, atNs) });
    samples.load.push({ atNs, mv: voltageAt(load, atNs) });
  }

  const echo = echoMv === 0 ? null : firstObservation(samples.source, roundTripNs);
  const far = farMv === 0 ? null : firstObservation(samples.load, oneWayNs);
  const echoPass = echoPasses(amplitudeMv, echoFraction);
  const farPass = farPasses(thresholdMv, farFraction);
  const distance = echo ? {
    idealMm: lengthMm,
    ...measuredDistance(echo.atNs, speedMmPerNs, speedUncertaintyMmPerNs),
  } : null;

  return {
    config,
    input: { ...config },
    coefficient: numerator / denominator,
    timing: { oneWayNs, roundTripNs, sampleIntervalNs, pulseWidthNs, endNs },
    voltages: { incidentMv: amplitudeMv, echoMv, farMv },
    voltageFractions: { echoMv: echoFraction, farMv: farFraction },
    waveform: { source, load },
    samples,
    observed: { echo, far },
    acceptance: { echo: echoPass, far: farPass, passed: echoPass && farPass },
    distance,
  };
}

export function cableEchoFrame(plan, atNs) {
  if (!plan || !Number.isFinite(atNs) || atNs < 0 || atNs > plan.timing.endNs) return null;
  const { config, timing, voltages, waveform } = plan;
  const { lengthMm, speedMmPerNs } = config;
  const { oneWayNs, roundTripNs, pulseWidthNs } = timing;
  const travel = elapsed => Math.min(lengthMm, Math.max(0, elapsed * speedMmPerNs));
  const waves = [];
  if (atNs < oneWayNs + pulseWidthNs) {
    waves.push({
      kind: 'incident',
      direction: 'outbound',
      headMm: travel(atNs),
      tailMm: travel(atNs - pulseWidthNs),
    });
  }
  if (voltages.echoMv !== 0 && oneWayNs <= atNs && atNs < roundTripNs + pulseWidthNs) {
    waves.push({
      kind: 'echo',
      direction: 'returning',
      headMm: lengthMm - travel(atNs - oneWayNs),
      tailMm: lengthMm - travel(atNs - oneWayNs - pulseWidthNs),
    });
  }
  return {
    atNs,
    sourceMv: voltageAt(waveform.source, atNs),
    loadMv: voltageAt(waveform.load, atNs),
    waves,
  };
}

export function cableEchoObservation(config) {
  const plan = cableEchoPlan(config);
  if (!plan) return null;
  const { speedMmPerNs, thresholdMv } = plan.config;
  const { incidentMv } = plan.voltages;
  const { echoMv, farMv } = plan.voltageFractions;
  const echo = plan.observed.echo ? { mv: echoMv, roundTripNs: plan.observed.echo.atNs } : null;
  return {
    incidentMv,
    echo,
    speedMmPerNs,
    speedUncertaintyMmPerNs: cableEchoConstants.speedUncertaintyMmPerNs,
    farMv,
    thresholdMv,
  };
}

function isVoltageFraction(value) {
  return Array.isArray(value) && value.length === 2
    && integerBetween(value[0], -100000000, 100000000) && integerBetween(value[1], 1, 1000000);
}

export function cableEchoResult(input) {
  if (!input || typeof input !== 'object') return null;
  const { incidentMv, echo, speedMmPerNs, speedUncertaintyMmPerNs, farMv, thresholdMv } = input;
  if (!integerBetween(incidentMv, 1, 1000000) || !integerBetween(speedMmPerNs, 1, 299)
    || !integerBetween(speedUncertaintyMmPerNs, 0, speedMmPerNs)
    || !integerBetween(thresholdMv, 0, 1000000) || !isVoltageFraction(farMv) || farMv[0] < 0) return null;
  const farPass = farPasses(thresholdMv, farMv);
  if (echo === null) {
    return { distanceMm: null, distanceRangeMm: null, reflectionPermille: null, echoPass: true, farPass };
  }
  if (!echo || !integerBetween(echo.roundTripNs, 1, 1000000) || !isVoltageFraction(echo.mv) || echo.mv[0] === 0) return null;
  const [numerator, denominator] = echo.mv;
  const { estimateMm, lowerMm, upperMm } = measuredDistance(echo.roundTripNs, speedMmPerNs, speedUncertaintyMmPerNs);
  const round = number => Math.floor(number + 0.5);
  return {
    distanceMm: round(estimateMm),
    distanceRangeMm: [round(lowerMm), round(upperMm)],
    reflectionPermille: round(1000 * numerator / (incidentMv * denominator)),
    echoPass: echoPasses(incidentMv, echo.mv),
    farPass,
  };
}

export function encodeCableEchoConfig(input) {
  const config = readConfig(input);
  if (!config) return null;
  const { lengthMm, speedMmPerNs, amplitudeMv, loadKind, loadOhms, thresholdMv } = config;
  return [lengthMm, speedMmPerNs, amplitudeMv, loadTokens[loadKind], loadOhms, thresholdMv]
    .map(value => value.toString(36)).join('.');
}

export function decodeCableEchoConfig(token) {
  if (typeof token !== 'string' || !/^[0-9a-z]{1,4}\.[0-9a-z]{1,2}\.[0-9a-z]{1,3}\.[ros]\.[0-9a-z]{1,2}\.[0-9a-z]{1,3}$/.test(token)) return null;
  const [length, speed, amplitude, load, resistance, threshold] = token.split('.');
  const config = readConfig({
    lengthMm: parseInt(length, 36),
    speedMmPerNs: parseInt(speed, 36),
    amplitudeMv: parseInt(amplitude, 36),
    loadKind: Object.keys(loadTokens).find(kind => loadTokens[kind] === load),
    loadOhms: parseInt(resistance, 36),
    thresholdMv: parseInt(threshold, 36),
  });
  return config && encodeCableEchoConfig(config) === token ? config : null;
}
