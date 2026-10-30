/**
 * Pure, browser-compatible models. All physical quantities use SI units.
 * No DOM, randomness, network calls, or user-code evaluation.
 * Undefined statistics are represented by null, never by a fabricated zero.
 */

function finite(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${name}必须是有限数字`);
  }
  return value;
}

function computed(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name}超出可计算的数值范围`);
  return Object.is(value, -0) ? 0 : value;
}

function numericArray(values, name = '数据') {
  if (!Array.isArray(values)) throw new TypeError(`${name}必须是数组`);
  return Array.from(values, (value, i) => finite(value, `${name}[${i}]`));
}

function sum(values) {
  // Compensated summation reduces avoidable rounding error.
  let total = 0; let correction = 0;
  for (const value of values) {
    const adjusted = value - correction;
    const next = total + adjusted;
    correction = (next - total) - adjusted;
    total = next;
  }
  return computed(total, '求和结果');
}

function meanOf(values) {
  // Dividing before summation also avoids overflow for large, repeated values.
  if (values.every((value) => value === values[0])) return values[0];
  return sum(values.map((value) => value / values.length));
}

/**
 * motion({ initialPosition=0, initialVelocity=0, acceleration=0, time })
 * -> { model, time, initialPosition, initialVelocity, acceleration,
 *      position, displacement, velocity }
 * Constant acceleration in one dimension; time >= 0, in seconds.
 */
export function motion({ initialPosition = 0, initialVelocity = 0, acceleration = 0, time } = {}) {
  finite(initialPosition, '初始位置'); finite(initialVelocity, '初始速度');
  finite(acceleration, '加速度'); finite(time, '时间');
  if (time < 0) throw new RangeError('时间不能为负');
  const displacement = computed(initialVelocity * time + 0.5 * acceleration * time ** 2, '位移');
  return {
    model: 'constant-acceleration', time, initialPosition, initialVelocity, acceleration,
    position: computed(initialPosition + displacement, '位置'), displacement,
    velocity: computed(initialVelocity + acceleration * time, '速度'),
  };
}

/**
 * pendulum({ length, gravity=9.80665, amplitudeDegrees=5 })
 * -> { model, length, gravity, amplitudeDegrees, period, frequency,
 *      isApproximation, recommendedAmplitudeDegrees, withinRecommendedRange,
 *      assumptions, note }
 * T ~= 2*pi*sqrt(length/gravity), an ideal small-angle model, not an exact
 * finite-amplitude solution. The 10-degree recommendation is a conservative
 * teaching convention, not a sharp physical validity boundary.
 */
export function pendulum({ length, gravity = 9.80665, amplitudeDegrees = 5 } = {}) {
  finite(length, '摆长'); finite(gravity, '重力加速度'); finite(amplitudeDegrees, '振幅角');
  if (length <= 0 || gravity <= 0) throw new RangeError('摆长和重力加速度必须大于 0');
  if (amplitudeDegrees < 0 || amplitudeDegrees >= 180) throw new RangeError('振幅角须在 [0, 180) 度之间');
  const period = computed(2 * Math.PI * Math.sqrt(length / gravity), '周期');
  if (period <= 0) throw new RangeError('周期超出可计算的数值范围');
  const withinRecommendedRange = amplitudeDegrees <= 10;
  return {
    model: 'small-angle-pendulum', length, gravity, amplitudeDegrees,
    period, frequency: computed(1 / period, '频率'), isApproximation: true,
    recommendedAmplitudeDegrees: 10, withinRecommendedRange,
    assumptions: ['理想单摆：摆线质量忽略、长度不变，摆球视为质点', '忽略阻力，重力加速度恒定', '以 sin(θ) ≈ θ 近似小角度摆动'],
    note: amplitudeDegrees === 0
      ? '振幅为 0 时摆球静止；此数值是微小扰动后的理论周期，并非实际完成了摆动。'
      : withinRecommendedRange
        ? '本实验建议振幅不超过 10°；周期仍是小角度近似值，不能视作任意振幅的精确结果。'
        : '振幅超过本实验建议的小角度范围；此公式未修正有限振幅效应，不应用于精确预测。',
  };
}

/**
 * circuit({ resistances, voltage, connection='series' })
 * -> { model, connection, resistances, voltage, equivalentResistance,
 *      totalCurrent, branchCurrents, voltageDrops, resistorPowers, totalPower }
 * Ideal DC resistors: ohms, volts, amperes, watts. All R > 0; negative voltage
 * is permitted and reverses current direction. Zero-ohm shorts are unsupported.
 * In series, branchCurrents is the current through each resistor (all equal).
 */
export function circuit({ resistances, voltage, connection = 'series' } = {}) {
  const values = numericArray(resistances, '电阻'); finite(voltage, '电压');
  if (!values.length || values.some((value) => value <= 0)) throw new RangeError('至少需要一个大于 0 的电阻');
  if (!['series', 'parallel'].includes(connection)) throw new RangeError('连接方式须为 series 或 parallel');
  const equivalentResistance = connection === 'series' ? sum(values) : computed(1 / sum(values.map((r) => 1 / r)), '等效电阻');
  if (equivalentResistance <= 0) throw new RangeError('等效电阻超出可计算的数值范围');
  const totalCurrent = computed(voltage / equivalentResistance, '总电流');
  const branchCurrents = values.map((r) => connection === 'series' ? totalCurrent : computed(voltage / r, '支路电流'));
  const voltageDrops = values.map((r, i) => connection === 'parallel' ? voltage : computed(branchCurrents[i] * r, '电阻电压'));
  const resistorPowers = values.map((r, i) => computed(branchCurrents[i] ** 2 * r, '电阻功率'));
  return {
    model: 'ideal-dc-resistors', connection, resistances: values, voltage,
    equivalentResistance, totalCurrent, branchCurrents, voltageDrops, resistorPowers,
    totalPower: computed(voltage * totalCurrent, '总功率'),
  };
}

/**
 * regression([{x, y}, ...])
 * -> { count, slope, intercept, meanX, meanY, fittedValues, residuals,
 *      sumSquaredError, rSquared }
 * Ordinary least squares with an intercept. Requires >=2 points and distinct
 * x values. Constant y makes R² undefined, returned as null. No claim of causality.
 */
export function regression(points) {
  if (!Array.isArray(points)) throw new TypeError('回归数据必须是点数组');
  if (points.length < 2) throw new RangeError('至少需要两个观测点');
  const x = []; const y = [];
  Array.from(points).forEach((point, i) => {
    if (!point || typeof point !== 'object') throw new TypeError(`第 ${i + 1} 个观测必须包含 x 和 y`);
    x.push(finite(point.x, `x[${i}]`)); y.push(finite(point.y, `y[${i}]`));
  });
  const meanX = meanOf(x); const meanY = meanOf(y);
  const dx = x.map((v) => v - meanX); const dy = y.map((v) => v - meanY);
  const xx = sum(dx.map((v) => v * v));
  if (x.every((v) => v === x[0]) || xx <= 0) throw new RangeError('x 不能全部相同，且差异须处于可计算范围内');
  const slope = computed(sum(dx.map((v, i) => v * dy[i])) / xx, '回归斜率');
  const intercept = computed(meanY - slope * meanX, '回归截距');
  const fittedValues = dx.map((v) => computed(meanY + slope * v, '拟合值'));
  const residuals = y.map((v, i) => computed(v - fittedValues[i], '残差'));
  const sumSquaredError = sum(residuals.map((v) => v * v));
  const yy = sum(dy.map((v) => v * v));
  const rSquared = y.every((v) => v === y[0]) || yy === 0 ? null : Math.min(1, Math.max(0, 1 - sumSquaredError / yy));
  return { count: points.length, slope, intercept, meanX, meanY, fittedValues, residuals, sumSquaredError, rSquared };
}

/**
 * sampling([number, ...])
 * -> { count, mean, min, max, sampleDenominator, populationDenominator,
 *      sampleVariance, sampleStdDev, populationVariance, populationStdDev }
 * Sample variance divides by n-1. Population variance divides by n.
 * Empty input: all statistics null. n=1: sample variance/stddev null,
 * population variance/stddev zero. Strings, missing, and nonfinite values throw.
 */
export function sampling(values) {
  const data = numericArray(values); const count = data.length;
  if (!count) return {
    count: 0, mean: null, min: null, max: null, sampleDenominator: null, populationDenominator: null,
    sampleVariance: null, sampleStdDev: null, populationVariance: null, populationStdDev: null,
  };
  const mean = meanOf(data);
  const squaredDeviations = sum(data.map((value) => (value - mean) ** 2));
  const populationVariance = computed(squaredDeviations / count, '总体方差');
  const sampleVariance = count > 1 ? computed(squaredDeviations / (count - 1), '样本方差') : null;
  let min = data[0]; let max = data[0];
  for (const value of data) { min = Math.min(min, value); max = Math.max(max, value); }
  return {
    count, mean, min, max, sampleDenominator: count > 1 ? count - 1 : null, populationDenominator: count,
    sampleVariance, sampleStdDev: sampleVariance === null ? null : Math.sqrt(sampleVariance),
    populationVariance, populationStdDev: Math.sqrt(populationVariance),
  };
}
