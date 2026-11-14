const firstAmplitude = 0.30;
const totalSteps = 80;

export const nextPhysicsDefinitions = {
  acousticBeats: {
    subject: 'physics',
    label: '双音叠加与拍频',
    intro: '让两支音叉同时发声，沿时间游标观察合成声压和包络。',
    courseId: 'physics-signal-measurement',
    chapterId: 'physics-signal-measurement-beat-envelope',
    instrument: true,
    frameInterval: 70,
    presets: [['同频无拍', { firstFrequency: 220, secondFrequency: 220 }], ['等幅拍频', { firstFrequency: 220, secondFrequency: 224, amplitude: 0.30 }]],
    fields: [
      ['firstFrequency', '音叉一频率', 210, 230, 1, 220, 'Hz'],
      ['secondFrequency', '音叉二频率', 210, 230, 1, 224, 'Hz'],
      ['amplitude', '音叉二峰值声压', 0.05, 0.45, 0.05, 0.20, 'Pa'],
      ['duration', '观察窗口', 0.10, 2.00, 0.05, 1.00, 's'],
    ],
    formula: 'p(t)=A₁ cos(2πf₁t)+A₂ cos(2πf₂t)，f拍=|f₂−f₁|，T拍=1/f拍。',
    assumption: '两路纯音在同一理想测点线性叠加，初相位为零。音叉一在测点的峰值固定为 0.30 Pa。无反射、失真与背景噪声。两频率相同时包络恒定，拍周期用横线表示。局部合成波放大显示游标附近不超过 20 ms 的真实波形。',
    guide: '先用游标量出相邻包络峰的间隔，再把音叉二的峰值调到 0.30 Pa，比较谷底。缩短观察窗口，看看还能否读出完整起伏。',
    metrics: [['beatFrequency', '拍频', 'Hz'], ['beatPeriod', '拍周期', 's'], ['binSpacing', '频点间隔 1/T', 'Hz']],
  },
};

const number = value => Number(value.toFixed(3)).toString().replace('-', '−');

function bounded(value, minimum, maximum, fallback) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(maximum, Math.max(minimum, numeric)) : fallback;
}

function pressureAt(state, time) {
  return firstAmplitude * Math.cos(2 * Math.PI * state.firstFrequency * time)
    + state.amplitude * Math.cos(2 * Math.PI * state.secondFrequency * time);
}

function envelopeAt(state, time) {
  const relativePhase = 2 * Math.PI * state.beatFrequency * time;
  return Math.sqrt(Math.max(0, firstAmplitude ** 2 + state.amplitude ** 2
    + 2 * firstAmplitude * state.amplitude * Math.cos(relativePhase)));
}

function acousticBeats(parameters = {}, frame = 0) {
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const firstFrequency = bounded(parameters.firstFrequency, 210, 230, 220);
  const secondFrequency = bounded(parameters.secondFrequency, 210, 230, 224);
  const amplitude = bounded(parameters.amplitude, 0.05, 0.45, 0.20);
  const duration = bounded(parameters.duration, 0.10, 2.00, 1.00);
  const beatFrequency = Math.abs(secondFrequency - firstFrequency);
  const time = duration * step / totalSteps;
  const state = {
    step, totalSteps, firstFrequency, secondFrequency, amplitude, duration, time,
    beatFrequency, beatPeriod: beatFrequency === 0 ? null : 1 / beatFrequency,
    binSpacing: 1 / duration,
  };
  return { ...state, pressure: pressureAt(state, time), envelope: envelopeAt(state, time) };
}

export const nextPhysicsModels = { acousticBeats };

const ink = '#473728';
const copper = '#a74823';
const green = '#346347';

const materials = [
  ['ac-paper', '#fffdf5', '#ece0ca'],
  ['ac-wood', '#c18b54', '#59391f'],
  ['ac-plaque', '#fff1bd', '#bd8841'],
  ['ac-shade', '#b98d5e', '#856647'],
].map(([id, first, last]) => '<linearGradient id="' + id + '" x1="0" y1="0" x2="0.2" y2="1" gradientUnits="objectBoundingBox">'
  + '<stop stop-color="' + first + '"/><stop offset="1" stop-color="' + last + '"/></linearGradient>').join('')
  + '<linearGradient id="ac-brass"><stop stop-color="#5f421e"/><stop offset=".28" stop-color="#b88849"/>'
  + '<stop offset=".52" stop-color="#fff0a9"/><stop offset=".71" stop-color="#c39d59"/>'
  + '<stop offset="1" stop-color="#765023"/></linearGradient>';

function line(x1, y1, x2, y2, style) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" ' + style + '/>';
}

function label(x, y, value, options = '') {
  return '<text x="' + x + '" y="' + y + '" ' + options + '>' + value + '</text>';
}

function tuningFork(x, y, index, frequency, amplitude, time) {
  // The measured phase sets the tine displacement. This is a slow playback of sampled states.
  const shift = 2.9 * amplitude / 0.45 * Math.cos(2 * Math.PI * frequency * time);
  const fork = 'M' + (25 - shift).toFixed(2) + ' 10 Q25 41 25 124 C25 158 67 158 67 124 Q67 41 ' + (67 + shift).toFixed(2) + ' 10';
  const light = 'M' + (24 - shift).toFixed(2) + ' 13 Q24 41 24 123 C24 154 66 154 66 123 Q66 41 ' + (66 + shift).toFixed(2) + ' 13';
  return '<g transform="translate(' + x + ' ' + y + ')" aria-hidden="true">'
    + '<ellipse cx="45" cy="244" rx="48" ry="8" fill="#725135" opacity=".18"/>'
    + '<path d="M2 199 15 186h64l11 13v46H2Z" fill="url(#ac-wood)" stroke="#745333"/>'
    + '<path d="M2 199 15 186h64l11 13Z" fill="#d7b17e" stroke="#926239"/>'
    + '<path d="M4 208c16-6 31 5 51 0s25-4 33-2m-84 22c17-5 36 6 52 1s25-4 32-2m-84 13c22-5 46 5 84-1"'
    + ' stroke="#f2c484" stroke-opacity=".34" stroke-width="1.4" fill="none"/>'
    + '<ellipse cx="46" cy="188" rx="19" ry="6" fill="#75522d"/>'
    + '<rect x="31" y="180" width="30" height="8" rx="3" fill="url(#ac-brass)"/>'
    + '<rect x="38" y="169" width="16" height="13" rx="4" fill="url(#ac-brass)"/>'
    + '<rect x="41" y="146" width="10" height="26" rx="4" fill="url(#ac-brass)"/>'
    + '<path d="' + fork + '" fill="none" stroke="#765023" stroke-width="11" stroke-linecap="round"/>'
    + '<path d="' + fork + '" fill="none" stroke="url(#ac-brass)" stroke-width="8.4" stroke-linecap="round"/>'
    + '<path d="' + light + '" fill="none" stroke="#fff5c6" stroke-width="1.3" opacity=".8" stroke-linecap="round"/>'
    + '<rect x="12" y="205" width="67" height="34" rx="3" fill="url(#ac-plaque)" stroke="#745333"/>'
    + '<circle cx="16" cy="210" r="1.2" fill="#674628"/><circle cx="75" cy="234" r="1.2" fill="#674628"/>'
    + label(45, 219, '音叉 ' + index, 'text-anchor="middle" font-size="12" font-weight="600"')
    + label(45, 233, number(frequency) + ' Hz', 'text-anchor="middle" font-size="12"') + '</g>';
}

const bounds = { left: 254, right: 614, top: 51, bottom: 207 };

function tracePath(count, x, sample, y) {
  return Array.from({ length: count + 1 }, (_, i) =>
    (i ? 'L' : 'M') + x(i / count).toFixed(2) + ' ' + y(sample(i / count)).toFixed(2)).join('');
}

function fullTrace(result, x, y) {
  // Give every column the actual extrema observed there so subpixel cycles cannot become a false slow wave.
  const columns = bounds.right - bounds.left;
  const samples = Math.max(4, Math.ceil(result.duration * Math.max(result.firstFrequency, result.secondFrequency) * 12 / columns));
  return Array.from({ length: columns }, (_, column) => {
    let low = Infinity;
    let high = -Infinity;
    for (let sample = 0; sample <= samples; sample += 1) {
      const time = result.duration * (column + sample / samples) / columns;
      const pressure = pressureAt(result, time);
      low = Math.min(low, pressure);
      high = Math.max(high, pressure);
    }
    const position = x((column + 0.5) / columns);
    return 'M' + position.toFixed(2) + ' ' + y(high).toFixed(2) + 'V' + y(low).toFixed(2);
  }).join('');
}

function acousticVisual(_parameters, result) {
  const { left, right, top, bottom } = bounds;
  const x = ratio => left + (right - left) * ratio;
  const y = pressure => (top + bottom) / 2 - pressure * (bottom - top) / 1.6;
  const upperEnvelope = tracePath(360, x, ratio => envelopeAt(result, ratio * result.duration), y);
  const lowerEnvelope = tracePath(360, x, ratio => -envelopeAt(result, ratio * result.duration), y);
  const waveform = fullTrace(result, x, y);
  const grid = Array.from({ length: 6 }, (_, i) => {
    const position = x(i / 5);
    return line(position, top, position, bottom, 'stroke="#ded2bb"')
      + label(position, 226, number(result.duration * i / 5), 'text-anchor="middle" font-size="13"');
  }).join('') + [-0.8, -0.4, 0, 0.4, 0.8].map(value =>
    line(left, y(value), right, y(value), 'stroke="' + (value === 0 ? '#a88b6e' : '#ded2bb') + '"')
    + label(left - 8, y(value) + 4, number(value), 'text-anchor="end" font-size="13"')).join('');
  const cursorX = x(result.time / result.duration);
  const cursorLabelX = Math.max(left + 36, Math.min(right - 36, cursorX));
  const zoomDuration = Math.min(result.duration, 0.02);
  const zoomStart = Math.min(result.duration - zoomDuration, Math.max(0, result.time - zoomDuration / 2));
  const zoomCursor = x((result.time - zoomStart) / zoomDuration);
  const zoomY = pressure => 297 - 22 * pressure / 0.8;
  const zoomTrace = tracePath(240, x, ratio => pressureAt(result, zoomStart + ratio * zoomDuration), zoomY);
  const cursorPressure = y(result.pressure);

  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 340" role="img" aria-label="双音叠加与拍频。'
    + '音叉一 ' + number(result.firstFrequency) + ' Hz，音叉二 ' + number(result.secondFrequency) + ' Hz。'
    + '当前时间 ' + number(result.time) + ' 秒，拍频 ' + number(result.beatFrequency) + ' Hz">'
    + '<defs>' + materials + '</defs><rect width="640" height="340" rx="10" fill="url(#ac-paper)"/>'
    + '<g fill="' + ink + '">'
    + '<ellipse cx="109" cy="288" rx="103" ry="13" fill="url(#ac-shade)" opacity=".12"/>'
    + tuningFork(12, 51, 1, result.firstFrequency, firstAmplitude, result.time)
    + tuningFork(108, 51, 2, result.secondFrequency, result.amplitude, result.time)
    + label(107, 318, '测点峰值 ' + number(firstAmplitude) + ' / ' + number(result.amplitude) + ' Pa', 'text-anchor="middle" font-size="13"')
    + label(218, 40, '声压 / Pa', 'font-size="13"')
    + line(362, 29, 387, 29, 'stroke="' + copper + '" stroke-width="2.4"')
    + label(394, 33, '合成声压', 'font-size="13"')
    + line(484, 29, 511, 29, 'stroke="' + green + '" stroke-width="2" stroke-dasharray="5 3"')
    + label(518, 33, '包络', 'font-size="13"')
    + '<rect x="' + left + '" y="' + top + '" width="' + (right - left) + '" height="' + (bottom - top) + '" fill="#fffdf5" opacity=".58"/>'
    + grid + line(left, top, left, bottom, 'stroke="#6b5642"') + line(left, bottom, right, bottom, 'stroke="#6b5642"')
    + '<path d="' + waveform + '" fill="none" stroke="' + copper + '" stroke-width=".78" opacity=".50"/>'
    + '<path d="' + upperEnvelope + lowerEnvelope + '" fill="none" stroke="' + green + '" stroke-width="1.85" stroke-dasharray="6 3"/>'
    + line(cursorX, top, cursorX, bottom, 'stroke="#874616" stroke-width="1.8"')
    + '<circle cx="' + cursorX + '" cy="' + cursorPressure + '" r="4.6" fill="#c9642b" stroke="#fff8e4" stroke-width="1.5"/>'
    + '<rect x="' + (cursorLabelX - 35) + '" y="54" width="70" height="19" rx="4" fill="#774623"/>'
    + label(cursorLabelX, 68, result.time.toFixed(2) + ' s', 'text-anchor="middle" fill="#fff9ea" font-size="12" font-weight="700"')
    + label((left + right) / 2, 247, '时间 / s', 'text-anchor="middle" font-size="13"')
    + label(left, 267, '局部合成波', 'font-size="13" font-weight="700"')
    + label(right, 267, number(zoomStart * 1000) + '–' + number((zoomStart + zoomDuration) * 1000) + ' ms', 'text-anchor="end" font-size="12"')
    + '<rect x="' + left + '" y="276" width="' + (right - left) + '" height="43" rx="3" fill="#fffdf5" opacity=".65"/>'
    + line(left, zoomY(0), right, zoomY(0), 'stroke="#d8c8a9"')
    + '<path d="' + zoomTrace + '" fill="none" stroke="' + copper + '" stroke-width="1.6"/>'
    + line(zoomCursor, 276, zoomCursor, 319, 'stroke="#874616" opacity=".64"')
    + '</g></svg>';
}

export const nextPhysicsVisuals = { acousticBeats: acousticVisual };
