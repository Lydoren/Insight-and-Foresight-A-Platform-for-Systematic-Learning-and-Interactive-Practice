const rodLength = 0.2;
const rodIntervals = 20;
const deltaX = rodLength / rodIntervals;
const centralNode = rodIntervals / 2;
const initialPulse = 60;
const boltzmannEV = 8.617333262e-5;
const bandCurvature = 0.4;

export const physicsExpansionDefinitions = {
  heatDiffusion: {
    presets: [['两端同温', { left: 20, right: 20 }], ['右端升温', { left: 20, right: 45 }]],
    subject: 'physics',
    label: '一维热扩散',
    courseId: 'physics-continuum',
    chapterId: 'physics-continuum-finite-difference',
    intro: '让局部热斑在试条中扩散，逐步核对中心温度与固定边界。',
    fields: [
      ['diffusivity', '热扩散率', 2, 20, 1, 10, '×10⁻⁶ m²/s'],
      ['ratio', '扩散数 r', 0.1, 0.5, 0.05, 0.4, ''],
      ['left', '左端恒温', 10, 60, 5, 20, '℃'],
      ['right', '右端恒温', 10, 60, 5, 20, '℃'],
    ],
    formula: 'Tᵢⁿ⁺¹=(1−2r)Tᵢⁿ+r(Tᵢ₋₁ⁿ+Tᵢ₊₁ⁿ)，Δt=rΔx²/α。',
    assumption: '均匀无源试条长 20 cm，网格间距 1 cm。初始温度为两端温度的线性连接加中心三角热斑，最高额外温升 60 ℃。两端由恒温热库固定，试条本身可向热库传热。扩散数限制在 0.1 至 0.5，每帧为一个实际计算时间步。',
    guide: '先手算默认参数下中心的第一步温度。固定扩散数而提高扩散率时，每一步的物理时间和中心温度各怎样变化？再改变一个端点，比较当前曲线与稳态线。',
    metrics: [
      ['center', '中心温度', '℃'],
      ['mean', '节点平均温度', '℃'],
      ['maxGradient', '最大相邻温差梯度', 'K/m'],
      ['time', '已演化时间', 's'],
    ],
  },
  bandDispersion: {
    presets: [['低温小带隙', { temperature: 200, gap: 0.3 }], ['高温同带隙', { temperature: 600, gap: 0.3 }]],
    subject: 'physics',
    label: '能带与载流子',
    courseId: 'physics-electronic-materials',
    chapterId: 'physics-electronic-materials-fermi-occupation',
    intro: '沿一维波矢扫描两条能带，比较带隙、温度与单个能态的占据概率。',
    fields: [
      ['gap', '带隙', 0.2, 1.6, 0.05, 0.6, 'eV'],
      ['temperature', '温度', 200, 600, 25, 350, 'K'],
    ],
    formula: 'E±(ka)=±{E_g/2+(0.40 eV)[1−cos(ka)]}；f(E)=1/[1+exp((E−E_F)/(k_BT))]。',
    assumption: '对称的一维教学能带，E_F 固定在带隙中央。导带态电子概率为 f(E₊)，价带态空穴概率为 1−f(E₋)。能带参数不随温度改变，未计算态密度或掺杂，播放只扫描无量纲波矢 ka。',
    guide: '先把进度定位到中心 ka=0。固定带隙并升温，再固定温度并缩小带隙，比较占据概率的数量级。为什么概率相等在这里依赖于对称能带与居中的费米能级？',
    metrics: [
      ['gap', '带隙', 'eV'],
      ['electronLog10', '导带电子概率 log₁₀'],
      ['holeLog10', '价带空穴概率 log₁₀'],
    ],
  },
};

function parameter(value, minimum, maximum, fallback) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.min(maximum, Math.max(minimum, numeric)) : fallback;
}

function heatDiffusion(params = {}, frame = 0) {
  const totalSteps = 90;
  const step = Math.round(parameter(frame, 0, totalSteps, 0));
  const diffusivity = parameter(params.diffusivity, 2, 20, 10) * 1e-6;
  const ratio = parameter(params.ratio, 0.1, 0.5, 0.4);
  const left = parameter(params.left, 10, 60, 20);
  const right = parameter(params.right, 10, 60, 20);
  const deltaTime = ratio * deltaX ** 2 / diffusivity;

  const steady = Array.from({ length: rodIntervals + 1 }, (_, index) =>
    left + (right - left) * index / rodIntervals);
  const initial = steady.map((temperature, index) =>
    temperature + initialPulse * Math.max(0, 1 - Math.abs(index - centralNode) / 4));
  let profile = initial.slice();

  for (let iteration = 0; iteration < step; iteration += 1) {
    const next = profile.map((temperature, index) => {
      if (index === 0) return left;
      if (index === rodIntervals) return right;
      return (1 - 2 * ratio) * temperature + ratio * (profile[index - 1] + profile[index + 1]);
    });
    profile = next;
  }

  const gradients = profile.slice(1).map((temperature, index) =>
    Math.abs(temperature - profile[index]) / deltaX);
  return {
    step, totalSteps, ratio, diffusivity, deltaTime, initial, profile, steady,
    time: step * deltaTime,
    center: profile[centralNode],
    mean: profile.reduce((sum, temperature) => sum + temperature, 0) / profile.length,
    maxGradient: Math.max(...gradients),
  };
}

function conductionEnergy(waveNumber, gap) {
  return gap / 2 + bandCurvature * (1 - Math.cos(waveNumber));
}

function bandDispersion(params = {}, frame = 0) {
  const totalSteps = 80;
  const step = Math.round(parameter(frame, 0, totalSteps, 0));
  const gap = parameter(params.gap, 0.2, 1.6, 0.6);
  const temperature = parameter(params.temperature, 200, 600, 350);
  const waveNumber = Math.PI * (2 * step / totalSteps - 1);
  const conduction = conductionEnergy(waveNumber, gap);
  const valence = -conduction;
  const electronProbability = 1 / (1 + Math.exp(conduction / (boltzmannEV * temperature)));
  // Evaluate 1−f(E₋) by symmetry to avoid subtracting two nearly equal numbers.
  const holeProbability = electronProbability;
  return {
    step, totalSteps, gap, temperature, waveNumber, conduction, valence,
    electronProbability, holeProbability,
    electronLog10: Math.log10(electronProbability),
    holeLog10: Math.log10(holeProbability),
  };
}

export const physicsExpansionModels = { heatDiffusion, bandDispersion };

const number = (value, digits = 2) => Number(value.toFixed(digits));
const text = (x, y, content, attributes = '') =>
  '<text x="' + x + '" y="' + y + '" ' + attributes + '>' + content + '</text>';
const line = (x, y, x2, y2, attributes = '') =>
  '<line x1="' + x + '" y1="' + y + '" x2="' + x2 + '" y2="' + y2 + '" ' + attributes + '/>';
const marker = (x, y, radius, attributes = '') =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + radius + '" ' + attributes + '/>';

function diagram(label, content, caption) {
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 320" role="img" aria-label="' + label
    + '"><title>' + label + '</title><g font-family="NotoSC, sans-serif" font-size="17" fill="#303d35">'
    + content + '</g></svg><p class="advanced-caption">' + caption + '</p>';
}

function heatPlot(_params, result) {
  const x = index => 76 + 536 * index / rodIntervals;
  const y = temperature => 258 - 207 * temperature / 140;
  const grid = [0, 35, 70, 105, 140].map(temperature =>
    line(x(0), y(temperature), x(rodIntervals), y(temperature), 'stroke="#e1d7c5" stroke-dasharray="3 5"')
    + text(67, y(temperature) + 6, temperature, 'text-anchor="end"')).join('');
  const ticks = [0, 5, 10, 15, 20].map(position =>
    line(x(position), 258, x(position), 264, 'stroke="#637064"')
    + text(x(position), 283, position, 'text-anchor="middle"')).join('');
  const path = (profile, style) => '<polyline points="'
    + profile.map((temperature, index) => x(index) + ',' + number(y(temperature))).join(' ')
    + '" fill="none" stroke-linejoin="round" ' + style + '/>';
  const points = result.profile.map((temperature, index) => marker(
    x(index), number(y(temperature)), index === 0 || index === rodIntervals ? 4.8 : 3.3,
    index === 0 || index === rodIntervals
      ? 'fill="#3d687b" stroke="#ffffff" stroke-width="1.3"'
      : 'fill="#fff8ec" stroke="#ad4e1f" stroke-width="1.6"',
  )).join('');
  const legend = [
    line(76, 24, 101, 24, 'stroke="#ad4e1f" stroke-width="2.6"'),
    marker(88, 24, 3, 'fill="#fff8ec" stroke="#ad4e1f"'),
    text(107, 30, '当前温度'),
    line(240, 24, 265, 24, 'stroke="#b97528" stroke-width="2" stroke-dasharray="4 4"'),
    text(272, 30, '初始温度'),
    line(405, 24, 430, 24, 'stroke="#58766f" stroke-width="2" stroke-dasharray="7 4"'),
    text(437, 30, '稳态线'),
  ].join('');
  const content = legend + grid + ticks
    + line(x(0), 51, x(0), 258, 'stroke="#637064"')
    + line(x(0), 258, x(rodIntervals), 258, 'stroke="#637064"')
    + text(20, 155, '温度 (℃)', 'text-anchor="middle" transform="rotate(-90 20 155)"')
    + text(344, 309, '位置 (cm)', 'text-anchor="middle"')
    + path(result.steady, 'stroke="#58766f" stroke-width="1.8" stroke-dasharray="7 4"')
    + path(result.initial, 'stroke="#b97528" stroke-width="2.1" stroke-dasharray="4 4"')
    + path(result.profile, 'stroke="#ad4e1f" stroke-width="2.8"') + points;
  return diagram(
    '一维热扩散温度曲线，中心 ' + number(result.center) + ' 摄氏度，已演化 ' + number(result.time) + ' 秒',
    content,
    '两端蓝色节点固定。第 ' + result.step + ' 步 · 每步 '
      + number(result.deltaTime) + ' s · 扩散数 r=' + number(result.ratio),
  );
}

function bandsPlot(_params, result) {
  const x = waveNumber => 76 + 536 * (waveNumber + Math.PI) / (2 * Math.PI);
  const y = energy => 258 - 207 * (energy + 1.8) / 3.6;
  const grid = [-1.5, -1, -0.5, 0, 0.5, 1, 1.5].map(energy =>
    line(76, y(energy), 612, y(energy), 'stroke="#e1d7c5" stroke-dasharray="3 5"')
    + text(67, y(energy) + 6, energy, 'text-anchor="end"')).join('');
  const ticks = [
    [-Math.PI, '−π'], [-Math.PI / 2, '−π/2'], [0, '0'], [Math.PI / 2, 'π/2'], [Math.PI, 'π'],
  ].map(([waveNumber, label]) =>
    line(x(waveNumber), 258, x(waveNumber), 264, 'stroke="#637064"')
    + text(x(waveNumber), 283, label, 'text-anchor="middle"')).join('');
  const waveNumbers = Array.from({ length: 81 }, (_, index) => Math.PI * (index / 40 - 1));
  const curve = (sign, stroke) => '<polyline points="' + waveNumbers.map(waveNumber =>
    number(x(waveNumber)) + ',' + number(y(sign * conductionEnergy(waveNumber, result.gap)))).join(' ')
    + '" fill="none" stroke="' + stroke + '" stroke-width="2.8"/>';
  const scanX = number(x(result.waveNumber));
  const upperY = number(y(result.conduction));
  const lowerY = number(y(result.valence));
  const gapY = y(result.gap / 2);
  const gapBottom = y(-result.gap / 2);
  const legend = line(76, 24, 101, 24, 'stroke="#ad4e1f" stroke-width="2.6"')
    + text(108, 30, '导带')
    + line(196, 24, 221, 24, 'stroke="#28654c" stroke-width="2.6"')
    + text(229, 30, '价带')
    + line(315, 24, 340, 24, 'stroke="#58766f" stroke-dasharray="5 4"')
    + text(348, 30, '费米能级 E_F');
  const content = legend
    + '<rect x="76" y="' + gapY + '" width="536" height="' + (gapBottom - gapY) + '" fill="#f5dfbf" opacity=".62"/>'
    + grid + ticks
    + line(76, 51, 76, 258, 'stroke="#637064"') + line(76, 258, 612, 258, 'stroke="#637064"')
    + line(76, y(0), 612, y(0), 'stroke="#58766f" stroke-width="1.6" stroke-dasharray="5 4"')
    + text(20, 155, '能量 (eV)', 'text-anchor="middle" transform="rotate(-90 20 155)"')
    + text(344, 309, '无量纲波矢 ka', 'text-anchor="middle"')
    + curve(1, '#ad4e1f') + curve(-1, '#28654c')
    + line(scanX, upperY, scanX, lowerY, 'stroke="#725c46" stroke-dasharray="4 4"')
    + marker(scanX, upperY, 6.3, 'fill="#fff8ec" stroke="#ad4e1f" stroke-width="2"')
    + marker(scanX, upperY, number(5 * Math.sqrt(result.electronProbability), 4), 'fill="#ad4e1f"')
    + marker(scanX, lowerY, 6.3, 'fill="#28654c" stroke="#ffffff" stroke-width="1.5"')
    + marker(scanX, lowerY, number(5 * Math.sqrt(result.holeProbability), 4), 'fill="#fff8ec"')
    + text(480, y(0) - 7, '带隙 ' + number(result.gap) + ' eV', 'text-anchor="middle"');
  const probability = result.electronProbability.toExponential(2);
  return diagram(
    '一维能带图，带隙 ' + number(result.gap) + ' 电子伏，当前导带占据概率 ' + probability,
    content,
    'ka=' + number(result.waveNumber) + ' · 导带电子概率 ' + probability
      + ' · 价带空穴概率 ' + result.holeProbability.toExponential(2),
  );
}

export const physicsExpansionVisuals = {
  heatDiffusion: heatPlot,
  bandDispersion: bandsPlot,
};
