import test from 'node:test';
import assert from 'node:assert/strict';
import { spectrumDefinition, spectrumVisual, windowSpectrum } from '../src/labs/bench-spectrum.js';
import { quarterWaveDefinition, quarterWaveMatch, quarterWaveVisual } from '../src/labs/bench-quarter-wave.js';

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' differs from ' + expected);
}

test('整周期矩形窗以单位幅值复原单频，直流和奈奎斯特不翻倍', () => {
  const complete = windowSpectrum({frequency:16, count:16, window:'rect'}, 100);
  assert.equal(complete.step, 8);
  assert.equal(complete.spacing, 4);
  assert.equal(complete.peakFrequency, 16);
  close(complete.peakAmplitude, 1);
  for (const bin of complete.bins) close(bin.amplitude, bin.k === 4 ? 1 : 0);
  const nonAligned = windowSpectrum({frequency:18, count:16, window:'rect'}, 100);
  const nyquist = nonAligned.input.reduce((sum, x, n) => sum + (n % 2 ? -x : x), 0);
  close(nonAligned.bins.at(-1).amplitude, Math.abs(nyquist) / 16);
  close(nonAligned.bins[0].amplitude, Math.abs(nonAligned.input.reduce((s, x) => s + x, 0)) / 16);
});

test('Hann 整周期校正与相邻频格来自三项积化和差，局部状态不提前显示读数', () => {
  const p = {frequency:16, count:16, window:'hann'};
  const item = windowSpectrum(p, 100);
  for (const bin of item.bins) close(bin.amplitude, bin.k === 4 ? 1 : [3, 5].includes(bin.k) ? .5 : 0);
  const one = windowSpectrum(p, 1);
  assert.equal(one.bins.length, 2);
  assert.equal(one.peakAmplitude, null);
  assert.equal(one.peakFrequency, null);
  assert.deepEqual(windowSpectrum(p, 5).bins, item.bins.slice(0, 6));
  const far = result => result.bins.filter(bin => bin.k < 12 || bin.k > 23)
    .reduce((sum, bin) => sum + bin.amplitude ** 2, 0);
  assert.ok(far(windowSpectrum({frequency:17.5,count:64,window:'hann'}, 100))
    < far(windowSpectrum({frequency:17.5,count:64,window:'rect'}, 100)) / 20);
});

test('中心频率端口交换阻抗，半波恢复直连，频率扫描逐点公开', () => {
  const p = {load:200, match:100, sweep:'wide'};
  const zero = quarterWaveMatch(p, 50);
  assert.equal(zero.frequency, 100);
  assert.equal(zero.powerDb, null);
  assert.equal(zero.magnitude, 0);
  assert.equal(zero.reflectedPower, 0);
  assert.equal(zero.measured.length, 51);
  const end = quarterWaveMatch(p, 200);
  assert.equal(end.frequency, 200);
  close(end.magnitude, .6);
  close(end.reflectedPower, .36);
  close(end.powerDb, 10 * Math.log10(.36));
  close(end.baseline, .36);
  assert.deepEqual(zero.measured, end.measured.slice(0, 51));
});

test('扫频全体读数由相量输入阻抗独立复算，所有被动条件保持功率有限', () => {
  for (const load of [25, 50, 100, 200]) {
    for (const match of [35, 50, 70.71, 120]) {
      const result = quarterWaveMatch({load,match,sweep:'wide'}, 150);
      for (const point of result.measured) {
        const center = point.frequency === 100;
        const tangent = center ? 0 : Math.tan(Math.PI * point.frequency / 200);
        const a = (load/match)*tangent;
        const real = center ? match**2/load : (load+match*tangent*a)/(1+a*a);
        const imaginary = center ? 0 : (match*tangent-load*a)/(1+a*a);
        const expected = ((real-50)**2 + imaginary**2)/((real+50)**2 + imaginary**2);
        assert.ok(point.power >= 0 && point.power < 1);
        close(point.power, expected);
      }
    }
  }
});

test('两组新仪器在阶段端点、无效输入和控件边界处的可视化可渲染', () => {
  const labs = [
    [spectrumDefinition, windowSpectrum, spectrumVisual,
      [{ frequency:4,count:16,window:'hann' }, { frequency:28,count:128,window:'rect' }, { frequency:NaN,count:Infinity }]],
    [quarterWaveDefinition, quarterWaveMatch, quarterWaveVisual,
      [{ load:25,match:35 }, { load:200,match:120,sweep:'wide' }, { load:50,match:50 }, { load:Infinity,match:NaN }]],
  ];
  for (const [definition, model, visual, parameters] of labs) {
    for (const p of parameters) {
      for (const step of [0, 8, model(p,0).totalSteps]) {
        const result = model(p, step);
        const markup = visual(p, result);
        assert.ok(markup.includes(definition.label));
        assert.match(markup, /role="img".+aria-label=/);
        assert.doesNotMatch(markup, /(?:NaN|Infinity|undefined)/);
      }
    }
  }
});
