const voltage = 1.2;
const totalSteps = 100;

export const deepenPhysicsDefinitions = {
  rlcSweep: {
    subject: 'physics',
    label: 'RLC 谐振扫频',
    intro: '看电流随频率怎样起峰，比较电流相对电压从超前到滞后的过程。',
    courseId: 'physics-ac-circuits',
    chapterId: 'physics-ac-circuits-series-resonance',
    instrument: true,
    frameInterval: 66,
    fields: [
      ['resistance', '总串联电阻 R', 6, 42, 1, 12, 'Ω'],
      ['inductance', '电感 L', 20, 100, 5, 40, 'mH'],
      ['capacitance', '电容 C', 22, 150, 1, 68, 'μF'],
    ],
    formula: 'Iᵣₘₛ=Vᵣₘₛ/√[R²+(2πfL−1/(2πfC))²]，f₀=1/(2π√LC)，Δf=R/(2πL)。',
    assumption: '同一有效值 1.20 V 激励理想元件，R 包含所有串联损耗并保持恒定。每一帧是一组频率下的稳态读数，播放速度仅改变浏览速度。相位取电流相对源电压的角度，正为超前、负为滞后。竖向虚线标出两个半功率点；频率轴采用对数刻度。',
    guide: '先找电流峰并核对相位是否同时过零。把电阻加倍，比较峰高和带宽，再恢复电阻并把电容加倍，比较谐振频率的变化。',
    presets: [['低损耗参考', { resistance: 12 }], ['电阻加倍', { resistance: 24 }], ['电容加倍', { resistance: 12, capacitance: 136 }]],
    metrics: [['resonantFrequency', '谐振频率', 'Hz'], ['peakCurrent', '峰值电流有效值', 'mA'], ['quality', '品质因数 Q']],
  },
};

function bounded(value, min, max, fallback) {
  const numeric = Number(value);
  return value == null || !Number.isFinite(numeric) ? fallback : Math.min(max, Math.max(min, numeric));
}

function responseAt(frequency, resistance, henry, farad) {
  const ang = 2 * Math.PI * frequency;
  const inductive = ang * henry;
  const capacitive = 1 / (ang * farad);
  const net = inductive - capacitive;
  const currentAmp = voltage / Math.hypot(resistance, net);
  return {
    current: 1000 * currentAmp,
    phase: Math.atan2(-net, resistance) * 180 / Math.PI,
    power: 1000 * currentAmp ** 2 * resistance,
  };
}

function rlcSweep(parameters = {}, frame = 0) {
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const resistance = bounded(parameters.resistance, 6, 42, 12);
  const inductance = bounded(parameters.inductance, 20, 100, 40);
  const capacitance = bounded(parameters.capacitance, 22, 150, 68);
  const henry = inductance / 1000;
  const farad = capacitance / 1e6;
  const resonantFrequency = 1 / (2 * Math.PI * Math.sqrt(henry * farad));
  const upperHalf = (resistance + Math.hypot(resistance, 2 * Math.sqrt(henry / farad))) / (4 * Math.PI * henry);
  const lowerHalf = resonantFrequency ** 2 / upperHalf;
  const bandwidth = upperHalf - lowerHalf;
  const scale = Math.max(2.35, 1.18 * upperHalf / resonantFrequency);
  const minimum = resonantFrequency / scale;
  const maximum = resonantFrequency * scale;
  const anchors = [minimum, lowerHalf, resonantFrequency, upperHalf, maximum];
  const segmentSteps = totalSteps / (anchors.length - 1);
  const segment = Math.min(anchors.length - 2, Math.floor(step / segmentSteps));
  const fraction = (step - segment * segmentSteps) / segmentSteps;
  const from = anchors[segment];
  const frequency = from * (anchors[segment + 1] / from) ** fraction;
  return { step, totalSteps, resistance, inductance, capacitance, voltage, frequency, minimum, maximum,
    resonantFrequency, lowerHalf, upperHalf, bandwidth, quality: resonantFrequency / bandwidth,
    peakCurrent: 1000 * voltage / resistance, ...responseAt(frequency, resistance, henry, farad) };
}

export const deepenPhysicsModels = { rlcSweep };

const copper = '#a3471b';
const teal = '#276b66';
const ink = '#4b3627';
const axis = '#806849';
const grid = '#d5c7ac';
let visualSerial = 0;

const number = (value, digits = 1) => Number(value.toFixed(digits)).toString().replace('-', '−');
const line = (x1, y1, x2, y2, style) =>
  '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + style + '/>';
const label = (x, y, content, style = '') => '<text x="' + x + '" y="' + y + '" ' + style + '>' + content + '</text>';
const pathMark = (d, style) => '<path d="' + d + '" ' + style + '/>';
const circle = (cx, cy, r, style) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + style + '/>';
const rect = (x, y, width, height, rx, style) =>
  '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" rx="' + rx + '" ' + style + '/>';

function materials(id) {
  const gradient = (key, colors, direction = 'x2="0" y2="1"') =>
    '<linearGradient id="' + id + key + '" ' + direction + '>' +
      colors.map(([offset, color]) => '<stop offset="' + offset + '" stop-color="' + color + '"/>').join('')
    + '</linearGradient>';
  return gradient('paper', [[0, '#fffaf0'], [1, '#efe4cf']])
    + gradient('copper', [[0, '#794323'], [.24, '#b36732'], [.47, '#ffe0a0'], [.66, '#a75b27'], [1, '#613117']])
    + gradient('bronze', [[0, '#755032'], [.3, '#b38342'], [.5, '#fff0b5'], [.7, '#b88442'], [1, '#674321']])
    + gradient('ceramic', [[0, '#edd3a6'], [.4, '#fff7e8'], [.68, '#f1c99a'], [1, '#a46c3c']])
    + gradient('shell', [[0, '#a8ac84'], [.28, '#83916a'], [.76, '#4d694e'], [1, '#314f42']])
    + gradient('wood', [[0, '#d4a96a'], [.22, '#b58a54'], [.3, '#9b683a'], [1, '#654423']])
    + gradient('fill', [[0, '#d97024'], [1, '#ede2c7']]);
}

function apparatus(result, id) {
  const connection = 'M538 69H58Q44 69 44 83V121Q44 135 58 135H622V83Q622 69 608 69H560';
  const connector = 'url(#' + id + 'copper)';
  const bronze = 'url(#' + id + 'bronze)';
  const routeX = [45, 194, 310, 455, 620];
  const board = rect(26, 122, 612, 25, 7, 'fill="url(#' + id + 'wood)" stroke="#99714b"')
    + rect(28, 120, 606, 15, 6, 'fill="#e5c897" stroke="#ae8554"');
  const wires = pathMark(connection, 'fill="none" stroke="#704a32" stroke-width="7"')
    + pathMark(connection, 'fill="none" stroke="' + connector + '" stroke-width="5"')
    + pathMark(connection, 'fill="none" stroke="#ffde9e" stroke-width="1.25" transform="translate(0 -1)"');
  const posts = routeX.map(x => rect(x - 3, 86, 6, 37, 3, 'fill="' + bronze + '" stroke="#987145"')
    + rect(x - 7, 119, 14, 5, 2, 'fill="' + bronze + '" stroke="#997043"')).join('');
  const source = rect(67, 28, 89, 84, 11, 'fill="#3b5746" stroke="#3c4d3a"')
    + rect(61, 23, 89, 84, 11, 'fill="url(#' + id + 'shell)" stroke="#3c4d3a"')
    + rect(69, 30, 73, 69, 8, 'fill="#dcd4b0" stroke="#51664d"')
    + circle(105, 53, 16, 'fill="#f9e8c5" stroke="#8b6c42" stroke-width="1.4"')
    + pathMark('M94 54Q99 43 105 53T117 53', 'fill="none" stroke="#445943" stroke-width="1.7" stroke-linecap="round"')
    + label(106, 81, '交流电源', 'text-anchor="middle" font-size="12" font-weight="700"')
    + label(106, 94, number(result.voltage, 2) + ' V 有效值', 'text-anchor="middle" font-size="10"');
  const bands = [[229, '#ad5a2b'], [239, '#6c4b32'], [249, '#ad5a2b'], [271, '#bf9447']]
    .map(([x, fill]) => rect(x, 55, 4, 26, 1, 'fill="' + fill + '" opacity=".88"')).join('');
  const resistor = rect(219, 54, 65, 28, 9, 'fill="url(#' + id + 'ceramic)" stroke="#b87f4b"')
    + bands + label(252, 101, 'R · ' + number(result.resistance) + ' Ω', 'text-anchor="middle" font-size="13"');
  const coilTurns = Array.from({ length: 8 }, (_, index) => {
    const cx = 354 + 9.5 * index;
    return '<ellipse cx="' + cx + '" cy="67" rx="6.5" ry="20" fill="none" stroke="#804320" stroke-width="6"/>'
      + '<ellipse cx="' + cx + '" cy="66" rx="6.2" ry="19.8" fill="none" stroke="' + connector + '" stroke-width="4.3"/>'
      + '<path d="M' + (cx - 5) + ' 61Q' + (cx - 2) + ' 48 ' + (cx + 1.5) + ' 48" fill="none" stroke="#ffe5a6" stroke-width="1.2"/>';
  }).join('');
  const coil = rect(345, 58, 84, 16, 7, 'fill="url(#' + id + 'bronze)" opacity=".75"')
    + coilTurns + label(388, 101, 'L · ' + number(result.inductance) + ' mH', 'text-anchor="middle" font-size="13"');
  const capacitor = rect(530, 43, 13, 51, 6, 'fill="url(#' + id + 'ceramic)" stroke="#a18a65"')
    + rect(554, 43, 13, 51, 6, 'fill="url(#' + id + 'ceramic)" stroke="#a18a65"')
    + rect(536, 44, 7, 49, 3, 'fill="url(#' + id + 'bronze)"')
    + rect(560, 44, 7, 49, 3, 'fill="url(#' + id + 'bronze)"')
    + rect(543, 58, 11, 21, 2, 'fill="#f3d18f" opacity=".68"')
    + label(549, 107, 'C · ' + number(result.capacitance) + ' μF', 'text-anchor="middle" font-size="13"');
  const responseGlow = '<ellipse cx="388" cy="67" rx="55" ry="29" fill="#f9b54e" opacity="'
    + (.08 + .22 * result.current / result.peakCurrent) + '"/>';
  return board + posts + wires + source + resistor + responseGlow + coil + capacitor;
}

function responsePlots(result, id) {
  const left = 72, right = 620;
  const upper = { top: 175, bottom: 283 };
  const lower = { top: 307, bottom: 371 };
  const logRange = Math.log(result.maximum / result.minimum);
  const x = frequency => left + Math.log(frequency / result.minimum) / logRange * (right - left);
  const yCurrent = milliamps => upper.bottom - milliamps / (result.peakCurrent * 1.13) * (upper.bottom - upper.top);
  const yPhase = degrees => lower.top + (90 - degrees) / 180 * (lower.bottom - lower.top);
  const readings = Array.from({ length: 191 }, (_, index) => {
    const frequency = result.minimum * Math.exp(logRange * index / 190);
    return {
      x: x(frequency),
      ...responseAt(frequency, result.resistance, result.inductance / 1000, result.capacitance / 1e6),
    };
  });
  const traces = {
    current: readings.map((point, index) => (index ? 'L' : 'M') + point.x.toFixed(2) + ' ' + yCurrent(point.current).toFixed(2)).join(''),
    phase: readings.map((point, index) => (index ? 'L' : 'M') + point.x.toFixed(2) + ' ' + yPhase(point.phase).toFixed(2)).join(''),
  };
  const cursor = x(result.frequency);
  const corner = Math.min(right - 1, Math.max(left + 1, cursor));
  const halfCurrent = result.peakCurrent / Math.sqrt(2);
  const horizontal = (y, style) => line(left, y, right, y, style);
  const grids = Array.from({ length: 7 }, (_, index) => {
    const area = index / 6;
    const position = left + (right - left) * area;
    const tick = result.minimum * Math.exp(logRange * area);
    return line(position, upper.top, position, upper.bottom, 'stroke="' + grid + '" opacity=".62"')
      + line(position, lower.top, position, lower.bottom, 'stroke="' + grid + '" opacity=".62"')
      + label(position, 388, number(tick), 'text-anchor="middle" font-size="11"');
  }).join('') + [0, .25, .5, .75, 1].map(ratio => {
    const value = ratio * result.peakCurrent;
    const position = yCurrent(value);
    return horizontal(position, 'stroke="' + grid + '" opacity=".72"')
      + label(left - 8, position + 4, number(value), 'text-anchor="end" font-size="11"');
  }).join('') + [90, 0, -90].map(degrees => horizontal(yPhase(degrees), 'stroke="' + grid + '"')
    + label(left - 8, yPhase(degrees) + 4, number(degrees, 0), 'text-anchor="end" font-size="11"')).join('');
  const halves = [result.lowerHalf, result.upperHalf].map(frequency => {
    const position = x(frequency);
    return line(position, upper.top, position, upper.bottom, 'stroke="#a58149" stroke-dasharray="4 4" opacity=".85"')
      + circle(position, yCurrent(halfCurrent), 3.5, 'fill="#fff6df" stroke="' + copper + '" stroke-width="1.3"');
  }).join('');
  const highlights = '<g clip-path="url(#' + id + 'sweep)">'
    + pathMark(traces.current + 'L' + right + ' ' + upper.bottom + 'H' + left + 'Z', 'fill="url(#' + id + 'fill)" opacity=".20"')
    + pathMark(traces.current, 'fill="none" stroke="' + copper + '" stroke-width="2.9" stroke-linejoin="round"')
    + pathMark(traces.phase, 'fill="none" stroke="' + teal + '" stroke-width="2.5" stroke-linejoin="round"')
    + '</g>';
  const phase = Math.abs(result.phase) < 0.05 ? '0' : (result.phase > 0 ? '+' : '') + number(result.phase);
  return '<defs><clipPath id="' + id + 'sweep">'
    + rect(left, upper.top, Math.max(0, corner - left), lower.bottom - upper.top, 0, '') + '</clipPath></defs>'
    + rect(left, upper.top, right - left, upper.bottom - upper.top, 3, 'fill="#fffaf0" opacity=".7"')
    + rect(left, lower.top, right - left, lower.bottom - lower.top, 3, 'fill="#fffaf0" opacity=".7"')
    + grids
    + horizontal(upper.bottom, 'stroke="' + axis + '"')
    + horizontal(lower.bottom, 'stroke="' + axis + '"')
    + label(left - 40, 167, '电流 / mA', 'font-size="12" font-weight="700"')
    + label(left - 40, 297, '相位 / °', 'font-size="12" font-weight="700"')
    + label(350, 404, '频率 / Hz（对数刻度）', 'text-anchor="middle" font-size="12"')
    + pathMark(traces.current, 'fill="none" stroke="' + copper + '" stroke-width="1.5" opacity=".36"')
    + pathMark(traces.phase, 'fill="none" stroke="' + teal + '" stroke-width="1.5" opacity=".36"')
    + highlights
    + horizontal(yCurrent(halfCurrent), 'stroke="#a58149" stroke-dasharray="4 4" opacity=".85"')
    + halves
    + line(cursor, upper.top, cursor, lower.bottom, 'stroke="#be8030" stroke-width="1.3"')
    + circle(cursor, yCurrent(result.current), 8, 'fill="#edac4c" opacity=".32"')
    + circle(cursor, yCurrent(result.current), 4.9, 'fill="#ffebb4" stroke="' + copper + '" stroke-width="1.6"')
    + circle(cursor, yPhase(result.phase), 4.5, 'fill="#e2f1df" stroke="' + teal + '" stroke-width="1.5"')
    + label(620, 164, number(result.frequency) + ' Hz　·　' + number(result.current) + ' mA　·　' + phase + '°',
      'text-anchor="end" fill="' + copper + '" font-size="13" font-weight="700"');
}

function rlcVisual(_parameters, result) {
  const id = 'rlc-' + (++visualSerial) + '-';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 660 413" role="img" aria-label="串联 RLC 扫频，当前 '
    + number(result.frequency) + ' Hz，电流有效值 ' + number(result.current) + ' mA，电流相对电压 '
    + number(result.phase) + '°。谐振频率 ' + number(result.resonantFrequency) + ' Hz，半功率带宽 '
    + number(result.bandwidth) + ' Hz。">'
    + '<defs>' + materials(id) + '</defs>'
    + rect(0, 0, 660, 413, 12, 'fill="url(#' + id + 'paper)"')
    + '<g fill="' + ink + '">' + apparatus(result, id) + responsePlots(result, id) + '</g></svg>';
}

export const deepenPhysicsVisuals = { rlcSweep: rlcVisual };
