const maxTimestamp = 0xffffffff;
const maxAdc = 0xffff;
const maxRows = 10_000;
const maxSlots = 2400;
const minMillivolts = -0x80000000;
const maxMillivolts = 0x7fffffff;
const csvHeader = 'timestamp_ms,adc_code';

export const sensorDefaultConfig = Object.freeze({
  startMs: 0,
  periodMs: 20,
  slotCount: 7,
  toleranceMs: 2,
  adcMax: 1023,
  codeA: 100,
  millivoltsA: 500,
  codeB: 900,
  millivoltsB: 4500,
});

export const sensorExampleCsv = [
  csvHeader,
  '0,100',
  '19,200',
  '21,202',
  '42,300',
  '80,950',
  '91,350',
  '99,1024',
  '120,600',
  '140,700',
  '',
].join('\n');

export const sensorExampleReview = Object.freeze({adc:500, measuredMv:2510, toleranceMv:20});

function integer(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(label + '必须是 ' + min + ' 到 ' + max + ' 的整数。');
  }
  return value;
}

export function parseSensorCsv(text) {
  if (typeof text !== 'string') throw new RangeError('第 1 行应为 CSV 表头。');
  const lines = text.replace(/^\uFEFF/u, '').split(/\r?\n/u);
  if (lines.at(-1) === '') lines.pop();
  if (lines[0] !== csvHeader) {
    throw new RangeError('第 1 行的表头应为 ' + csvHeader + '。');
  }
  if (lines.length > maxRows + 1) {
    throw new RangeError('第 ' + (maxRows + 2) + ' 行超出 ' + maxRows + ' 条记录上限。');
  }

  return lines.slice(1).map((line, index) => {
    const label = '第 ' + (index + 2) + ' 行';
    const fields = /^([0-9]+),([0-9]+)$/u.exec(line);
    if (!fields || fields[0] !== line) {
      throw new RangeError(label + '应有时间戳和 ADC 码两个非负整数。');
    }
    return [
      integer(Number(fields[1]), 0, maxTimestamp, label + '的时间戳'),
      integer(Number(fields[2]), 0, maxAdc, label + '的 ADC 码'),
    ];
  });
}

function validateConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new RangeError('请填写完整的采样和标定参数。');
  }
  const startMs = integer(config.startMs, 0, maxTimestamp, '起始时刻');
  const periodMs = integer(config.periodMs, 1, maxTimestamp, '采样周期');
  const slotCount = integer(config.slotCount, 1, maxSlots, '计划槽数');
  const toleranceMs = integer(config.toleranceMs, 0, Math.floor((periodMs - 1) / 2), '时间容差');
  if (startMs + (slotCount - 1) * periodMs > maxTimestamp) {
    throw new RangeError('末个计划时刻超出时间戳上限 ' + maxTimestamp + '。');
  }
  const adcMax = integer(config.adcMax, 1, maxAdc, 'ADC 码上限');
  const codeA = integer(config.codeA, 0, adcMax, '参考码 A');
  const codeB = integer(config.codeB, 0, adcMax, '参考码 B');
  if (codeA === codeB) throw new RangeError('两个参考点的 ADC 码必须不同。');
  const millivoltsA = integer(config.millivoltsA, minMillivolts, maxMillivolts, '参考点 A 的毫伏值');
  const millivoltsB = integer(config.millivoltsB, minMillivolts, maxMillivolts, '参考点 B 的毫伏值');

  return { startMs, periodMs, slotCount, toleranceMs, adcMax, codeA, millivoltsA, codeB, millivoltsB };
}

function classifyRow(row, config, firstMs, lastMs) {
  if (row.adc > config.adcMax) return 'out-of-range';
  if (row.timestampMs < firstMs - config.toleranceMs || row.timestampMs > lastMs + config.toleranceMs) {
    return 'outside';
  }
  const position = Math.round((row.timestampMs - firstMs) / config.periodMs);
  const scheduledMs = firstMs + position * config.periodMs;
  if (Math.abs(row.timestampMs - scheduledMs) > config.toleranceMs) return 'off-grid';
  row.scheduledMs = scheduledMs;
  return 'kept';
}

function preferCandidate(candidate, incumbent) {
  if (!incumbent) return true;
  const delta = Math.abs(candidate.timestampMs - candidate.scheduledMs);
  const incumbentDelta = Math.abs(incumbent.timestampMs - incumbent.scheduledMs);
  // A tie at the same timestamp keeps the incumbent, which occurred earlier in the input.
  return delta < incumbentDelta || (delta === incumbentDelta && candidate.timestampMs < incumbent.timestampMs);
}

function calibratedMillivolts(adc, config) {
  const { codeA, codeB, millivoltsA, millivoltsB } = config;
  const span = Math.abs(codeB - codeA);
  const direction = Math.sign(codeB - codeA);
  const numerator = (adc - codeA) * (millivoltsB - millivoltsA) * direction;
  // Compute floor(x + 0.5) with one division and exact integer intermediate values.
  return millivoltsA + Math.floor((2 * numerator + span) / (2 * span));
}

export function verifySensorPoint(config, point) {
  const settings=validateConfig(config);
  const adc=integer(point?.adc,0,settings.adcMax,'独立测量 ADC 码');
  if(adc===settings.codeA || adc===settings.codeB)throw new RangeError('请用参考点 A、B 以外的 ADC 码进行独立复验。');
  const measuredMv=integer(point.measuredMv,minMillivolts,maxMillivolts,'独立实测毫伏值');
  const toleranceMv=integer(point.toleranceMv,0,maxMillivolts,'允许偏差');
  const predictedMv=calibratedMillivolts(adc,settings);
  const residualMv=measuredMv-predictedMv;
  const extrapolated=adc<Math.min(settings.codeA,settings.codeB) || adc>Math.max(settings.codeA,settings.codeB);
  return {point:{adc,measuredMv,toleranceMv},predictedMv,residualMv,extrapolated,passed:Math.abs(residualMv)<=toleranceMv};
}

export function auditSensorLog({ config, samples } = {}) {
  const settings = validateConfig(config);
  if (!Array.isArray(samples) || samples.length > maxRows) {
    throw new RangeError('样本应为数组，最多 ' + maxRows + ' 条记录。');
  }

  const { startMs, periodMs, slotCount, codeA, codeB } = settings;
  const lastMs = startMs + (slotCount - 1) * periodMs;
  const winners = Array(slotCount).fill(null);
  const rows = [];
  const summary = { expected: slotCount, kept: 0, missing: 0, duplicate: 0, offGrid: 0, outside: 0, outOfRange: 0, extrapolated: 0 };

  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index];
    const label = '样本第 ' + (index + 1) + ' 行';
    if (!Array.isArray(sample) || sample.length !== 2) {
      throw new RangeError(label + '应有时间戳和 ADC 码。');
    }
    const timestampMs = integer(sample[0], 0, maxTimestamp, label + '的时间戳');
    const adc = integer(sample[1], 0, maxAdc, label + '的 ADC 码');
    const row = { index, timestampMs, adc, status: null, scheduledMs: null };
    row.status = classifyRow(row, settings, startMs, lastMs);
    rows.push(row);

    if (row.status === 'out-of-range') summary.outOfRange++;
    if (row.status === 'outside') summary.outside++;
    if (row.status === 'off-grid') summary.offGrid++;
    if (row.status !== 'kept') continue;

    const position = (row.scheduledMs - startMs) / periodMs;
    const incumbent = winners[position];
    if (incumbent) summary.duplicate++;
    if (preferCandidate(row, incumbent)) {
      if (incumbent) incumbent.status = 'duplicate';
      winners[position] = row;
    } else {
      row.status = 'duplicate';
    }
  }

  const lowCode = Math.min(codeA, codeB);
  const highCode = Math.max(codeA, codeB);
  const slots = winners.map((row, position) => {
    const scheduledMs = startMs + position * periodMs;
    if (!row) {
      summary.missing++;
      return { scheduledMs, sampleIndex: null, timestampMs: null, adc: null, calibratedMv: null, extrapolated: false };
    }
    const { index, timestampMs, adc } = row;
    const extrapolated = adc < lowCode || adc > highCode;
    summary.kept++;
    if (extrapolated) summary.extrapolated++;
    return { scheduledMs, sampleIndex: index, timestampMs, adc, calibratedMv: calibratedMillivolts(adc, settings), extrapolated };
  });
  return { config: settings, slots, rows, summary };
}

export function sensorAuditResult(input) {
  const { slots, rows } = auditSensorLog(input);
  const missing = [];
  const accepted = [];
  for (const { scheduledMs, sampleIndex, timestampMs, adc, calibratedMv } of slots) {
    if (sampleIndex === null) missing.push(scheduledMs);
    else accepted.push([scheduledMs, timestampMs, adc, calibratedMv]);
  }
  return { missing, accepted, statuses: rows.map(row => row.status) };
}

export function sensorAuditCsv({ slots }) {
  const header = 'scheduled_ms,timestamp_ms,adc_code,calibrated_mv,extrapolated';
  const lines = slots.map(({ scheduledMs, sampleIndex, timestampMs, adc, calibratedMv, extrapolated }) => {
    if (sampleIndex === null) return [scheduledMs, '', '', '', ''].join(',');
    return [scheduledMs, timestampMs, adc, calibratedMv, extrapolated].join(',');
  });
  return [header, ...lines, ''].join('\n');
}

export function compareSensorTolerance(input, current=auditSensorLog(input)) {
  const strict=current.config.toleranceMs===0 ? current
    : auditSensorLog({config:{...current.config,toleranceMs:0},samples:input.samples});
  const lost=current.slots.flatMap((slot,index)=>slot.sampleIndex!==null && strict.slots[index].sampleIndex===null
    ? [{index,scheduledMs:slot.scheduledMs}] : []);
  return {strict,lost};
}

export function sensorReplayJson({config,samples,verification=null}) {
  return JSON.stringify({format:'shiji-sensor-replay',version:1,config,samples,verification},null,2)+'\n';
}

export function parseSensorReplay(text) {
  let data;
  try {data=JSON.parse(text);} catch {throw new RangeError('复现记录应为有效的 JSON 文件。');}
  if(data?.format!=='shiji-sensor-replay' || data.version!==1) {
    throw new RangeError('请选择由本实作导出的第 1 版复现记录。');
  }
  const {config}=auditSensorLog(data);
  const verification=data.verification==null?null:verifySensorPoint(config,data.verification).point;
  return {config,samples:data.samples,verification};
}
