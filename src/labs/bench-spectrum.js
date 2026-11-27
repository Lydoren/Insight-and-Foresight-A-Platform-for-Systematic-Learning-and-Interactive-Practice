import { benchScene, benchText } from './bench-scene.js';

const samplingRate = 64;
const windows = [['rect', '矩形窗'], ['hann', '汉宁窗（Hann）']];
const green = '#285d43';
const gold = '#ad6d27';
const grid = '#d8d3c6';
const number = value => Number(value.toFixed(4)).toString();

export const spectrumDefinition = {
  subject: 'math',
  label: '频谱泄漏与窗函数',
  courseId: 'math-fourier',
  chapterId: 'math-fourier-harmonic-acceptance-case',
  instrument: true,
  intro: '逐格计算采样信号的幅谱，对照整周期、半周期偏移和两种窗。',
  fields: [['frequency', '信号频率', 4, 28, .5, 17.5, 'Hz'], ['count', '样本数', 16, 128, 16, 64, '个']],
  select: ['window', '窗函数', windows, 'hann'],
  presets: [
    ['整周期', {frequency: 16, count: 64}],
    ['半周期偏移', {frequency: 17.5, count: 64}],
  ],
  metrics: [['spacing', '频格间距', 'Hz'], ['peakFrequency', '当前最大峰所在频格', 'Hz'],
    ['peakAmplitude', '当前峰的单边幅值', '']],
  frameInterval: 135,
  formula: 'X[k]=Σₙwₙxₙe⁻²πⁱᵏⁿ⁄ᴺ。内部正频格的单边幅值为 2|X[k]|/Σwₙ，直流与奈奎斯特频格不乘二。',
  assumption: '实验使用单位余弦及固定 64 Hz 等间隔采样。记录时长由样本数决定。周期 Hann 窗经权重和校正。本步的谱峰只来自已计算频格。',
  guide: '先看 16 Hz 的矩形窗，再把频率改为 17.5 Hz。比较两种窗对邻频与较远频格的影响，检查谱峰的位置是否等于原信号频率。',
};

function projection(input, weights, k, sumWeights) {
  const length = input.length;
  let re = 0;
  let im = 0;
  for (let n = 0; n < length; n++) {
    const phase = 2 * Math.PI * k * n / length;
    const value = weights[n] * input[n];
    re += value * Math.cos(phase);
    im -= value * Math.sin(phase);
  }
  const scale = k === 0 || k === length / 2 ? 1 : 2;
  const amplitude = scale * Math.hypot(re, im) / sumWeights;
  return amplitude > 1e-12 ? amplitude : 0;
}

export function windowSpectrum(parameters = {}, frame = 0) {
  const frequency = Number.isFinite(parameters.frequency)
    ? Math.max(4, Math.min(28, parameters.frequency)) : 17.5;
  const count = Number.isFinite(parameters.count)
    ? 16 * Math.max(1, Math.min(8, Math.round(parameters.count / 16))) : 64;
  const window = parameters.window === 'rect' ? 'rect' : 'hann';
  const spacing = samplingRate / count;
  const totalSteps = count / 2;
  const step = Number.isFinite(frame) ? Math.max(0, Math.min(totalSteps, Math.round(frame))) : 0;
  const input = Array.from({ length: count }, (_, n) => Math.cos(2 * Math.PI * frequency * n / samplingRate));
  const weights = input.map((_, n) => window === 'rect' ? 1 : Math.sin(Math.PI * n / count) ** 2);
  const sumWeights = weights.reduce((sum, value) => sum + value, 0);
  const bins = Array.from({ length: step + 1 }, (_, k) => ({
    k, frequency: k * spacing, amplitude: projection(input, weights, k, sumWeights),
  }));
  const peak = bins.reduce((best, bin) => bin.amplitude > (best?.amplitude ?? 0) ? bin : best, null);
  const current = bins.at(-1);
  const aligned = Number.isInteger(frequency / spacing);
  const checks = step === totalSteps ? [{
    label: '窗权重总和', actual: sumWeights, expected: window === 'rect' ? count : count / 2,
    pass: Math.abs(sumWeights - (window === 'rect' ? count : count / 2)) < 1e-10,
  }] : [];
  if (step === totalSteps && window === 'rect' && aligned) {
    checks.push({ label: '整周期单边幅值', actual: peak?.amplitude, expected: 1,
      pass: Math.abs(peak?.amplitude - 1) < 1e-10 });
  }
  const frameText = '频格 ' + current.k + '（' + number(current.frequency) + ' Hz）的幅值为 ' + number(current.amplitude) + '。';
  const explanation = step < totalSteps ? frameText + '继续计算更高频格。'
    : frameText + (aligned ? '记录覆盖整周期。' : '记录未覆盖整周期，比较峰宽与远处泄漏。');
  return {
    frequency, count, window, spacing, step, totalSteps, input, weights, sumWeights, bins,
    peakFrequency: peak?.frequency ?? null, peakAmplitude: peak?.amplitude ?? null, checks, explanation,
  };
}

function line(x1, y1, x2, y2, stroke, width = 1) {
  return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
}

function dot(x, y, size, fill) {
  return '<circle cx="' + x + '" cy="' + y + '" r="' + size + '" fill="' + fill + '"/>';
}

export function spectrumVisual(_parameters, result) {
  const left = 374;
  const right = 746;
  const sampleY = value => 130 - value * 60;
  const spectrumY = value => 392 - value * 114;
  const X = fraction => left + fraction * (right - left);
  const label = (x, y, value, attr = '') => benchText(x, y, value, 'font-size="15" ' + attr);
  const axes = [1, .5, 0, -.5, -1].map(value =>
    line(left, sampleY(value), right, sampleY(value), value === 0 ? green : grid)
    + label(left - 10, sampleY(value) + 5, number(value), 'text-anchor="end"')).join('')
    + [1, .75, .5, .25, 0].map(value =>
      line(left, spectrumY(value), right, spectrumY(value), value === 0 ? green : grid)
      + label(left - 10, spectrumY(value) + 5, number(value), 'text-anchor="end"')).join('')
    + [0, .25, .5, .75, 1].map(p => {
      const index = Math.round(p * (result.count - 1));
      const sampleX = X(index / (result.count - 1));
      return line(sampleX, sampleY(1), sampleX, sampleY(-1), grid)
        + line(X(p), spectrumY(1), X(p), spectrumY(0), grid)
        + label(sampleX, sampleY(-1) + 22, index, 'text-anchor="middle"')
        + label(X(p), spectrumY(0) + 22, number(p * samplingRate / 2), 'text-anchor="middle"');
    }).join('');
  const samples = result.input.map((value, n) => {
    const p = X(n / (result.count - 1));
    return line(p, sampleY(0), p, sampleY(value), green, .8)
      + dot(p, sampleY(value), result.count > 64 ? 1.7 : 2.6, green);
  }).join('');
  const spectrum = result.bins.map(bin => {
    const p = X(bin.frequency / (samplingRate / 2));
    const active = bin.k === result.step && result.step < result.totalSteps;
    return line(p, spectrumY(0), p, spectrumY(bin.amplitude), active ? gold : green, active ? 2.5 : 1.6)
      + dot(p, spectrumY(bin.amplitude), active ? 5.5 : 3.1, active ? gold : green);
  }).join('');
  const drawing = benchText(left, 47, '离散采样序列 x[n]', 'font-size="18" font-weight="650"')
    + benchText(left, 254, '单边幅值谱', 'font-size="18" font-weight="650"')
    + axes + samples + spectrum
    + label(right, sampleY(-1) + 43, '样本编号 n', 'text-anchor="end"')
    + label(right, spectrumY(0) + 45, '频率 / Hz', 'text-anchor="end"');
  return benchScene('windowSpectrum', {
    label: spectrumDefinition.label + '。' + result.explanation,
    kicker: '输入信号频率',
    value: number(result.frequency), unit: 'Hz', detail: result.count + ' 个样本',
    drawing,
  });
}
