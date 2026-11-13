export const mathExpansionDefinitions = {
  fourierSignal: {
    presets: [['只留基频', { limit: 1 }], ['保留九项', { limit: 9 }]],
    subject: 'math',
    label: '方波的傅里叶重构',
    intro: '逐项加入奇次谐波，比较全周期误差与跳跃附近的超调。',
    courseId: 'math-fourier',
    chapterId: 'math-fourier-square-wave-reconstruction',
    fields: [
      ['limit', '最多保留项数', 1, 15, 1, 7, '项'],
      ['amplitude', '方波幅值 A', 0.5, 2, 0.1, 1, ''],
    ],
    select: ['phase', '方波相位', [['centered', '中间为正（余弦相位）'], ['odd', '右半边为正（正弦相位）']], 'centered'],
    formula: 'Sₘ(x)=(4A/π)∑ⱼ₌₁^m sin((2j−1)(x+φ))/(2j−1)，MSE=A²−∑ bₙ²/2。',
    assumption: '固定一个周期 [−π,π]。中间为正时 φ=π/2，右半边为正时 φ=0。跳跃点取左右极限的平均值。每前进一步加入一个非零谐波，均方误差按正交分解计算，峰值超调取连续截断曲线的最大绝对值减去平台幅值（负差记为 0）。',
    guide: '切到正弦相位，先比较一项和两项在 π/2 处的高度。再增加项数，观察均方误差与峰值超调如何变化。',
    metrics: [['step', '已加入项数', '项'], ['overshoot', '峰值超调'], ['mse', '均方误差']],
  },
  stepIntegral: {
    presets: [['区间上界 1', { upperLimit: 1 }], ['区间上界 2', { upperLimit: 2 }]],
    subject: 'math',
    label: '阶梯函数积分',
    intro: '逐次二分区间，用阶梯上下界夹住 x² 的积分。',
    courseId: 'math-measure',
    chapterId: 'math-measure-step-bounds',
    fields: [
      ['levels', '最多细分层数', 1, 6, 1, 3, '层'],
      ['upperLimit', '积分区间上界 b', 0.25, 2, 0.25, 1, ''],
    ],
    formula: '每段宽 b/n。下和取左端高度，上和取右端高度。Uₙ−Lₙ=b³/n，精确值 b³/3。',
    assumption: '只考察递增函数 x² 在 [0,b] 上的积分。第 0 步只有一段，每步同时把所有区间平分。每段端点取值对积分无影响。上下和按等宽矩形面积计算。',
    guide: '保持 b=1，比较第 1、2、3 步的上下和，检验夹逼宽度是否逐步减半。再改变 b，复算同一分段数下的宽度。',
    metrics: [['lower', '下和 Lₙ'], ['upper', '上和 Uₙ'], ['exact', '精确积分']],
  },
};

function bounded(value, minimum, maximum, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(minimum, Math.min(maximum, number)) : fallback;
}

function fourierSignal(parameters = {}, frame = 0) {
  const totalSteps = Math.round(bounded(parameters.limit, 1, 15, 7));
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const amplitude = bounded(parameters.amplitude, 0.5, 2, 1);
  const centered = parameters.phase !== 'odd';
  const phase = centered ? Math.PI / 2 : 0;
  const coefficients = Array.from({ length: step }, (_, index) => {
    const order = 2 * index + 1;
    return { order, coefficient: 4 * amplitude / (Math.PI * order) };
  });
  const partial = x => coefficients.reduce((sum, { order, coefficient }) =>
    sum + coefficient * Math.sin(order * (x + phase)), 0);
  const retained = coefficients.reduce((sum, { coefficient }) => sum + coefficient ** 2 / 2, 0);
  const mse = Math.max(0, amplitude ** 2 - retained);
  // The derivative of the odd-harmonic sum vanishes when x+phase=mπ/(2*step),
  // except when x+phase is a multiple of π. A full unshifted period suffices.
  const criticalValues = Array.from({ length: Math.max(0, 4 * step - 1) }, (_, i) =>
    Math.abs(partial((i + 1) * Math.PI / (2 * step) - phase)));
  const overshoot = Math.max(0, ...criticalValues.map(value => value - amplitude));
  const samples = Array.from({ length: 321 }, (_, i) => partial((i / 160 - 1) * Math.PI));
  return { step, totalSteps, amplitude, centered, samples, mse, overshoot, midpoint: partial(Math.PI / 2) };
}

function stepIntegral(parameters = {}, frame = 0) {
  const totalSteps = Math.round(bounded(parameters.levels, 1, 6, 3));
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const upperLimit = bounded(parameters.upperLimit, 0.25, 2, 1);
  const count = 2 ** step;
  const width = upperLimit / count;
  const blocks = Array.from({ length: count }, (_, index) => {
    const left = index * width;
    const right = (index + 1) * width;
    return { left, right, low: left ** 2, high: right ** 2 };
  });
  const lower = width * blocks.reduce((sum, block) => sum + block.low, 0);
  const upper = width * blocks.reduce((sum, block) => sum + block.high, 0);
  return { step, totalSteps, upperLimit, count, blocks, lower, upper, exact: upperLimit ** 3 / 3, gap: upper - lower };
}

export const mathExpansionModels = { fourierSignal, stepIntegral };

const ink = '#283e32';
const green = '#39774c';
const muted = '#5a635b';
const gold = '#a58750';
const bounds = { left: 54, right: 613, top: 46, bottom: 256 };
const number = value => Number(value.toFixed(3)).toString().replace('-', '−');

function line(x1, y1, x2, y2, stroke, extra = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" ' + extra + '/>';
}

function text(x, y, value, alignment = 'start') {
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + alignment + '" fill="' + ink + '" font-size="15">' + value + '</text>';
}

function axes(x, y, xTicks, yTicks, xLabel, yLabel) {
  const vertical = xTicks.map(([value, label]) =>
    line(x(value), bounds.top, x(value), bounds.bottom, '#dde4d8')
    + text(x(value), 278, label, 'middle')).join('');
  const horizontal = yTicks.map(([value, label]) =>
    line(bounds.left, y(value), bounds.right, y(value), '#dde4d8')
    + text(45, y(value) + 5, label, 'end')).join('');
  return vertical + horizontal
    + line(bounds.left, bounds.bottom, bounds.right, bounds.bottom, ink, 'stroke-width="1.2"')
    + line(bounds.left, bounds.top, bounds.left, bounds.bottom, ink, 'stroke-width="1.2"')
    + text(bounds.right, 296, xLabel, 'end') + text(bounds.left, 29, yLabel);
}

function legend(entries, x) {
  const start = x;
  return '<rect x="' + start + '" y="7" width="' + (627 - start) + '" height="30" rx="5" fill="#f7f9f2" stroke="#dde4d8"/>'
    + entries.map(([color, label, offset, style = '']) =>
      line(start + offset, 22, start + offset + 22, 22, color, 'stroke-width="3" ' + style)
      + text(start + offset + 29, 27, label)).join('');
}

function graphic(label, contents) {
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 302" role="img" aria-label="' + label + '">'
    + '<title>' + label + '</title><rect width="640" height="302" rx="10" fill="#fafbf6"/>'
    + contents + '</svg>';
}

function coordinates(xMin, xMax, yMin, yMax) {
  return {
    x: value => bounds.left + (value - xMin) / (xMax - xMin) * (bounds.right - bounds.left),
    y: value => bounds.bottom - (value - yMin) / (yMax - yMin) * (bounds.bottom - bounds.top),
  };
}

function fourierVisual(_parameters, result) {
  const { amplitude, centered, samples, step } = result;
  const { x, y } = coordinates(-Math.PI, Math.PI, -1.5 * amplitude, 1.5 * amplitude);
  const xTicks = [[-Math.PI, '−π'], [-Math.PI / 2, '−π/2'], [0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π']];
  const yTicks = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map(factor => [factor * amplitude, number(factor * amplitude)]);
  const low = y(-amplitude);
  const high = y(amplitude);
  const target = centered
    ? 'M' + x(-Math.PI) + ' ' + low + 'H' + x(-Math.PI / 2) + 'V' + high + 'H' + x(Math.PI / 2) + 'V' + low + 'H' + x(Math.PI)
    : 'M' + x(-Math.PI) + ' ' + low + 'H' + x(0) + 'V' + high + 'H' + x(Math.PI);
  const curve = samples.map((value, i) => {
    const angle = Math.PI * (2 * i / (samples.length - 1) - 1);
    return x(angle).toFixed(2) + ',' + y(value).toFixed(2);
  }).join(' ');
  return graphic('目标方波与加入 ' + step + ' 项的傅里叶近似曲线',
    axes(x, y, xTicks, yTicks, 'x', 'f(x)')
    + '<path d="' + target + '" fill="none" stroke="' + muted + '" stroke-width="1.8" stroke-dasharray="6 4"/>'
    + '<polyline points="' + curve + '" fill="none" stroke="' + green + '" stroke-width="2.7" stroke-linejoin="round"/>'
    + legend([[muted, '方波', 12, 'stroke-dasharray="5 3"'], [green, '傅里叶近似', 86]], 430));
}

function integralVisual(_parameters, result) {
  const { upperLimit, blocks, count } = result;
  const { x, y } = coordinates(0, upperLimit, 0, upperLimit ** 2);
  const xTicks = Array.from({ length: 6 }, (_, i) => [upperLimit * i / 5, number(upperLimit * i / 5)]);
  const yTicks = Array.from({ length: 6 }, (_, i) => [upperLimit ** 2 * i / 5, number(upperLimit ** 2 * i / 5)]);
  const bars = blocks.map(({ left, right, low, high }) => {
    const width = x(right) - x(left);
    return '<rect x="' + x(left) + '" y="' + y(high) + '" width="' + width + '" height="' + (y(0) - y(high)) + '" fill="#e4d7b6" fill-opacity=".63" stroke="#b59b64" stroke-width=".75"/>'
      + '<rect x="' + x(left) + '" y="' + y(low) + '" width="' + width + '" height="' + (y(0) - y(low)) + '" fill="#aac8a0" fill-opacity=".73" stroke="#7da679" stroke-width=".75"/>';
  }).join('');
  const curve = Array.from({ length: 81 }, (_, i) => {
    const value = upperLimit * i / 80;
    return x(value).toFixed(2) + ',' + y(value ** 2).toFixed(2);
  }).join(' ');
  return graphic('x² 的精确曲线与 ' + count + ' 段矩形积分上下界',
    axes(x, y, xTicks, yTicks, 'x', 'y')
    + bars
    + '<polyline points="' + curve + '" fill="none" stroke="' + green + '" stroke-width="2.7"/>'
    + legend([[green, 'y=x²', 10], [gold, '上阶梯', 81], ['#7da679', '下阶梯', 166]], 374));
}

export const mathExpansionVisuals = { fourierSignal: fourierVisual, stepIntegral: integralVisual };
