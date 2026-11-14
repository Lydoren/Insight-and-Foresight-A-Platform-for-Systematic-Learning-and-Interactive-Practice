const truth = [1, 0.6];
const sweepLength = 40;
const lambdaMaximum = 0.1;

export const sequenceMathDefinitions = {
  ridgeStability: {
    subject: 'math',
    label: '病态反演与噪声增益',
    intro: '扫过不同正则强度，对比两组读数的重建轨迹和弱方向误差。',
    courseId: 'math-inverse-problems',
    chapterId: 'math-inverse-problems-ridge-filter',
    instrument: true,
    frameInterval: 110,
    fields: [
      ['sensitivity', '弱方向灵敏度', 0.04, 1, 0.01, 0.1, ''],
      ['noise', '成对扰动大小', 0, 0.08, 0.005, 0.03, ''],
    ],
    presets: [
      ['默认观测', { sensitivity: 0.1, noise: 0.03 }],
      ['减小测量噪声', { sensitivity: 0.1, noise: 0.005 }],
      ['让弱方向更容易测量', { sensitivity: 0.4, noise: 0.03 }],
    ],
    formula: '估计分量=σb/(σ²+λ)。弱方向无噪声偏差为 |0.60σ²/(σ²+λ)−0.60|，两次重建均方根误差为 √[偏差²+(噪声增益×扰动大小)²]。',
    assumption: '在正交测量坐标中，矩阵由灵敏度 1 和 σ 组成，真实参数为 (1,0.60)。两次示例的强方向读数均为 1，弱方向读数相对 0.60σ 各增加或减少相同的扰动量。时间轴扫描 λ 从 0 至 0.10 的候选值，不代表实际测量时间。误差指标只计弱方向，两次成对扰动用于代入复算。',
    guide: '以默认观测从 λ=0 播放，先找误差下降的一段，再观察偏差增加如何使误差回升。用低噪声做第二次试验，比较最小误差出现的位置。',
    metrics: [
      ['noiseGain', '弱方向噪声增益'],
      ['bias', '弱方向无噪偏差'],
      ['reconstructionError', '两次重建均方根误差'],
    ],
  },
};

function bounded(value, minimum, maximum, fallback) {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? Math.min(maximum, Math.max(minimum, number)) : fallback;
}

function ridgePoint(sensitivity, noise, step) {
  const lambda = step * lambdaMaximum / sweepLength;
  const square = sensitivity ** 2;
  const noiseGain = sensitivity / (square + lambda);
  const unperturbed = truth[1] * square / (square + lambda);
  const bias = Math.abs(unperturbed - truth[1]);
  const change = noiseGain * noise;
  return {
    lambda,
    noiseGain,
    bias,
    reconstructionError: Math.hypot(bias, change),
    strong: truth[0] / (1 + lambda),
    minus: unperturbed - change,
    plus: unperturbed + change,
  };
}

function ridgeStability(parameters = {}, frame = 0) {
  const sensitivity = bounded(parameters.sensitivity, 0.04, 1, 0.1);
  const noise = bounded(parameters.noise, 0, 0.08, 0.03);
  const step = Math.round(bounded(frame, 0, sweepLength, 0));
  const sweep = Array.from({ length: sweepLength + 1 }, (_, i) => ridgePoint(sensitivity, noise, i));
  return { ...sweep[step], step, totalSteps: sweepLength, sensitivity, noise, truth: [...truth], sweep };
}

export const sequenceMathModels = { ridgeStability };

const ink = '#25392e';
const pine = '#335e47';
const jade = '#287355';
const copper = '#9d531f';
const plum = '#475b83';
const rule = '#909a80';
const grid = '#d5d7c6';
const viewBox = '0 0 640 312';
const estimate = { left: 62, right: 284, top: 82, bottom: 239 };
const error = { left: 352, right: 602, top: 82, bottom: 239 };
let scope = 0;

function format(value, places = 3) {
  return Number(value.toFixed(places)).toString();
}

function linear(a, b, low, high) {
  return value => low + (high - low) * (value - a) / (b - a);
}

function line(x1, y1, x2, y2, stroke = rule, extra = '') {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" ' + extra + '/>';
}

function text(x, y, content, extra = '') {
  return '<text x="' + x + '" y="' + y + '" fill="' + ink + '" font-size="13" ' + extra + '>' + content + '</text>';
}

function path(points, x, y) {
  return points.map((point, index) => (index ? 'L' : 'M') + x(point) + ' ' + y(point)).join(' ');
}

function trace(d, color, width, extra = '') {
  return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width
    + '" stroke-linecap="round" stroke-linejoin="round" ' + extra + '/>';
}

function mark(x, y, radius, fill, stroke) {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4"/>';
}

const centered = 'text-anchor="middle"';
const rightAligned = 'text-anchor="end"';

function xTicks(bounds, levels, x, precision) {
  return levels.map(value => line(x(value), bounds.top, x(value), bounds.bottom, grid)
    + text(x(value), bounds.bottom + 19, format(value, precision), centered)).join('');
}

function yTicks(bounds, levels, y) {
  return levels.map(value => line(bounds.left, y(value), bounds.right, y(value), grid)
    + text(bounds.left - 8, y(value) + 4, format(value, 2), rightAligned)).join('');
}

function legend(x, y, color, title, dash = '') {
  return line(x, y - 4, x + 15, y - 4, color, 'stroke-width="2.5" ' + dash)
    + text(x + 20, y, title, 'font-size="12"');
}

function estimatePlot(result, id) {
  const limits = [-0.1, 0, result.truth[1], result.sweep[0].minus, result.sweep[0].plus];
  const low = Math.min(...limits), high = Math.max(...limits);
  const interval = [0.2, 0.25, 0.5, 1].find(spacing => (high - low) / spacing <= 7) || 1;
  const bottom = Math.floor((low - 0.09) / interval);
  const top = Math.ceil((high + 0.09) / interval);
  const x = linear(0.90, 1.02, estimate.left, estimate.right);
  const y = linear(bottom * interval, top * interval, estimate.bottom, estimate.top);
  const scaleY = Array.from({ length: top - bottom + 1 }, (_, i) => (bottom + i) * interval);
  const points = result.sweep.slice(0, result.step + 1);
  const start = result.sweep[0];
  const progress = (key, color, dash = '') => trace(path(points, point => x(point.strong), point => y(point[key])),
    color, 2.6, dash) + points.filter((point, i) => i % 5 === 0 && i !== result.step)
    .map(point => mark(x(point.strong), y(point[key]), 2.1, color, '#fff6dd')).join('');
  const xNow = x(result.strong), yMinus = y(result.minus), yPlus = y(result.plus);
  const centeredTruthX = x(result.truth[0]), truthY = y(result.truth[1]);
  return text(estimate.left, 46, '两次重建轨迹', 'font-size="19" font-weight="700"')
    + legend(estimate.left, 66, jade, '负扰动', 'stroke-dasharray="4 3"')
    + legend(estimate.left + 79, 66, copper, '正扰动')
    + mark(estimate.left + 162, 62, 3.6, pine, '#fff6dd')
    + text(estimate.left + 173, 66, '真值', 'font-size="12"')
    + xTicks(estimate, [0.90, 0.93, 0.96, 0.99, 1.02], x, 2) + yTicks(estimate, scaleY, y)
    + line(estimate.left, estimate.bottom, estimate.right, estimate.bottom)
    + line(estimate.left, estimate.top, estimate.left, estimate.bottom)
    + line(estimate.left, truthY, centeredTruthX, truthY, pine, 'stroke-dasharray="4 4" stroke-opacity=".45"')
    + line(centeredTruthX, truthY, centeredTruthX, estimate.bottom, pine, 'stroke-dasharray="4 4" stroke-opacity=".45"')
    + progress('minus', jade, 'stroke-dasharray="4 3"') + progress('plus', copper)
    + line(xNow, yMinus, xNow, yPlus, '#638375', 'stroke-width="1.5" stroke-dasharray="2 3"')
    + mark(centeredTruthX, truthY, 4.7, pine, '#fffdf3')
    + mark(x(start.strong), y(start.minus), 3, '#f2eddb', jade)
    + mark(x(start.strong), y(start.plus), 3, '#f2eddb', copper)
    + mark(xNow, yMinus, 4.7, 'url(#' + id + '-jade)', '#236546')
    + mark(xNow, yPlus, 5, 'url(#' + id + '-brass)', '#875428')
    + text((estimate.left + estimate.right) / 2, 280, '强方向分量', centered)
    + text(22, 161, '弱方向分量', centered + ' transform="rotate(-90 22 161)"');
}

function errorPlot(result, id) {
  const peak = Math.max(...result.sweep.map(point => point.reconstructionError));
  const interval = [0.15, 0.25, 0.5, 1].find(spacing => peak / spacing <= 4) || 1;
  const top = Math.max(1, Math.ceil(peak / interval));
  const x = linear(0, lambdaMaximum, error.left, error.right);
  const y = linear(0, top * interval, error.bottom, error.top);
  const scaleY = Array.from({ length: top + 1 }, (_, i) => i * interval);
  const revealed = result.sweep.slice(0, result.step + 1);
  const functions = [
    { color: jade, value: point => point.noiseGain * result.noise, dash: 'stroke-dasharray="4 3"' },
    { color: copper, value: point => point.bias, dash: '' },
    { color: plum, value: point => point.reconstructionError, dash: '' },
  ];
  const cursor = x(result.lambda);
  const labelX = Math.min(error.right - 44, Math.max(cursor, error.left + 44));
  const curves = functions.map(({ color, value, dash }) =>
    trace(path(result.sweep, point => x(point.lambda), point => y(value(point))), color, 1.5, dash + ' stroke-opacity=".36"')
    + trace(path(revealed, point => x(point.lambda), point => y(value(point))), color, 2.6, dash)).join('');
  const markers = functions.map(({ color, value }) =>
    mark(cursor, y(value(result)), 3.8, 'url(#' + id + '-brass)', color)).join('');
  return text(error.left, 46, '弱方向误差随正则强度变化', 'font-size="19" font-weight="700"')
    + legend(error.left, 66, jade, '噪声偏移', 'stroke-dasharray="4 3"')
    + legend(error.left + 82, 66, copper, '收缩偏差')
    + legend(error.left + 164, 66, plum, '均方根误差')
    + xTicks(error, [0, .025, .05, .075, .1], x, 3) + yTicks(error, scaleY, y)
    + line(error.left, error.bottom, error.right, error.bottom)
    + line(error.left, error.top, error.left, error.bottom)
    + curves + line(cursor, error.top, cursor, error.bottom, '#916a31', 'stroke-width="1.5"')
    + markers + '<rect x="' + (labelX - 43) + '" y="263" width="86" height="19" rx="5" fill="#eadbba"/>'
    + text(labelX, 277, 'λ = ' + format(result.lambda, 4), centered + ' font-weight="650"');
}

function ridgeVisual(_parameters, result) {
  const id = 'ridge-' + ++scope;
  const accessible = '两次重建的弱方向分量分别为 ' + format(result.minus) + ' 和 ' + format(result.plus)
    + '，真实值 0.60。正则强度 ' + format(result.lambda, 4) + '，弱方向噪声增益 '
    + format(result.noiseGain) + '，收缩偏差 ' + format(result.bias)
    + '，弱方向均方根误差 ' + format(result.reconstructionError) + '。';
  const fixtures = [[22, 52], [618, 52], [22, 267], [618, 267]].map(([x, y]) =>
    mark(x, y, 3.8, 'url(#' + id + '-brass)', '#79623b') + line(x - 1.5, y, x + 1.5, y, '#6d542e')).join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="' + viewBox + '" role="img" aria-label="' + accessible + '" data-ridge-scene>'
    + '<defs><linearGradient id="' + id + '-hood" x2="1" y2="1">'
    + '<stop stop-color="#304d3f"/><stop offset=".46" stop-color="#648675"/><stop offset=".52" stop-color="#405d4d"/><stop offset="1" stop-color="#203f33"/>'
    + '</linearGradient><linearGradient id="' + id + '-paper" x1="0" y1="0" x2=".1" y2="1">'
    + '<stop stop-color="#f9f5e5"/><stop offset="1" stop-color="#eee9d7"/></linearGradient>'
    + '<radialGradient id="' + id + '-brass" cx=".28" cy=".22" r=".82"><stop stop-color="#fff0bb"/><stop offset=".53" stop-color="#d8a45e"/><stop offset="1" stop-color="#a05d28"/></radialGradient>'
    + '<radialGradient id="' + id + '-jade" cx=".3" cy=".25" r=".82"><stop stop-color="#c2e1bc"/><stop offset="1" stop-color="#2e7556"/></radialGradient></defs>'
    + '<ellipse cx="320" cy="295" rx="301" ry="9" fill="#746447" opacity=".17"/>'
    + '<rect x="10" y="12" width="620" height="282" rx="23" fill="url(#' + id + '-hood)" stroke="#344b3e" stroke-width="1.8"/>'
    + '<rect x="19" y="21" width="602" height="264" rx="16" fill="url(#' + id + '-paper)" stroke="#b1a27c" stroke-width="2"/>'
    + '<line x1="314" x2="314" y1="36" y2="273" stroke="#bfc3a9" stroke-width="1"/>'
    + estimatePlot(result, id) + errorPlot(result, id) + fixtures + '</svg>';
}

export const sequenceMathVisuals = { ridgeStability: ridgeVisual };
