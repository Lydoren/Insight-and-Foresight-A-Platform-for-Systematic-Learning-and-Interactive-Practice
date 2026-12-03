import { advancedDefinitions, defaultParameters } from './advanced-config.js';
import { advancedModels } from './advanced-models.js';
import { expansionDefinitions } from './expansion.js';

export const packetByteLimit = 64 * 1024;
const packetFormat = 'zhiwei-experiment';
const formatVersion = 1;

export const reproductionExamples = {
  math: 'integratingFactor',
  cs: 'avlRotation',
  physics: 'spinAnalyzer',
  data: 'deletedResidual',
};

export function displayLabMetric(id, key, unit, value) {
  return value != null && (key === 'hitRate' || (Object.hasOwn(expansionDefinitions, id) && unit === '%'))
    ? value * 100 : value;
}

export const labMetricUnit = (key, unit) => key === 'hitRate' ? '%' : unit;

function dataObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.getPrototypeOf(value) === Object.prototype;
}

function labDefinition(id) {
  if (typeof id !== 'string' || !Object.hasOwn(advancedDefinitions, id)) {
    throw new Error('当前工作台没有这项实验。请检查文件来源和实验编号。');
  }
  return advancedDefinitions[id];
}

function metricValue(result, key) {
  const value = result[key];
  if (value == null) return null;
  if (!Number.isFinite(value)) throw new Error('当前模型产生了无法核对的读数。');
  return value;
}

function readings(config, result) {
  return Object.fromEntries(config.metrics.map(([key]) => [key, metricValue(result, key)]));
}

export function makePacket(id, parameters, step) {
  const config = labDefinition(id);
  // Gather only parameters exposed to the learner. Notes, profile data, and
  // model-internal values have no place in the portable record.
  const controls = [...config.fields.map(([key]) => key), ...(config.select ? [config.select[0]] : [])];
  const conditions = Object.fromEntries(controls.map(key => [key, parameters[key]]));
  const current = { ...defaultParameters(config), ...conditions };
  const start = advancedModels[id](current, 0);
  const finalStep = Number.isSafeInteger(step) && step > 0 ? Math.min(step, start.totalSteps) : start.totalSteps;
  if (finalStep < 1) throw new Error('该实验条件没有第二个观察点。请换一组条件再导出。');
  const end = advancedModels[id](current, finalStep);
  return {
    format: packetFormat, version: formatVersion, lab: id, conditions,
    samples: [{ step: 0, values: readings(config, start) }, { step: finalStep, values: readings(config, end) }],
  };
}

export function examplePacket(subject) {
  const id = reproductionExamples[subject];
  return makePacket(id, defaultParameters(advancedDefinitions[id]));
}

function validNumber(field, value, range) {
  const [, , min, , step] = field;
  if (!Number.isFinite(value) || value < range[0] - 1e-9 || value > range[1] + 1e-9) return false;
  const ticks = (value - min) / step;
  return value === range[0] || value === range[1] || Math.abs(ticks - Math.round(ticks)) < 1e-7;
}

function validatedConditions(config, input) {
  if (!dataObject(input)) throw new Error('实验条件缺失或格式有误。');
  const numericKeys = config.fields.map(([key]) => key);
  const allowed = new Set(numericKeys.concat(config.select ? [config.select[0]] : []));
  if (Object.keys(input).length !== allowed.size || Object.keys(input).some(key => !allowed.has(key))) {
    throw new Error('实验条件缺项，或包含当前实验不能使用的参数。');
  }
  const parameters = defaultParameters(config);
  for (const field of config.fields) {
    const [key, title, min, max] = field;
    if (!validNumber(field, input[key], [min, max])) throw new Error('请核对“' + title + '”的取值。');
    parameters[key] = input[key];
  }
  if (config.select) {
    const [key, title, options] = config.select;
    if (!options.some(([value]) => value === input[key])) throw new Error('请核对“' + title + '”的选项。');
    parameters[key] = input[key];
  }
  for (const [key, bounds] of Object.entries(config.fieldBounds || {})) {
    const [min,max] = bounds(parameters);
    if (parameters[key] < min || parameters[key] > max) throw new Error('文件中的参数组合超出了实验条件。');
  }
  return parameters;
}

export function comparePacket(packet) {
  if (!dataObject(packet) || packet.format !== packetFormat) throw new Error('请选择从实验中心导出的实验文件。');
  if (packet.version !== formatVersion) throw new Error('此文件的格式版本当前无法读取。');
  const config = labDefinition(packet.lab);
  const legacyReduction = packet.lab === 'parallelReduction' && dataObject(packet.conditions)
    && !Object.hasOwn(packet.conditions, 'sizeMode');
  const conditions = legacyReduction ? { ...packet.conditions, sizeMode: 'power' } : packet.conditions;
  const metrics = legacyReduction ? config.metrics.filter(([key]) => key !== 'idleSlots') : config.metrics;
  const parameters = validatedConditions(config, conditions);
  const model = advancedModels[packet.lab];
  const { totalSteps } = model(parameters, 0);
  if (!Array.isArray(packet.samples) || packet.samples.length !== 2) throw new Error('实验文件应包含两个观察点。');
  let previous = -1;
  let different = 0;
  let checked = 0;
  const samples = packet.samples.map(sample => {
    if (!dataObject(sample) || !Number.isSafeInteger(sample.step)
        || sample.step <= previous || sample.step > totalSteps || sample.step < 0) {
      throw new Error('观察步骤重复、倒序或超出了当前实验。');
    }
    if (!dataObject(sample.values) || Object.keys(sample.values).length !== metrics.length) {
      throw new Error('观察点的读数项目不完整。');
    }
    previous = sample.step;
    const result = model(parameters, sample.step);
    if (result.step !== sample.step) throw new Error('无法重算文件指定的步骤。');
    const rows = metrics.map(([key, title, unit = '']) => {
      if (!Object.hasOwn(sample.values, key)) throw new Error('缺少读数“' + title + '”。');
      const expected = sample.values[key];
      if (expected !== null && !Number.isFinite(expected)) throw new Error('读数“' + title + '”必须是有限数或空值。');
      const actual = metricValue(result, key);
      const unavailable = actual === null && expected === null;
      const tolerance = 1e-8 + 1e-9 * Math.max(Math.abs(expected), Math.abs(actual));
      const match = unavailable || (actual !== null && expected !== null && Math.abs(actual - expected) <= tolerance);
      if (!match) different++;
      if (!unavailable) checked++;
      return { key, title, unit: labMetricUnit(key, unit), actual: displayLabMetric(packet.lab,key,unit,actual),
        expected: displayLabMetric(packet.lab,key,unit,expected), unavailable, match };
    });
    return { step: sample.step, rows };
  });
  return { id: packet.lab, config, parameters, samples, checked, different };
}

export function readPacket(text) {
  let packet;
  if (typeof text !== 'string' || text.length > packetByteLimit) throw new Error('实验文件超过 64 KB。');
  try { packet = JSON.parse(text.replace(/^\uFEFF/u, '')); } catch { throw new Error('无法读取 JSON，请重新获取实验文件。'); }
  return comparePacket(packet);
}

export const packetText = packet => JSON.stringify(packet, null, 2) + '\n';
