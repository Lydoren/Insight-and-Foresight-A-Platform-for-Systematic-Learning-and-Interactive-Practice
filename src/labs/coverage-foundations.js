const clamp = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
const stepAt = (value, max) => Math.round(clamp(value, 0, max, 0));

export const foundationDefinitions = {
  binomialTrials: {
    subject: 'math', label: '二项分布与重复试验', instrument: true, frameInterval: 90,
    intro: '比较成功次数的精确概率与重复试验得到的频率。',
    courseId: 'math-random-variables', chapterId: 'math-random-variables-binomial',
    fields: [['n', '每轮试验次数', 1, 16, 1, 12, '次'], ['probability', '单次成功概率', 5, 95, 5, 40, '%']],
    metrics: [['rounds', '已完成轮数', '轮'], ['mean', '经验平均成功数', '次'], ['expected', '理论平均成功数', '次']],
    formula: 'P(X=k)=C(n,k)pᵏ(1−p)ⁿ⁻ᵏ，E[X]=np。',
    assumption: '每一轮有 n 次相互独立、成功概率相同的伯努利试验。固定伪随机序列用于复现，100 帧各增加 10 轮。',
    guide: '先预测分布中心，再播放。把成功概率从 40% 改到 80%，固定读数比较。有限轮数的频率会波动。',
  },
  lostUpdate: {
    subject: 'cs', label: '并发交错与丢失更新', instrument: true, frameInterval: 650,
    intro: '逐步执行两个任务，检查每次读取与写回怎样改变共享值。',
    courseId: 'cs-concurrent', chapterId: 'cs-concurrent-lost-update',
    fields: [['initial', '共享值初值', 0, 10, 1, 0, '']],
    select: ['schedule', '执行顺序', [['interleaved', '交错读写'], ['serial', '顺序执行'], ['atomic', '原子加一']], 'interleaved'],
    metrics: [['shared', '当前共享值', ''], ['expected', '两次更新的预期', ''], ['writes', '已完成写入', '次']],
    formula: '普通更新：local = shared；shared = local + 1。原子更新把读取与写入作为一个不可分操作。',
    assumption: '两个任务各加一，普通模式各有一次读和一次写。任务内部先读后写。这里枚举指定调度，不用该演示估计真实系统中的发生概率。',
    guide: '在写入发生前记下两个任务读到的值。对照交错和顺序执行，再检查原子加一模式的最终结果。',
  },
  thermalBalance: {
    subject: 'physics', label: '热平衡与熵', instrument: true, frameInterval: 70,
    intro: '观察两个物体交换热量，对照温度、能量守恒与总熵变化。',
    courseId: 'physics-thermodynamics', chapterId: 'physics-thermodynamics-entropy',
    fields: [['hot', '物体 A 初温', 30, 100, 1, 80, '°C'], ['cold', '物体 B 初温', 0, 60, 1, 20, '°C'], ['capacity', '物体 B 热容', 50, 200, 10, 100, 'J/K']],
    metrics: [['temperatureA', 'A 温度', '°C'], ['temperatureB', 'B 温度', '°C'], ['entropy', '总熵变化', 'J/K']],
    formula: 'C₁T₁+C₂T₂ 守恒；d(T₁−T₂)/dt=−G(1/C₁+1/C₂)(T₁−T₂)；ΔS=ΣCᵢln(Tᵢ/Tᵢ₀)。',
    assumption: '两物体热容恒定，A 热容为 100 J/K，接触热导 G=1 W/K。整体绝热，无相变、机械功和热损失。熵公式中的温度换算为开尔文。每步为 3 秒。A 的初温也允许低于 B。',
    guide: '先手算平衡温度再播放。改变 B 的热容，比较终温。将两者初温设为相同，核对总熵变化与热流都为零。',
  },
  groupedValidation: {
    subject: 'data', label: '按对象隔离验证', instrument: true, frameInterval: 650,
    intro: '预测未见过的对象时，比较按记录划分与按对象划分的检验结果。',
    courseId: 'data-model-training', chapterId: 'data-model-training-model-selection',
    fields: [],
    select: ['split', '划分方式', [['record', '按记录划分'], ['object', '按对象划分']], 'record'],
    metrics: [['tested', '已检验记录', '条'], ['accuracy', '当前检验正确率', '%'], ['overlap', '两边重复对象', '个']],
    formula: '已知对象沿用其训练标签，未见过的对象统一预测 0。正确率=预测正确记录数/已检验记录数。',
    assumption: '固定 8 条合成记录，A、B、C、D 各两条，标签分别为 0、1、0、1。目标是预测从未见过的对象。按记录时每对象一条训练一条检验；按对象时 A、B 训练，C、D 检验。尚未检验时正确率显示为 —。',
    guide: '先预测两种划分的结果。逐条检验，解释为什么按记录得到 100%，按对象得到 50%。再说明怎样为自己的任务选择划分单位。',
  },
};

function binomialTrials(parameters = {}, frame = 0) {
  const n = Math.round(clamp(parameters.n, 1, 16, 12));
  const p = clamp(parameters.probability, 5, 95, 40) / 100;
  const step = stepAt(frame, 100), rounds = step * 10;
  const exact = Array.from({ length: n + 1 }, (_, k) => {
    let choose = 1;
    for (let j = 1; j <= k; j++) choose *= (n - j + 1) / j;
    return choose * p ** k * (1 - p) ** (n - k);
  });
  const counts = Array(n + 1).fill(0);
  let seed = 3917;
  for (let round = 0; round < rounds; round++) {
    let successes = 0;
    for (let trial = 0; trial < n; trial++) {
      seed = (1664525 * seed + 1013904223) >>> 0;
      if (seed / 4294967296 < p) successes++;
    }
    counts[successes]++;
  }
  const mean = rounds ? counts.reduce((total, count, k) => total + count * k, 0) / rounds : null;
  return { step, totalSteps: 100, n, p, rounds, counts, exact, mean, expected: n * p };
}

function lostUpdate(parameters = {}, frame = 0) {
  const initial = Math.round(clamp(parameters.initial, 0, 10, 0));
  const schedule = ['interleaved', 'serial', 'atomic'].includes(parameters.schedule) ? parameters.schedule : 'interleaved';
  const orders = { interleaved: ['AR', 'BR', 'AW', 'BW'], serial: ['AR', 'AW', 'BR', 'BW'], atomic: ['AA', 'BA'] };
  const operations = orders[schedule], step = stepAt(frame, operations.length);
  const local = { A: null, B: null }, history = [];
  let shared = initial, writes = 0;
  for (const op of operations.slice(0, step)) {
    const actor = op[0], action = op[1];
    if (action === 'R') local[actor] = shared;
    else {
      shared = action === 'A' ? shared + 1 : local[actor] + 1;
      writes++;
    }
    history.push({ op, shared, local: { ...local } });
  }
  return { step, totalSteps: operations.length, initial, shared, local, writes, expected: initial + 2, operations, history };
}

function thermalBalance(parameters = {}, frame = 0) {
  const hot = clamp(parameters.hot, 30, 100, 80), cold = clamp(parameters.cold, 0, 60, 20);
  const capacity = clamp(parameters.capacity, 50, 200, 100), step = stepAt(frame, 100), time = step * 3;
  const equilibrium = (100 * hot + capacity * cold) / (100 + capacity);
  const temperatures = t => {
    const difference = (hot - cold) * Math.exp(-(1 / 100 + 1 / capacity) * t);
    return [equilibrium + capacity / (100 + capacity) * difference, equilibrium - 100 / (100 + capacity) * difference];
  };
  const [temperatureA, temperatureB] = temperatures(time);
  const entropy = 100 * Math.log((temperatureA + 273.15) / (hot + 273.15)) + capacity * Math.log((temperatureB + 273.15) / (cold + 273.15));
  return { step, totalSteps: 100, time, hot, cold, capacity, equilibrium, temperatureA, temperatureB, entropy: Math.max(0, entropy), heat: 100 * (hot - temperatureA), points: Array.from({ length: step + 1 }, (_, i) => [i * 3, ...temperatures(i * 3)]) };
}

function groupedValidation(parameters = {}, frame = 0) {
  const isolated = parameters.split === 'object', step = stepAt(frame, 4);
  const train = isolated ? ['A', 'A', 'B', 'B'] : ['A', 'B', 'C', 'D'];
  const test = isolated ? ['C', 'C', 'D', 'D'] : ['A', 'B', 'C', 'D'];
  const labels = { A: 0, B: 1, C: 0, D: 1 };
  const predictions = test.map(object => train.includes(object) ? labels[object] : 0);
  const correct = predictions.slice(0, step).filter((prediction, i) => prediction === labels[test[i]]).length;
  return { step, totalSteps: 4, train, test, labels, predictions, tested: step, correct, accuracy: step ? correct / step : null, overlap: new Set(train.filter(object => test.includes(object))).size };
}

export const foundationModels = { binomialTrials, lostUpdate, thermalBalance, groupedValidation };

const themes = { math: ['#f9f8ed', '#8aa48b', '#316855'], cs: ['#eef3f7', '#87a7c5', '#305d84'], physics: ['#fbf2e3', '#c3a17b', '#8e5425'], data: ['#eff8f1', '#83b9b1', '#246f70'] };
const number = value => Number(value.toFixed(3));
let serial = 0;
const text = (x, y, value, extra = '') => `<text x="${x}" y="${y}" ${extra}>${value}</text>`;
function surface(subject, description, drawing) {
  const id = 'foundation-' + ++serial, [paper, grid, ink] = themes[subject];
  return `<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 650 352" role="img" aria-label="${description}">
    <defs><pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="${grid}" stroke-opacity=".22"/></pattern>
    <linearGradient id="${id}-metal" x2=".8" y2="1"><stop stop-color="#f4d798"/><stop offset=".5" stop-color="#b37c3f"/><stop offset=".8" stop-color="#efc585"/><stop offset="1" stop-color="#8f582f"/></linearGradient>
    <linearGradient id="${id}-blue" x2=".8" y2="1"><stop stop-color="#c2e0ed"/><stop offset=".6" stop-color="#5c93ad"/><stop offset="1" stop-color="#bfdde5"/></linearGradient></defs>
    <rect width="650" height="352" fill="${paper}"/><rect x="22" y="22" width="606" height="308" fill="url(#${id})"/>
    <g fill="${ink}" font-size="16" font-family="NotoSC,sans-serif">${drawing(id)}</g></svg>`;
}

function binomialVisual(_parameters, r) {
  const max = Math.max(...r.exact, ...r.counts.map(count => r.rounds ? count / r.rounds : 0)) * 1.15;
  const width = 548 / (r.n + 1);
  const bar = (k, value, dx, color) => `<rect x="${60 + k * width + dx}" y="${290 - value / max * 210}" width="${width * .35}" height="${value / max * 210}" fill="${color}" rx="1"/>`;
  return surface('math', '二项分布，绿色精确概率，金色重复试验频率。已完成 ' + r.rounds + ' 轮。', () =>
    text(60, 43, 'X ~ Bin(' + r.n + ', ' + r.p + ')') + text(358, 43, '绿色 概率 · 金色 频率')
    + r.exact.map((probability, k) => bar(k, probability, 0, '#38877b') + bar(k, r.rounds ? r.counts[k] / r.rounds : 0, width * .37, '#c79540') + text(60 + (k + .35) * width, 315, k, 'text-anchor="middle"')).join('')
    + '<path d="M54 68V290H610" fill="none" stroke="#567762"/>' + text(26, 75, number(max)) + text(30, 294, '0'));
}

function concurrencyVisual(_parameters, r) {
  return surface('cs', '两个任务的读取与写回，当前共享值 ' + r.shared, id =>
    `<rect x="258" y="32" width="135" height="70" rx="12" fill="url(#${id}-blue)" stroke="#73929e"/>`
    + text(325, 58, '共享值', 'text-anchor="middle"') + text(325, 89, r.shared, 'text-anchor="middle" font-size="29" font-weight="600"')
    + ['A', 'B'].map((actor, index) => {
      const y = 148 + index * 75;
      const latest = r.history.at(-1)?.op[0] === actor;
      return `<path d="M103 ${y}H566" stroke="#91a7ba" stroke-width="4"/><circle cx="80" cy="${y}" r="24" fill="url(#${id}-blue)" stroke="#7192ae"/>`
        + text(80, y + 6, actor, 'text-anchor="middle" font-size="23"')
        + `<rect x="180" y="${y - 23}" width="143" height="46" rx="20" fill="#f4f8fb" stroke="#8ba6b8"/>`
        + text(251, y + 5, '局部值 ' + (r.local[actor] ?? '未读取'), 'text-anchor="middle"')
        + `<rect x="429" y="${y - 23}" width="132" height="46" rx="20" fill="${latest ? '#376f98' : '#d6e6ef'}"/>`
        + text(495, y + 5, latest ? '本步执行' : '等待', `text-anchor="middle" fill="${latest ? '#fff' : '#305d84'}"`);
    }).join('')
    + r.operations.map((op, index) => {
      const x = 38 + index * 146, current = index === r.step - 1;
      const name = op[0] + (op[1] === 'R' ? ' 读取' : op[1] === 'W' ? ' 写回' : ' 原子加一');
      return `<rect x="${x}" y="279" width="132" height="42" rx="6" fill="${current ? '#426e90' : '#e2eaf0'}"/>` + text(x + 66, 306, name, `text-anchor="middle" fill="${current ? '#fff' : '#305d84'}"`);
    }).join(''));
}

function thermalVisual(_parameters, r) {
  return surface('physics', '热交换 ' + r.time + ' 秒，温度 A ' + number(r.temperatureA) + '，B ' + number(r.temperatureB), id => {
    const X = t => 322 + t / 300 * 286, Y = temperature => 283 - temperature * 2;
    const curve = index => r.points.map((point, i) => (i ? 'L' : 'M') + X(point[0]) + ' ' + Y(point[index])).join(' ');
    return [80, 203].map((x, index) => `<rect x="${x - 36}" y="123" width="72" height="147" rx="7" fill="url(#${id}-${index ? 'blue' : 'metal'})" stroke="#a3845b"/>
      <ellipse cx="${x}" cy="123" rx="36" ry="10" fill="${index ? '#bddbe4' : '#f4d597'}"/>
      <ellipse cx="${x}" cy="270" rx="36" ry="9" fill="${index ? '#4d7b96' : '#a16a36'}"/>`
      + text(x, 192, index ? 'B' : 'A', 'text-anchor="middle" font-size="24"')
      + text(x, 225, number(index ? r.temperatureB : r.temperatureA) + '°C', 'text-anchor="middle"')).join('')
      + `<rect x="33" y="279" width="218" height="17" rx="5" fill="url(#${id}-metal)"/>`
      + (Math.abs(r.temperatureA - r.temperatureB) > .01 ? `<path d="${r.temperatureA > r.temperatureB ? 'M123 155H162L151 148M162 155L151 162' : 'M162 155H123L134 148M123 155L134 162'}" fill="none" stroke="#b77728" stroke-width="3"/>` : '')
      + '<path d="M322 60V283H609" fill="none" stroke="#a28a66"/>'
      + `<path d="${curve(1)}" fill="none" stroke="#b5772b" stroke-width="3"/><path d="${curve(2)}" fill="none" stroke="#397d9e" stroke-width="3"/>`
      + [0, 50, 100].map(t => text(314, Y(t) + 5, t, 'text-anchor="end"')).join('')
      + text(322, 314, '0') + text(609, 314, '300 s', 'text-anchor="end"') + text(336, 43, 'A 金色 · B 蓝色 · 温度 / °C');
  });
}

function validationVisual(_parameters, r) {
  return surface('data', '按对象验证，训练与检验共有 ' + r.overlap + ' 个重复对象。', id => {
    const tokens = (objects, offset, isTest) => objects.map((object, i) => {
      const x = offset + i * 61, tested = isTest && i < r.step;
      return `<circle cx="${x}" cy="155" r="24" fill="url(#${id}-blue)" stroke="${tested ? '#21776c' : '#9ebabc'}" stroke-width="${tested ? 3 : 1}"/>`
        + text(x, 161, object, 'text-anchor="middle" font-size="23"')
        + (tested ? text(x, 210, r.predictions[i] + ' / ' + r.labels[object], 'text-anchor="middle"') : '');
    }).join('');
    return '<path d="M326 57V290" stroke="#92b4a6" stroke-dasharray="5 6"/>'
      + text(170, 73, '训练区 · 4 条', 'text-anchor="middle"') + text(482, 73, '检验区 · 4 条', 'text-anchor="middle"')
      + tokens(r.train, 77, false) + tokens(r.test, 390, true)
      + text(478, 244, '预测 / 真实', 'text-anchor="middle"')
      + text(325, 301, r.overlap ? '同一个对象同时出现在两边' : '检验对象均未进入训练', 'text-anchor="middle" fill="#9d642a"');
  });
}

export const foundationVisuals = { binomialTrials: binomialVisual, lostUpdate: concurrencyVisual, thermalBalance: thermalVisual, groupedValidation: validationVisual };
