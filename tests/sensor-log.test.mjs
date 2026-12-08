import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditSensorLog,
  parseSensorCsv,
  sensorAuditCsv,
  sensorAuditResult,
  sensorDefaultConfig,
  sensorExampleCsv,
  sensorExampleReview, verifySensorPoint, compareSensorTolerance, sensorReplayJson, parseSensorReplay,
} from '../src/tools/sensor-log.js';

test('独立测量复验报告有符号毫伏差，误差等于阈值时通过且指出外推',()=>{
  assert.deepEqual(verifySensorPoint(sensorDefaultConfig,sensorExampleReview),{
    point:sensorExampleReview,predictedMv:2500,residualMv:10,extrapolated:false,passed:true,
  });
  assert.equal(verifySensorPoint(sensorDefaultConfig,{adc:500,measuredMv:2479,toleranceMv:20}).passed,false);
  assert.equal(verifySensorPoint(sensorDefaultConfig,{adc:500,measuredMv:2480,toleranceMv:20}).passed,true);
  assert.equal(verifySensorPoint(sensorDefaultConfig,{adc:950,measuredMv:4750,toleranceMv:0}).extrapolated,true);
  assert.throws(()=>verifySensorPoint(sensorDefaultConfig,{adc:100,measuredMv:500,toleranceMv:0}),/以外的 ADC 码/u);
});

test('收紧容差复用采样配置和原始顺序，复现 JSON 往返完整输入及独立测量点',()=>{
  const input={config:sensorDefaultConfig,samples:parseSensorCsv(sensorExampleCsv),verification:sensorExampleReview};
  const baseline=auditSensorLog(input);
  const comparison=compareSensorTolerance(input,baseline);
  assert.equal(baseline.summary.kept,5);
  assert.equal(comparison.strict.summary.kept,3);
  assert.deepEqual(comparison.lost,[{index:1,scheduledMs:20},{index:2,scheduledMs:40}]);
  assert.deepEqual(parseSensorReplay(sensorReplayJson(input)),input);
  assert.equal(parseSensorReplay(sensorReplayJson({...input,verification:null})).verification,null);
  assert.throws(()=>parseSensorReplay('{}'),/第 1 版/u);
  assert.throws(()=>parseSensorReplay(sensorReplayJson({...input,verification:{...input.verification,adc:900}})),/以外的 ADC 码/u);
});

test('默认记录保留原始行顺序，找出缺样、重复、容差外、窗口外和超出 ADC 范围', () => {
  const samples = parseSensorCsv(sensorExampleCsv);
  const input = { config: sensorDefaultConfig, samples };
  const audit = auditSensorLog(input);
  assert.deepEqual(audit.config, sensorDefaultConfig);
  assert.deepEqual(audit.summary, {
    expected: 7, kept: 5, missing: 2, duplicate: 1, offGrid: 1, outside: 1, outOfRange: 1, extrapolated: 1,
  });
  assert.deepEqual(sensorAuditResult(input), {
    missing: [60, 100],
    accepted: [[0, 0, 100, 500], [20, 19, 200, 1000], [40, 42, 300, 1500], [80, 80, 950, 4750], [120, 120, 600, 3000]],
    statuses: ['kept', 'kept', 'duplicate', 'kept', 'kept', 'off-grid', 'out-of-range', 'kept', 'outside'],
  });
  assert.deepEqual(audit.slots[3], {
    scheduledMs: 60, sampleIndex: null, timestampMs: null, adc: null, calibratedMv: null, extrapolated: false,
  });
  assert.deepEqual(audit.slots[4], {
    scheduledMs: 80, sampleIndex: 4, timestampMs: 80, adc: 950, calibratedMv: 4750, extrapolated: true,
  });
  assert.deepEqual(audit.rows[2], { index: 2, timestampMs: 21, adc: 202, status: 'duplicate', scheduledMs: 20 });
  assert.deepEqual(audit.rows[6], { index: 6, timestampMs: 99, adc: 1024, status: 'out-of-range', scheduledMs: null });
});

test('CSV 接受 BOM、CRLF、单个末尾换行及仅表头，并报告格式错误所在行', () => {
  assert.deepEqual(parseSensorCsv('\uFEFFtimestamp_ms,adc_code\r\n4294967295,65535\r\n0,0\r\n'), [
    [4294967295, 65535],
    [0, 0],
  ]);
  assert.deepEqual(parseSensorCsv('timestamp_ms,adc_code'), []);
  assert.throws(() => parseSensorCsv('t,code\n1,2'), /第 1 行/);
  for (const line of ['1', '1,2,3', '1.0,2', '1e2,2', '-1,2', '1.2,10', '1,"2"', '4294967296,0', '5,65536', '1,2\r']) {
    assert.throws(() => parseSensorCsv('timestamp_ms,adc_code\n0,0\n' + line), /第 3 行/, line);
  }
  assert.throws(() => parseSensorCsv('timestamp_ms,adc_code\n0,0\n\n'), /第 3 行/);
});

test('重复候选先选离计划最近的，再选更早时刻和输入中更早的记录', () => {
  const config = Object.freeze({ ...sensorDefaultConfig, startMs: 100, periodMs: 10, slotCount: 3 });
  const samples = Object.freeze([
    [102, 610], [98, 600], [98, 620], [100, 700], [112, 444], [122, 800],
    [97, 4], [123, 4], [115, 7], [123, 1024], [100, 1024],
  ].map(sample => Object.freeze(sample)));
  const audit = auditSensorLog({ config, samples });

  assert.equal(auditSensorLog({ config, samples: samples.slice(0, 3) }).slots[0].sampleIndex, 1);
  assert.deepEqual(audit.slots.map(slot => slot.sampleIndex), [3, 4, 5]);
  assert.deepEqual(audit.rows.map(row => [row.status, row.scheduledMs]), [
    ['duplicate', 100], ['duplicate', 100], ['duplicate', 100], ['kept', 100], ['kept', 110], ['kept', 120],
    ['outside', null], ['outside', null], ['off-grid', null], ['out-of-range', null], ['out-of-range', null],
  ]);
  assert.deepEqual(audit.summary, {
    expected: 3, kept: 3, missing: 0, duplicate: 3, offGrid: 1, outside: 2, outOfRange: 2, extrapolated: 0,
  });
});

test('两点线性标定允许降斜率和互换标定点，负数及正数中点均取 floor(x + 0.5)', () => {
  const config = {
    ...sensorDefaultConfig, periodMs: 1, slotCount: 7, toleranceMs: 0,
    codeA: 5, millivoltsA: -2, codeB: 1, millivoltsB: 0,
  };
  const samples = Array.from({ length: 7 }, (_, index) => [index, index]);
  const { slots } = auditSensorLog({ config, samples });
  assert.deepEqual(slots.map(slot => slot.calibratedMv), [1, 0, 0, -1, -1, -2, -2]);
  assert.deepEqual(slots.map(slot => slot.extrapolated), [true, false, false, false, false, false, true]);
  const swapped = { ...config, codeA: 1, millivoltsA: 0, codeB: 5, millivoltsB: -2 };
  assert.deepEqual(auditSensorLog({ config: swapped, samples }).slots, slots);
});

test('导出按计划顺序并保留空缺，时间戳、ADC、校准值为 0 时仍输出数字', () => {
  const audit = auditSensorLog({
    config: { ...sensorDefaultConfig, codeA: 0, millivoltsA: 0, slotCount: 3 },
    samples: [[40, 901], [0, 0]],
  });
  assert.equal(sensorAuditCsv(audit), [
    'scheduled_ms,timestamp_ms,adc_code,calibrated_mv,extrapolated',
    '0,0,0,0,false',
    '20,,,,',
    '40,40,901,4505,true',
    '',
  ].join('\n'));
});

test('配置拒绝零周期、超过半周期的容差、不合法时刻、码与电压，允许 uint32 时间边界', () => {
  const invalid = [
    { periodMs: 0 }, { periodMs: 2, toleranceMs: 1 }, { toleranceMs: -1 }, { slotCount: 0 }, { slotCount: 2401 },
    { startMs: -1 }, { startMs: 4294967290 }, { adcMax: 65536 }, { codeA: 900 }, { codeB: 1024 },
    { millivoltsA: -2147483649 }, { millivoltsA: 0.5 }, { millivoltsB: 2147483648 }, { periodMs: '20' },
  ];
  for (const params of invalid) {
    assert.throws(() => auditSensorLog({ config: { ...sensorDefaultConfig, ...params }, samples: [] }), RangeError);
  }
  const result = auditSensorLog({
    config: { ...sensorDefaultConfig, startMs: 4294967295, slotCount: 1 },
    samples: [[4294967295, 65535]],
  });
  assert.equal(result.slots[0].scheduledMs, 4294967295);
  assert.equal(result.rows[0].status, 'out-of-range');
});

test('严格限制原始行数和每行两项整数，并支持 2400 个槽', () => {
  const data = 'timestamp_ms,adc_code\n' + '0,0\n'.repeat(10000);
  const samples = parseSensorCsv(data);
  assert.equal(samples.length, 10000);
  assert.throws(() => parseSensorCsv(data + '0,0\n'), /第 10002 行/);
  const config = { ...sensorDefaultConfig, slotCount: 2400 };
  const audit = auditSensorLog({ config, samples });
  assert.equal(audit.summary.expected, 2400);
  assert.equal(audit.summary.kept, 1);
  assert.equal(audit.summary.duplicate, 9999);

  assert.throws(() => auditSensorLog({ config, samples: [...samples, [0, 0]] }), /10000/);
  for (const value of [[[1]], [[1, 2, 3]], [['0', 0]], [[-1, 0]], [[0, NaN]], [[0, 65536]], Array(1)]) {
    assert.throws(() => auditSensorLog({ config, samples: value }), /第 1 行/);
  }
});
