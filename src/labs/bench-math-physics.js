import { benchScene, benchText } from './bench-scene.js';

const bound = (value, min, max, fallback) => Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
const frameIndex = (value, max) => Math.round(bound(value, 0, max, 0));
const probability = value => Math.abs(value) < 1e-12 ? 0 : Math.abs(value - 1) < 1e-12 ? 1 : Math.max(0, Math.min(1, value));
const check = (label, actual, expected, tolerance = 1e-8) => ({ label, actual, expected, pass: Math.abs(actual - expected) <= tolerance });

export const definitions = {
  integratingFactor: {
    subject: 'math', label: '积分因子与输入累积', courseId: 'math-differential', chapterId: 'ode-separation', instrument: true,
    fields: [['decay', '衰减系数 k', 0, 1.5, .1, .5, 's⁻¹'], ['initial', '初始状态 y₀', -2, 6, .5, 1, '单位'], ['amplitude', '输入强度 A', 0, 6, .5, 2, '单位/s']],
    select: ['input', '输入形式', [['constant', '恒定输入'], ['ramp', '逐渐增长'], ['pulse', '1—3 秒有限输入']], 'constant'],
    metrics: [['value', '当前状态 y', '单位'], ['mu', '积分因子 μ', ''], ['accumulated', '加权输入累计', '单位']], frameInterval: 100,
    intro: '把变化方程变成加权累积，逐步核对输入和初始状态各自的贡献。',
    formula: 'y′+ky=q(t)；μ=e^(kt)；μy=y₀+∫₀ᵗμ(s)q(s)ds。',
    assumption: '时间以秒计，k≥0且恒定。恒定输入q=A；增长输入q=At/6；有限输入仅在1≤t<3秒取A。状态单位由任务约定，输入单位为状态单位/秒。采用解析响应，非欧拉离散近似；0—6秒按0.1秒观察。',
    guide: '改变k，比较同一输入的正确响应与忽略ky的对照。k=0时两者重合；有限输入关闭后，k>0的状态继续衰减而非立刻归零。'
  },
  spinAnalyzer: {
    subject: 'physics', label: '自旋的顺序测量', courseId: 'physics-quantum', chapterId: 'physics-quantum-operators-and-measurement', instrument: true,
    fields: [['preparation', '准备态相对 +z 的角度', 0, 180, 15, 0, '°'], ['firstAngle', '第一分析器方向', 0, 180, 15, 90, '°'], ['finalAngle', '最终分析器方向', 0, 180, 15, 0, '°']],
    select: ['selection', '第一分析器出口', [['all', '保留两出口'], ['plus', '只保留 + 出口'], ['bypass', '绕过第一分析器']], 'all'],
    metrics: [['retained', '保留比例', ''], ['finalPlus', '保留者中最终 + 概率', ''], ['overallPlus', '相对初始样本的 + 概率', '']], frameInterval: 850,
    intro: '固定准备态，逐步检查中间测量、出口筛选与最终读数的关系。',
    formula: 'P(a)=(1+a r·n₁)/2；P(b|a)=(1+ab n₁·n₂)/2；P(a,b)=P(a)P(b|a)，a,b∈{+1,−1}。',
    assumption: '理想自旋1/2投影测量，方向均在xz平面，初始为纯态。保留两出口表示测量后合并统计、不进行相干重组；图中概率是理论分布，不是已观测实验次数。自旋结果为±ℏ/2；没有中间自由演化或仪器误差。',
    guide: '从+z态开始：绕过第一分析器直接测z，+概率为1；插入x方向测量并保留两出口，再测z，+概率为1/2。只保留+出口时，要同时报告保留比例，不能混淆条件概率和总通过率。'
  }
};

function phi1(z) {
  if (Math.abs(z) < 1e-5) return 1 + z / 2 + z * z / 6 + z ** 3 / 24 + z ** 4 / 120;
  return Math.expm1(z) / z;
}
function phi2(z) {
  if (Math.abs(z) < 1e-4) return .5 + z / 6 + z * z / 24 + z ** 3 / 120 + z ** 4 / 720;
  return (Math.expm1(z) - z) / (z * z);
}

function responseAt(k, y0, amplitude, input, time) {
  const decayFactor = Math.exp(-k * time);
  let forcingContribution, naiveInput;
  if (input === 'ramp') {
    forcingContribution = amplitude / 6 * time * time * phi2(-k * time);
    naiveInput = amplitude * time * time / 12;
  } else if (input === 'pulse') {
    const duration = Math.max(0, Math.min(time, 3) - 1);
    forcingContribution = amplitude * duration * phi1(-k * duration) * Math.exp(-k * Math.max(0, time - 3));
    naiveInput = amplitude * duration;
  } else {
    forcingContribution = amplitude * time * phi1(-k * time);
    naiveInput = amplitude * time;
  }
  const initialContribution = y0 * decayFactor;
  const q = input === 'ramp' ? amplitude * time / 6 : input === 'pulse' ? (time >= 1 && time < 3 ? amplitude : 0) : amplitude;
  const value = initialContribution + forcingContribution;
  const mu = Math.exp(k * time);
  return { time, value, q, mu, initialContribution, forcingContribution,
    accumulated: mu * forcingContribution, weightedState: mu * value,
    naive: y0 + naiveInput, derivative: q - k * value };
}

// An independent integral in the original time variable checks the analytic kernel.
function kernelQuadrature(k, amplitude, input, time) {
  const ranges = input === 'pulse' ? (time > 1 ? [[1, Math.min(time, 3)]] : []) : [[0, time]];
  let total = 0;
  for (const [start, end] of ranges) {
    if (end <= start) continue;
    const n = 240, h = (end - start) / n;
    const f = s => Math.exp(-k * (time - s)) * (input === 'ramp' ? amplitude * s / 6 : amplitude);
    let sum = f(start) + f(end);
    for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(start + i * h);
    total += sum * h / 3;
  }
  return total;
}

export function integratingFactor(p = {}, frame = 0) {
  const k = bound(p.decay, 0, 1.5, .5), y0 = bound(p.initial, -2, 6, 1), amplitude = bound(p.amplitude, 0, 6, 2);
  const input = ['constant', 'ramp', 'pulse'].includes(p.input) ? p.input : 'constant';
  const totalSteps = 60, step = frameIndex(frame, totalSteps), time = step / 10;
  const trace = Array.from({ length: step + 1 }, (_, i) => responseAt(k, y0, amplitude, input, i / 10));
  const current = trace.at(-1);
  const reference = y0 * Math.exp(-k * time) + kernelQuadrature(k, amplitude, input, time);
  const phase = input === 'pulse' ? time < 1 ? '输入尚未开启' : time < 3 ? '正在累积输入' : '输入已关闭' : time === 0 ? '初始状态' : '正在累积输入';
  return { ...current, step, totalSteps, k, y0, amplitude, input, trace, phase, reference,
    difference: current.value - current.naive,
    checks: [check('加权累积恒等式', current.weightedState, y0 + current.accumulated, 1e-7),
      check('独立积分核对', current.value, reference, 2e-7), check('已显示轨迹终点', trace.at(-1).time, time)],
    explanation: k === 0 ? 'k=0时积分因子为1，状态就是初值加输入累积，两种轨迹重合。'
      : input === 'pulse' && time >= 3 ? '输入已经关闭；已有状态按衰减系数继续变化，不能直接清零。'
      : '积分因子把状态方程改写成乘积的导数。曲线只显示当前及此前时刻，虚线对照忽略了ky项。'
  };
}

const direction = angle => ({ x: Math.sin(angle * Math.PI / 180), y: 0, z: Math.cos(angle * Math.PI / 180) });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const scale = (v, factor) => ({ x: v.x * factor, y: v.y * factor, z: v.z * factor });

export function spinAnalyzer(p = {}, frame = 0) {
  const preparation = bound(p.preparation, 0, 180, 0), firstAngle = bound(p.firstAngle, 0, 180, 90), finalAngle = bound(p.finalAngle, 0, 180, 0);
  const selection = ['all', 'plus', 'bypass'].includes(p.selection) ? p.selection : 'all';
  const totalSteps = 6, step = frameIndex(frame, totalSteps);
  const preparedState = direction(preparation), firstAxis = direction(firstAngle), finalAxis = direction(finalAngle);
  const firstPlus = probability((1 + dot(preparedState, firstAxis)) / 2);
  const rawBranches = selection === 'bypass'
    ? [{ sign: null, label: '绕过第一分析器', probability: 1, accepted: true, state: preparedState }]
    : [1, -1].map(sign => ({ sign, label: sign === 1 ? '+ 出口' : '− 出口', probability: sign === 1 ? firstPlus : 1 - firstPlus,
      accepted: selection === 'all' || sign === 1, state: scale(firstAxis, sign) }));
  const retained = rawBranches.reduce((sum, b) => sum + (b.accepted ? b.probability : 0), 0);
  const preparedAfterFirst = retained > 0 ? rawBranches.reduce((v, b) => {
    const weight = b.accepted ? b.probability / retained : 0;
    return { x: v.x + weight * b.state.x, y: 0, z: v.z + weight * b.state.z };
  }, { x: 0, y: 0, z: 0 }) : null;
  const complete = rawBranches.map(b => {
    const conditionalPlus = probability((1 + dot(b.state, finalAxis)) / 2);
    const weight = b.accepted ? b.probability : 0;
    return { ...b, conditionalPlus, jointPlus: weight * conditionalPlus, jointMinus: weight * (1 - conditionalPlus) };
  });
  const overallPlus = complete.reduce((sum, b) => sum + b.jointPlus, 0);
  const overallMinus = complete.reduce((sum, b) => sum + b.jointMinus, 0);
  const finalPlus = retained > 0 ? probability(overallPlus / retained) : null;
  const directPlus = probability((1 + dot(preparedState, finalAxis)) / 2);
  const stageLabels = ['准备输入态', '设置分析器方向', selection === 'bypass' ? '第一分析器已移开' : '第一次投影的概率',
    selection === 'plus' ? '筛选 + 出口并记下保留率' : '形成保留样本的状态', '逐分支计算最终条件概率', '合并最终结果', '核对归一化与直接测量'];
  return { step, totalSteps, preparation, firstAngle, finalAngle, selection,
    preparedState, firstAxis, finalAxis, stageLabel: stageLabels[step],
    firstProbabilities: step >= 2 && selection !== 'bypass' ? [firstPlus, 1 - firstPlus] : null,
    retained: step >= 3 ? retained : null, stateAfterFirst: step >= 3 ? preparedAfterFirst : null,
    finalPlus: step >= 5 ? finalPlus : null, overallPlus: step >= 5 ? overallPlus : null, overallMinus: step >= 5 ? overallMinus : null,
    directPlus: step >= 6 ? directPlus : null,
    branches: step >= 2 ? complete.map(b => ({ sign: b.sign, label: b.label, probability: b.probability,
      accepted: step >= 3 ? b.accepted : null, state: step >= 3 && b.accepted && b.probability > 0 ? b.state : null,
      conditionalPlus: step >= 4 && b.accepted && b.probability > 0 ? b.conditionalPlus : null,
      jointPlus: step >= 5 ? b.jointPlus : null, jointMinus: step >= 5 ? b.jointMinus : null })) : [],
    checks: step >= 6 ? [check('第一阶段概率归一化', rawBranches.reduce((s, b) => s + b.probability, 0), 1),
      check('最终两出口等于保留比例', overallPlus + overallMinus, retained),
      check('混合态与逐分支计算一致', finalPlus ?? 0, preparedAfterFirst ? probability((1 + dot(preparedAfterFirst, finalAxis)) / 2) : 0)] : [],
    explanation: step < 3 ? '先确定准备态和测量方向，再计算投影概率；不把自旋画成经典小球的预设运动。'
      : retained === 0 ? '本次筛选没有任何保留样本，保留者中的条件概率没有定义；相对初始样本的最终通过率为0。'
      : selection === 'all' ? '两出口合并统计形成混合态，并不会自动恢复测量前的相干纯态。'
      : selection === 'plus' ? '保留者的状态已归一化，但相对原始样本的通过率仍须乘第一次筛选的保留比例。'
      : '绕过第一分析器后，最终测量直接作用于准备态；可与插入中间测量的同一最终方向比较。'
  };
}

export const models = { integratingFactor, spinAnalyzer };
const number = (value, digits = 3) => value === null || value === undefined || !Number.isFinite(value) ? '—'
  : Math.abs(value) >= 10000 ? value.toExponential(2) : String(Number(value.toFixed(digits)));
const line = (x1, y1, x2, y2, attributes = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attributes}/>`;
const circle = (x, y, radius, attributes = '') => `<circle cx="${x}" cy="${y}" r="${radius}" ${attributes}/>`;

function integratingVisual(_p, r) {
  const ink = '#336a4c', contrast = '#a97b46';
  const left = 383, right = 760, top = 124, bottom = 337;
  const inputArea = r.amplitude * (r.input === 'constant' ? 6 : r.input === 'ramp' ? 3 : 2);
  const minimum = Math.min(0, r.y0), maximum = Math.max(1, Math.max(0, r.y0) + inputArea);
  const padding = (maximum - minimum) * .08, low = minimum - padding, high = maximum + padding;
  const X = t => left + (right - left) * t / 6;
  const Y = value => bottom - (bottom - top) * (value - low) / (high - low);
  const qLabel = r.input === 'constant' ? number(r.amplitude) : r.input === 'ramp' ? number(r.amplitude) + 't/6' : '有限输入';
  let drawing = benchText(348, 44, `y′ + ${number(r.k)}y = ${qLabel}`, 'font-size="23" font-weight="600"');
  drawing += line(348, 73, 379, 73, `stroke="${ink}" stroke-width="3.5"`)
    + benchText(386, 79, '当前模型', 'font-size="16"')
    + line(516, 73, 547, 73, `stroke="${contrast}" stroke-width="2.5" stroke-dasharray="7 5"`)
    + benchText(554, 79, '忽略 ky 的对照', 'font-size="16"');
  drawing += benchText(350, 108, 'y / 单位', 'font-size="15"');
  for (let i = 0; i <= 4; i++) {
    const value = minimum + (maximum - minimum) * i / 4, y = Y(value);
    drawing += line(left, y, right, y, 'stroke="#d9d7cc" stroke-width="1"')
      + benchText(left - 10, y + 5, number(value, 2), 'text-anchor="end" font-size="14"');
  }
  for (const t of [0, 2, 4, 6]) {
    const x = X(t);
    drawing += line(x, top, x, bottom, 'stroke="#dedcd2" stroke-width="1"')
      + benchText(x, bottom + 24, t, 'text-anchor="middle" font-size="15"');
  }
  drawing += line(left, top, left, bottom, 'stroke="#6c786c" stroke-width="1.5"')
    + line(left, Y(0), right, Y(0), 'stroke="#6c786c" stroke-width="1.5"');
  const pathFor = key => r.trace.map((point, i) => `${i ? 'L' : 'M'}${X(point.time).toFixed(2)} ${Y(point[key]).toFixed(2)}`).join(' ');
  drawing += `<path d="${pathFor('naive')}" fill="none" stroke="${contrast}" stroke-width="2.5" stroke-dasharray="7 5"/>`
    + `<path d="${pathFor('value')}" fill="none" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/>`
    + line(X(r.time), top, X(r.time), bottom, 'stroke="#8c9d8e" stroke-width="1" stroke-dasharray="3 5"')
    + circle(X(r.time), Y(r.value), 5.5, `fill="${ink}" stroke="#fffaf0" stroke-width="2"`);
  drawing += benchText(760, 383, 't / s', 'text-anchor="end" font-size="15"')
    + benchText(348, 405, `μ · y = ${number(r.weightedState)}`, 'font-size="18" font-weight="600"')
    + benchText(348, 430, `y₀ + ∫μq = ${number(r.y0)} + ${number(r.accumulated)}`, 'font-size="17"');
  return benchScene('integratingFactor', {
    label: `积分因子实验，当前${number(r.time)}秒，状态${number(r.value, 6)}，积分因子${number(r.mu, 6)}；忽略衰减的对照为${number(r.naive, 6)}。曲线只显示已推进时间。`,
    kicker: '当前状态 y(t)', value: number(r.value, 4), unit: '单位', detail: `t = ${number(r.time)} s`, drawing
  });
}

function spinVisual(_p, r) {
  const amber = '#a46430', blue = '#557c86', pending = '#c8c3b5';
  const startX = 365, nodeX = 510, leafX = 650, jointX = 767;
  let drawing = benchText(347, 44, `${number(r.firstAngle)}° → ${number(r.finalAngle)}°`, 'font-size="23" font-weight="600"')
    + benchText(nodeX, 77, r.selection === 'bypass' ? '第一段' : '第一出口', 'text-anchor="middle" font-size="15"')
    + benchText(leafX, 77, '最终出口', 'text-anchor="middle" font-size="15"')
    + benchText(jointX, 77, '总通过率', 'text-anchor="end" font-size="15"');
  drawing += circle(startX, 225, 6, `fill="${amber}"`)
    + benchText(startX, 209, '|ψ⟩', 'text-anchor="middle" font-size="23"')
    + benchText(startX, 250, number(r.preparation) + '°', 'text-anchor="middle" font-size="16"');
  const branchRows = r.selection === 'bypass'
    ? [{ index: 0, y: 225, leaves: [151, 299], label: '绕过' }]
    : [{ index: 0, y: 152, leaves: [112, 192], label: '+' }, { index: 1, y: 298, leaves: [258, 338], label: '−' }];
  for (const layout of branchRows) {
    const branch = r.branches[layout.index];
    const known = r.step >= 2;
    const accepted = r.step < 3 || branch?.accepted;
    const reachable = branch ? branch.probability > 0 : false;
    const color = known && accepted ? amber : pending;
    drawing += line(startX + 7, 225, nodeX - 19, layout.y, `stroke="${color}" stroke-width="2.5"${accepted ? '' : ' stroke-dasharray="5 5"'}`)
      + circle(nodeX, layout.y, 15, `fill="#f4ecdf" stroke="${color}" stroke-width="1.5"`)
      + benchText(nodeX, layout.y + 6, layout.label, `text-anchor="middle" font-size="${r.selection === 'bypass' ? 14 : 22}"`);
    if (r.selection !== 'bypass') {
      drawing += benchText(434, layout.y + (layout.index === 0 ? 24 : -15), branch ? number(branch.probability) : '—', 'text-anchor="middle" font-size="16"');
    }
    if (r.step >= 3 && (!accepted || !reachable)) {
      drawing += benchText(nodeX, layout.y + 35, !accepted ? '不保留' : '概率为 0', 'text-anchor="middle" font-size="14" fill="#857b6d"');
    }
    for (const [outcome, leafY] of layout.leaves.entries()) {
      const value = branch?.conditionalPlus === null || branch?.conditionalPlus === undefined ? null
        : outcome === 0 ? branch.conditionalPlus : 1 - branch.conditionalPlus;
      const joint = branch ? (outcome === 0 ? branch.jointPlus : branch.jointMinus) : null;
      const live = r.step >= 4 && accepted && reachable;
      const stroke = live ? outcome === 0 ? amber : blue : pending;
      drawing += line(nodeX + 17, layout.y, leafX - 15, leafY, `stroke="${stroke}" stroke-width="2.3"${live ? '' : ' stroke-dasharray="4 4"'}`)
        + benchText(578, leafY + (outcome === 0 ? 4 : 15), number(value), 'text-anchor="middle" font-size="15"')
        + circle(leafX, leafY, 12, `fill="${live ? '#eee4d7' : '#f6f1e8'}" stroke="${stroke}" stroke-width="1.5"`)
        + benchText(leafX, leafY + 6, outcome === 0 ? '+' : '−', 'text-anchor="middle" font-size="21"')
        + benchText(jointX, leafY + 6, number(joint), 'text-anchor="end" font-size="20" font-weight="600"');
    }
  }
  drawing += benchText(348, 387, '保留比例 ' + number(r.retained), 'font-size="18"')
    + benchText(348, 414, r.step >= 6 ? '直接测最终方向：P(+) = ' + number(r.directPlus) : r.stageLabel, 'font-size="17"');
  const noSurvivors = r.retained === 0;
  return benchScene('spinAnalyzer', {
    label: `自旋顺序测量，第${r.step}阶段：${r.stageLabel}。保留比例${number(r.retained)}；保留者中最终正结果概率${number(r.finalPlus)}；相对初始样本的正结果概率${number(r.overallPlus)}。${noSurvivors ? '没有保留样本，条件概率未定义。' : ''}`,
    kicker: '保留者中 P(最终 +)', value: number(r.finalPlus, 4),
    detail: noSurvivors ? '未保留样本 · 条件概率未定义' : '理论概率 · 结果为 ±ℏ/2', drawing
  });
}

export const visuals = { integratingFactor: integratingVisual, spinAnalyzer: spinVisual };
