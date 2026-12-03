import test from 'node:test';
import assert from 'node:assert/strict';
import { units } from '../src/content/core-gap-physics.js';
import { courses, questions } from '../src/content/index.js';

const close = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
const answer = (unitIndex, questionIndex) => {
  const q = units[unitIndex].questions[questionIndex];
  return q.choices[q.answer];
};
const midpoint = (f, a, b, n = 20000) => {
  const h = (b - a) / n;
  let total = 0;
  for (let i = 0; i < n; i++) total += f(a + (i + 0.5) * h) * h;
  return total;
};

test('枚举共同偏移及独立扰动，核算协方差、差值与共同项的方差下限', () => {
  const readings = [-.3, .3].flatMap(offset => [-.1, .1].flatMap(first =>
    [-.2, .2].map(second => [offset + first, offset + second])));
  const mean = samples => samples.reduce((sum, sample) => sum + sample, 0) / samples.length;
  const variance = samples => {
    const center = mean(samples);
    return mean(samples.map(value => (value - center) ** 2));
  };
  close(variance(readings.map(([a]) => a)), .10);
  close(variance(readings.map(([, b]) => b)), .13);
  close(mean(readings.map(([a, b]) => a * b)), .09);
  const differences = readings.map(([a, b]) => b - a);
  close(variance(differences), .05);
  close(variance(readings.map(([a, b]) => b + a)), .41);
  close(variance(differences.flatMap(diff => [diff - .005 * 20, diff + .005 * 20])), .06);
  // Sum probabilities for 0..25 positive signs independently of sigma²/n.
  let probability = 2 ** -25;
  let weightedSecondMoment = 0;
  for (let count = 0; count <= 25; count++) {
    const noiseMean = .20 * (2 * count - 25) / 25;
    weightedSecondMoment += probability * ((-.30 + noiseMean) ** 2 + (.30 + noiseMean) ** 2) / 2;
    probability *= (25 - count) / (count + 1);
  }
  close(weightedSecondMoment, .0916);
  assert.equal(answer(12, 0), Math.sqrt(variance(differences)).toFixed(3) + ' mm');
  assert.equal(answer(12, 1), Math.sqrt(weightedSecondMoment).toFixed(3) + ' mm');
  assert.equal(answer(12, 2), Math.sqrt(.06).toFixed(3) + ' mm');
});

test('用独立累计边界功及储热量核对同步推进与异步误差', () => {
  const step = .50;
  function temperatures(left, right, incoming, conductance, ambient) {
    // Matrix form of the explicit update, with inlet power as an additive term.
    return [left * .95 + right * .05 + incoming * .25,
      left * .05 + right * (.95 - conductance * .25) + ambient * conductance * .25];
  }
  const startingTotal = 100;
  const energyRise = pair => 2 * (pair[0] + pair[1]) - startingTotal;
  const cooling = temperatures(30, 20, .8, .05, 18);
  close(cooling[0], 29.7);
  close(cooling[1], 20.475);
  close(energyRise(cooling), step * (.8 - .1));
  close(.20 * (cooling[0] - cooling[1]), 1.845);
  close(.05 * (cooling[1] - 18), .12375);
  const heating = temperatures(30, 20, .8, .05, 25);
  close(energyRise(heating), step * (.8 + .25));
  const insulated = temperatures(30, 20, 0, 0, 18);
  close(energyRise(insulated), 0);
  close(30 - insulated[0], insulated[1] - 20);
  assert.ok(insulated[0] < 30);
  close(step * .20 * (30 - cooling[0]), .03);
  assert.equal(answer(13, 0), cooling[0].toFixed(3) + '°C');
  assert.equal(answer(13, 1), energyRise(heating).toFixed(3) + ' J');
  assert.equal(answer(13, 2), '左侧能量减少，右侧增加同样多');
});

test('物理补实均挂到既有章节，每条都有三道可判答案与解析', () => {
  assert.equal(units.length, 23);
  assert.equal(new Set(units.map(u => `${u.chapterId}/${u.title}`)).size, units.length);
  assert.equal(new Set(units.map(u => u.chapterId)).size, 21);
  for (const u of units) {
    const course = courses.find(c => c.subject === 'physics' && c.chapters.some(h => h.id === u.chapterId));
    assert.ok(course, u.chapterId);
    assert.ok(u.title && u.formula && u.counterexample);
    assert.ok(u.body.length >= 2 && u.body.every(p => p.length > 50));
    assert.ok(u.steps.length >= 4);
    assert.equal(u.questions.length, 3);
    for (const q of u.questions) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
      assert.ok(q.prompt && q.explanation);
    }
  }
});

test('原三单元和九题ID不变，新增单元沿既有前置进入课程与题库', () => {
  const chapters = new Map(courses.flatMap(c => c.chapters.map(h => [h.id, h])));
  for (const u of units.slice(0, 3)) {
    const topic = chapters.get(u.chapterId).topics.find(t => t.title === u.title);
    assert.equal(topic.id, `topic-${u.chapterId}-1`);
    for (let i = 0; i < 3; i++) {
      const q = questions.find(q => q.id === `q-topic-${u.chapterId}-1-${i + 1}`);
      assert.equal(q.prompt, u.questions[i].prompt);
      assert.equal(q.choices[q.answer], u.questions[i].choices[u.questions[i].answer]);
    }
  }
  for (const u of units.slice(3)) {
    assert.ok(u.prerequisiteChapters.length);
    for (const id of u.prerequisiteChapters) {
      assert.ok(chapters.has(id), `missing prerequisite ${id}`);
      assert.notEqual(id, u.chapterId);
    }
    const c = courses.find(c => c.chapters.some(h => h.id === u.chapterId));
    const currentIndex = c.chapters.findIndex(h => h.id === u.chapterId);
    for (const id of u.prerequisiteChapters) {
      const prerequisiteIndex = c.chapters.findIndex(h => h.id === id);
      if (prerequisiteIndex >= 0) assert.ok(prerequisiteIndex < currentIndex);
    }
    const topic = chapters.get(u.chapterId).topics.find(t => t.title === u.title);
    assert.deepEqual(topic.body, u.body);
    for (const original of u.questions) {
      const matches = questions.filter(q => q.prompt === original.prompt);
      assert.equal(matches.length, 1);
      assert.equal(matches[0].subject, 'physics');
      assert.equal(matches[0].courseId, c.id);
      assert.equal(matches[0].chapterId, u.chapterId);
      assert.ok(chapters.get(u.chapterId).concepts.includes(matches[0].concept));
    }
  }
  assert.equal(chapters.get('physics-thermodynamics-entropy').topics.find(t => t.title === units[5].title).id,
    'topic-physics-thermodynamics-entropy-2');
  const prefix = 'topic-physics-electromagnetism-gauss-law-symmetry-';
  assert.deepEqual(chapters.get('physics-electromagnetism-gauss-law-symmetry').topics.map(t => t.id), [prefix + 1, prefix + 2]);
  assert.equal(chapters.get('physics-circuits-transfer').topics[0].id, 'topic-physics-circuits-transfer-1');
});

test('一维边值例题同时满足两端电势和体电荷约束', () => {
  const gap = 0.020;
  const source = 20_000;
  const leftVoltage = 12;
  const rightVoltage = 0;
  // Average field from the imposed voltage, then distribute it using Gauss's law.
  const leftField = (leftVoltage - rightVoltage) / gap - source * gap / 2;
  const rightField = leftField + source * gap;
  const middleVoltage = leftVoltage - midpoint(x => leftField + source * x, 0, gap / 2);
  close(leftField, 400);
  close(rightField, 800);
  close(middleVoltage, 7);
  close(midpoint(x => leftField + source * x, 0, gap), leftVoltage - rightVoltage);
  assert.equal(answer(7, 0), '7 V');
  assert.equal(answer(7, 1), '800 V/m');
  assert.match(answer(7, 2), /参考电势/);
});

test('用二维网格独立复算矩形中心电势和电场', () => {
  // Discrete five-point Laplacian with the four prescribed edges.
  const n = 28;
  const grid = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
  for (let x = 1; x < n; x++) grid[n][x] = 12 * Math.sin(Math.PI * x / n);
  for (let sweep = 0; sweep < 2000; sweep++) {
    for (let y = 1; y < n; y++) {
      for (let x = 1; x < n; x++) {
        grid[y][x] = (grid[y - 1][x] + grid[y + 1][x] + grid[y][x - 1] + grid[y][x + 1]) / 4;
      }
    }
  }
  const c = n / 2;
  const dx = 0.10 / n;
  close(grid[c][c], 2.39, 0.005);
  close(-(grid[c][c + 1] - grid[c][c - 1]) / (2 * dx), 0, 1e-6);
  close(-(grid[c + 1][c] - grid[c - 1][c]) / (2 * dx), -81.9, 0.30);
  assert.equal(answer(8, 0), '2.39 V');
  assert.equal(answer(8, 1), '(0, −81.9) V/m');
  assert.match(answer(8, 2), /法向场可以非零/);
});

test('切换两段 RC 分别模拟电压、耗散、源功及储能守恒', () => {
  const resistance = 2000;
  const capacitance = 1e-4;
  const duration = resistance * capacitance * Math.log(2);
  const dt = duration / 40_000;
  const segment = (initial, source) => {
    let voltage = initial;
    let sourceWork = 0;
    let heat = 0;
    for (let i = 0; i < 40_000; i++) {
      const current = (source - voltage) / resistance;
      const midVoltage = voltage + current * dt / (2 * capacitance);
      const midCurrent = (source - midVoltage) / resistance;
      voltage += midCurrent * dt / capacitance;
      sourceWork += source * midCurrent * dt;
      heat += resistance * midCurrent ** 2 * dt;
    }
    return { voltage, sourceWork, heat, energy: capacitance * (voltage ** 2 - initial ** 2) / 2 };
  };
  const charge = segment(2, 6);
  const discharge = segment(charge.voltage, 0);
  const recovery = segment(charge.voltage, 1);
  close(charge.voltage, 4, 1e-8);
  close((0 - charge.voltage) / resistance, -0.002);
  close(discharge.voltage, 2, 1e-8);
  close(discharge.heat, 0.00060);
  close(recovery.voltage, 2.5, 1e-8);
  close(recovery.sourceWork, -0.00015);
  for (const row of [charge, discharge, recovery]) {
    assert.ok(row.heat > 0);
    close(row.sourceWork, row.heat + row.energy);
  }
  assert.equal(answer(9, 0), '(4 V, −2.0 mA)');
  assert.equal(answer(9, 1), '0.60 mJ');
  assert.equal(answer(9, 2), '−0.15 mJ');
});

test('滑台由牛顿方程与速度动能独立核对哈密顿题和阻尼功率', () => {
  const m = 2, k = 8;
  const energy = (x, p) => 0.5 * m * (p / m) ** 2 + 0.5 * k * x ** 2;
  close(energy(0.20, 0.40), 0.20);
  assert.equal(answer(0, 0), '0.20 J');
  close(0.60 / m, 0.30);
  close(-k * -0.05, 0.40);
  assert.equal(answer(0, 1), '(0.30 m/s, +0.40 N)');
  const force = -0.50 * 0.20;
  close(force * 0.20, -0.020);
  assert.equal(answer(0, 2), '以 −0.020 J/s 减少');
  close(k * .1 * .2 + .2 * (k * .1), .32);
});

test('解析振子轨迹保持能量并满足两条一阶方程，不把p当速度', () => {
  const m = 2, k = 8, A = .10, w = Math.sqrt(k / m);
  for (const t of [0, .13, .7, 1.4, 3.2]) {
    const x = A * Math.cos(w * t);
    const v = -A * w * Math.sin(w * t);
    const p = m * v;
    const pdot = -m * A * w ** 2 * Math.cos(w * t);
    close(p / m, v);
    close(pdot, -k * x);
    close(p * p / (2 * m) + k * x * x / 2, .04);
    close(k * x * v + p / m * pdot, 0);
  }
});

test('从两条界面方程独立消元，区分负振幅与正功率', () => {
  const n1 = 1, n2 = 1.5, Ei = 10;
  // From Ei + Er = Et and n1*(Ei-Er) = n2*Et.
  const Er = (n1 * Ei - n2 * Ei) / (n1 + n2);
  const Et = Ei + Er;
  close(Er, -2); close(Et, 8);
  close(n1 * (Ei - Er), n2 * Et);
  assert.equal(answer(1, 0), '(−2 V/m, 8 V/m)');
  const reflected = (Er / Ei) ** 2;
  const transmitted = n2 * Et ** 2 / (n1 * Ei ** 2);
  close(reflected, .04); close(transmitted, .96);
  close(reflected + transmitted, 1);
  assert.equal(answer(1, 1), '96 W/m²');
  assert.notEqual(reflected + (Et / Ei) ** 2, 1);
});

test('折射率匹配与两侧互换均守恒，静电法向遵守D连续而非E连续', () => {
  for (const n1 of [.8, 1, 1.5, 2]) {
    for (const n2 of [.8, 1, 1.5, 2]) {
      const Er = (n1 - n2) / (n1 + n2);
      const Et = 1 + Er;
      close(Er ** 2 + (n2 / n1) * Et ** 2, 1);
      if (n1 === n2) { close(Er, 0); close(Et, 1); }
      assert.ok((n2 / n1) * Et ** 2 <= 1 + 1e-12);
    }
  }
  const epsilon1 = 3, epsilon2 = 6, E1 = 6;
  const E2 = epsilon1 * E1 / epsilon2;
  close(E2, 3); close(epsilon1 * E1, epsilon2 * E2);
  assert.equal(answer(1, 2), '3 V/m');
});

test('对可逆热量逐段数值积分，独立复核状态熵差与两个路径的热功', () => {
  const R = 8.314, Cv = 1.5 * R, T1 = 300, T2 = 600, V1 = .002, V2 = .004;
  const warmingEntropy = midpoint(T => Cv / T, T1, T2);
  const expansionEntropy = midpoint(V => R / V, V1, V2);
  close(warmingEntropy, 8.644238488763078, 1e-7);
  close(warmingEntropy + expansionEntropy, 14.407064147938463, 1e-7);
  assert.equal(answer(2, 0), '8.64 J/K');
  const dU = Cv * (T2 - T1);
  const hotWork = midpoint(V => R * T2 / V, V1, V2);
  const coldWork = midpoint(V => R * T1 / V, V1, V2);
  close(dU, 3741.3);
  close(hotWork, 3457.695395505231, 1e-5);
  close(coldWork, 1728.8476977526154, 1e-5);
  close((dU + hotWork) - hotWork, dU);
  close((dU + coldWork) - coldWork, dU);
  assert.equal(answer(2, 1), '(7.20 kJ, 5.47 kJ)');
  assert.ok(hotWork > coldWork);
});

test('有限温差定容加热总熵增加；错误Q除末温不能代替气体熵变', () => {
  const R = 8.314, Cv = 1.5 * R, Q = Cv * 300;
  const dSgas = midpoint(T => Cv / T, 300, 600);
  const dSreservoir = -Q / 600;
  close(dSgas + dSreservoir, 2.4087384887630776, 1e-7);
  assert.ok(dSgas > Q / 600);
  assert.equal(answer(2, 2), '+2.41 J/K');
  // Small equal-temperature limits: irreversible entropy creation tends to zero.
  const smallRise = 0.001;
  const entropyCreated = Cv * Math.log((300 + smallRise) / 300) - Cv * smallRise / (300 + smallRise);
  assert.ok(entropyCreated >= 0 && entropyCreated < 1e-8);
});

// Standalone complex-vector arithmetic: these checks use projected states and
// a matrix exponential, rather than copying the printed probability formulas.
const z = (r, i = 0) => [r, i];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
const times = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const conj = a => [a[0], -a[1]];
const abs2 = a => a[0] ** 2 + a[1] ** 2;
const inner = (a, b) => a.reduce((s, v, i) => plus(s, times(conj(v), b[i])), z(0));
const scale = (a, s) => a.map(v => times(v, s));
const mv = (a, v) => a.map(row => row.reduce((s, x, k) => plus(s, times(x, v[k])), z(0)));
const mm = (a, b) => a.map(row => b[0].map((_, j) => row.reduce((s, x, k) => plus(s, times(x, b[k][j])), z(0))));
const madd = (a, b) => a.map((row, i) => row.map((v, j) => plus(v, b[i][j])));
const mscale = (a, s) => a.map(row => scale(row, s));
const I = [[z(1), z(0)], [z(0), z(1)]];
const sigma = {
  x: [[z(0), z(1)], [z(1), z(0)]],
  y: [[z(0), z(0, -1)], [z(0, 1), z(0)]],
  z: [[z(1), z(0)], [z(0), z(-1)]],
};
const a = 1 / Math.sqrt(2);
const basis = {
  x: [[z(a), z(a)], [z(a), z(-a)]],
  y: [[z(a), z(0, a)], [z(a), z(0, -a)]],
  z: [[z(1), z(0)], [z(0), z(1)]],
};
const probability = (state, ket) => abs2(inner(ket, state));
const closeVector = (actual, expected, tolerance = 1e-10) => actual.forEach((x, i) => {
  close(x[0], expected[i][0], tolerance); close(x[1], expected[i][1], tolerance);
});
const rotation = (axis, theta) => {
  const generator = mscale(sigma[axis], z(0, -theta / 2));
  let result = I, term = I;
  for (let n = 1; n <= 60; n++) {
    term = mscale(mm(term, generator), z(1 / n));
    result = madd(result, term);
  }
  return result;
};

test('Pauli本征基、复共轭、对易子和自旋平方由矩阵直接核对', () => {
  for (const axis of ['x', 'y', 'z']) {
    const [positive, negative] = basis[axis];
    closeVector(mv(sigma[axis], positive), positive);
    closeVector(mv(sigma[axis], negative), scale(negative, z(-1)));
    close(abs2(inner(positive, negative)), 0);
    close(probability(positive, positive), 1);
  }
  const xy = mm(sigma.x, sigma.y), yx = mm(sigma.y, sigma.x);
  const commutator = madd(xy, mscale(yx, z(-1)));
  const expected = mscale(sigma.z, z(0, 2));
  commutator.forEach((row, i) => closeVector(row, expected[i]));
  const sumOfSquares = ['x', 'y', 'z'].reduce((s, axis) => madd(s, mm(sigma[axis], sigma[axis])), mscale(I, z(0)));
  sumOfSquares.forEach((row, i) => closeVector(row, mscale(I, z(3))[i]));
  // Forgetting conjugation would falsely report the +y state's norm as zero.
  close(inner(basis.y[0], basis.y[0])[0], 1);
  close(abs2(plus(times(basis.y[0][0], basis.y[0][0]), times(basis.y[0][1], basis.y[0][1]))), 0);
});

test('顺序测量逐分支核算：条件、联合和不选择结果的分母不同', () => {
  const psi = [z(Math.sqrt(3) / 2), z(0, .5)];
  close(probability(psi, basis.z[0]), .75);
  close(probability(psi, basis.x[0]), .5);
  assert.equal(answer(3, 0), '(3/4, 1/2)');
  const initial = basis.z[0];
  const branches = basis.x.map(state => ({ state, weight: probability(initial, state) }));
  const conditional = probability(branches[0].state, basis.z[0]);
  close(conditional, .5);
  close(branches[0].weight * conditional, .25);
  assert.equal(answer(3, 1), '1/4');
  close(branches.reduce((sum, b) => sum + b.weight * probability(b.state, basis.z[0]), 0), .5);
  close(probability(initial, basis.z[0]), 1);
  assert.equal(answer(3, 2), '(1, 1/2)');
  close(probability(branches[0].state, basis.x[0]), 1);
  close(branches.reduce((sum, b) => sum + b.weight * probability(b.state, basis.x[0]), 0), .5);
  // Measuring an existing eigenstate along the same axis leaves one branch only.
  close(probability(basis.x[0], basis.x[0]), 1);
  close(probability(basis.x[0], basis.x[1]), 0);
});

test('矩阵指数独立复核自旋相位、单位与非选择测量的对照', () => {
  const theta = 2 * Math.PI * 200 * .00125;
  const evolved = mv(rotation('z', theta), basis.x[0]);
  close(probability(evolved, basis.y[0]), 1);
  close(probability(evolved, basis.x[0]), .5);
  assert.equal(answer(4, 0), '1');
  const measuredThenEvolved = basis.z.reduce((sum, state) =>
    sum + probability(basis.x[0], state) * probability(mv(rotation('z', theta), state), basis.y[0]), 0);
  close(measuredThenEvolved, .5);
  for (const t of [0, .2, .9, Math.PI, 2 * Math.PI]) {
    const state = mv(rotation('z', t), basis.x[0]);
    close(probability(state, basis.z[0]) + probability(state, basis.z[1]), 1);
    close(probability(state, basis.y[0]), (1 + Math.sin(t)) / 2);
    close(probability(state, basis.x[0]), (1 + Math.cos(t)) / 2);
  }
});

test('交换x/z控制真的改变结果，2π整体相位却不改变投影概率', () => {
  const ux = rotation('x', Math.PI / 2), uz = rotation('z', Math.PI / 2);
  const firstX = mv(mm(uz, ux), basis.z[0]);
  const firstZ = mv(mm(ux, uz), basis.z[0]);
  close(probability(firstX, basis.x[0]), 1);
  close(probability(firstZ, basis.x[0]), .5);
  assert.equal(answer(4, 1), '(1, 1/2)');
  for (const axis of ['x', 'y', 'z']) {
    const start = [z(Math.sqrt(3) / 2), z(0, .5)];
    const result = mv(rotation(axis, 2 * Math.PI), start);
    closeVector(result, scale(start, z(-1)));
    for (const measurementAxis of ['x', 'y', 'z']) {
      for (const ket of basis[measurementAxis]) close(probability(result, ket), probability(start, ket));
    }
  }
  assert.equal(answer(4, 2), '各轴概率都不变');
});

test('热势与热库熵分别计算，定容和恒外压不能漏掉不同的功项', () => {
  const T0 = 300, dU = 120, dS = .50;
  const constantVolumeHeat = dU;
  const constantVolumeTotalEntropy = dS - constantVolumeHeat / T0;
  const dF = dU - T0 * dS;
  close(constantVolumeTotalEntropy, .10);
  close(dF, -30);
  close(dF, -T0 * constantVolumeTotalEntropy);
  assert.equal(answer(5, 0), '(−30 J, +0.10 J/K)');
  const pressurePa = 100000, deltaVolumeM3 = .0005;
  const work = pressurePa * deltaVolumeM3;
  const heatAtPressure = dU + work;
  const totalEntropy = dS - heatAtPressure / T0;
  const dG = dU + work - T0 * dS;
  close(work, 50); close(heatAtPressure, 170);
  close(totalEntropy, -1 / 15); close(dG, 20);
  close(dG, -T0 * totalEntropy);
  assert.equal(answer(5, 1), '+20 J，不支持在这些约束下自发按所给方向变化');
});

test('平衡检查允许区间及势差，驻点并不自动给出极小值', () => {
  const G = q => 4 * (q - .25) ** 2;
  const minimum = Math.min(...Array.from({ length: 101 }, (_, i) => G(i / 100)));
  close(minimum, G(.25)); close(G(.25) - G(.75), -1);
  assert.ok(G(0) > G(.25) && G(1) > G(.25));
  assert.equal(answer(5, 2), 'q=0.25，ΔG=−1 J');
  const maximumCounterexample = q => -4 * (q - .25) ** 2;
  const h = .001;
  close((maximumCounterexample(.25 + h) - maximumCounterexample(.25 - h)) / (2 * h), 0);
  assert.ok(maximumCounterexample(.25) > maximumCounterexample(.25 - h));
  // A quartic minimum has zero second derivative; a constrained endpoint
  // minimum of G(q)=q on [0,1] has a nonzero first derivative.
  assert.ok((-h) ** 4 > 0 && h ** 4 > 0);
  assert.ok(0 < h && h < 1);
});

const lowestEigenvalue = (aa, bb, dd) => {
  if (bb === 0) return Math.min(aa, dd);
  // Locate the first determinant zero by bisection between a Gershgorin
  // lower bound and the smaller diagonal entry, without the quadratic formula.
  let low = Math.min(aa - Math.abs(bb), dd - Math.abs(bb));
  let high = Math.min(aa, dd);
  for (let i = 0; i < 100; i++) {
    const middle = (low + high) / 2;
    const determinant = (aa - middle) * (dd - middle) - bb * bb;
    if (determinant > 0) low = middle; else high = middle;
  }
  return (low + high) / 2;
};

test('特征方程二分求根独立核对一阶能量与显式归一的态修正', () => {
  const lambda = .2, aa = lambda, bb = lambda / 2, dd = 4 - lambda;
  const exact = lowestEigenvalue(aa, bb, dd);
  close(exact, .19722436226800544);
  close((aa - exact) * (dd - exact) - bb ** 2, 0);
  close(aa + dd, 4);
  const exactStateRatio = -bb / (dd - exact);
  close(aa + bb * exactStateRatio, exact);
  close(bb + dd * exactStateRatio, exact * exactStateRatio);
  const firstOrderEnergy = .2 * 1;
  close(firstOrderEnergy - exact, .002775637731994573);
  assert.equal(answer(6, 0), '0.20 eV');
  const correction = .2 * .5 / (0 - 4);
  close(correction, -.025);
  const estimatedProbability = correction ** 2 / (1 + correction ** 2);
  close(estimatedProbability, .0006246096189881325);
  assert.notEqual(estimatedProbability, exactStateRatio ** 2 / (1 + exactStateRatio ** 2));
  assert.equal(answer(6, 1), '|0⟩−0.025|1⟩');
});

test('减小扰动的误差阶及零点导数均与展开一致，不把小数λ当充分保证', () => {
  const eigen = lambda => lowestEigenvalue(lambda, lambda / 2, 4 - lambda);
  close(eigen(.1), .09934221912517871);
  assert.ok(Math.abs(.1 - eigen(.1)) < Math.abs(.2 - eigen(.2)));
  const eps = 1e-5;
  close((eigen(eps) - eigen(-eps)) / (2 * eps), 1, 1e-8);
  const ratio = lambda => -(lambda / 2) / (4 - lambda - eigen(lambda));
  close((ratio(eps) - ratio(-eps)) / (2 * eps), -.125, 1e-8);
  const error = lambda => Math.abs(eigen(lambda) - lambda);
  assert.ok(error(.002) / error(.001) > 3.99 && error(.002) / error(.001) < 4.01);
  // Same nominal lambda with a much smaller unperturbed gap makes the
  // coupling/gap ratio large: decimal smallness is not a universal criterion.
  assert.ok(.2 * .5 / .01 > 1);
});

test('未扰动简并时直接对扰动矩阵求本征态，实际能量不发散', () => {
  const lambda = .1;
  const antisymmetric = basis.x[1];
  const hamiltonian = mscale(sigma.x, z(lambda));
  closeVector(mv(hamiltonian, antisymmetric), scale(antisymmetric, z(-lambda)));
  close(lowestEigenvalue(0, lambda, 0), -.1);
  assert.equal(answer(6, 2), '−0.10 eV，(|0⟩−|1⟩)/√2');
});


// Follow position, velocity and dissipated energy directly from balance equations.
function integrateDampedState(inertia, drag, stiffness, initial, time, n=4000) {
  const h=time/n;
  let state=[...initial,0];
  const rates=([x,v])=>[v,(-drag*v-stiffness*x)/inertia,drag*v*v];
  const advance=(values, rate, dt)=>values.map((value,i)=>value+rate[i]*dt);
  for(let i=0;i<n;i++){
    const k1=rates(state);
    const k2=rates(advance(state,k1,h/2));
    const k3=rates(advance(state,k2,h/2));
    const k4=rates(advance(state,k3,h));
    state=advance(state,k1.map((v,j)=>(v+2*k2[j]+2*k3[j]+k4[j])/6),h);
  }
  return state;
}

test('从关源后的时间序列独立复算机械峰值、热量及临界过零反例', () => {
  const mass=.5,damping=.6931471805599453,stiffness=19.97943530913782;
  const initial=[.012,0];
  const startingEnergy=stiffness*initial[0]**2/2;
  for(const [t,peak] of [[.5,-.012/Math.SQRT2],[1,.006],[2,.003]]){
    const [x,v,heat]=integrateDampedState(mass,damping,stiffness,initial,t);
    close(x,peak,1e-10);
    close(v,0,1e-10);
    close(startingEnergy-stiffness*x*x/2-mass*v*v/2,heat,1e-10);
    assert.ok(heat>0);
  }
  const half=integrateDampedState(mass,damping,stiffness,initial,1);
  close(half[2]/startingEnergy,.75);
  for (const [t, sign] of [[.3,1],[.5,0],[.8,-1],[4,-1]]) {
    const [position]=integrateDampedState(1,2,1,[.001,-.003],t);
    if(sign===0) close(position,0,1e-11); else assert.equal(Math.sign(position),sign);
  }
  assert.equal(answer(10,0),'0.693 N·s/m');
  assert.equal(answer(10,1),'75%');
  assert.equal(answer(10,2),'仅一次穿零不足以判定阻尼类型');
});

test('串联回路关源后的读数与功率积分、扫频带宽和过阻尼慢根一起复核', () => {
  const inductance=.4,capacitance=25e-6,resistance=80,initialCharge=8*capacitance;
  const state=integrateDampedState(inductance,resistance,1/capacitance,[initialCharge,0],Math.PI/300);
  const initialEnergy=initialCharge**2/(2*capacitance);
  close(state[0],-initialCharge*Math.exp(-Math.PI/3));
  close(state[1],0,1e-9);
  close(state[2]+state[0]**2/(2*capacitance)+inductance*state[1]**2/2,initialEnergy,1e-10);
  close(state[2]*1e3,.701,5e-4);
  assert.equal(answer(11,1),'约 0.701 mJ');
  // Analogue steady current from impedance. Find half-power roots by
  // bisection rather than using the textbook bandwidth identity.
  const power=omega=>resistance/(resistance**2+(omega*inductance-1/(omega*capacitance))**2);
  const peak=1/Math.sqrt(inductance*capacitance);
  const boundary=(low,high,increasing)=>{
    for(let i=0;i<70;i++){
      const center=(low+high)/2;
      if((power(center)<power(peak)/2)===increasing) low=center; else high=center;
    }
    return (low+high)/2;
  };
  close(boundary(peak,4*peak,false)-boundary(peak/4,peak,true),200);
  assert.equal(answer(11,0),'(300,316) rad/s');
  const lateA=integrateDampedState(inductance,320,1/capacitance,[initialCharge,0],.05);
  const lateB=integrateDampedState(inductance,320,1/capacitance,[initialCharge,0],.06);
  close(Math.log(lateB[0]/lateA[0])/.01,-155.05102572168,1e-5);
  assert.equal(answer(11,2),'过阻尼，两个实根，慢根约 −155 s⁻¹');
});


test('新单元的匹配、霍尔和低阻读数能逐项独立复算', () => {
  const find = chapter => units.find(unit => unit.chapterId === chapter);
  const line = find('physics-transmission-lines-matching-and-power');
  const hall = find('physics-electronic-materials-drift-diffusion');
  const kelvin = find('circuit-measurement');
  const expected = unit => unit.questions.map(q => q.choices[q.answer]);
  const zMatch = Math.sqrt(200*50);
  assert.equal(expected(line)[0], zMatch+' Ω');
  const quarter = 2e8/100e6/4;
  assert.equal(expected(line)[1], quarter.toFixed(2)+' m');
  const direct = (100-50)/(100+50);
  assert.equal(expected(line)[2], '1/9');
  assert.ok(Math.abs(direct**2-1/9)<1e-12);
  const voltage = (3.2-(-2.8))/2;
  assert.equal(expected(hall)[0], '+'+voltage.toFixed(1)+' mV');
  assert.equal(expected(hall)[1], '负');
  assert.ok(-.024*.50/(2.5e22*(-1.6e-19)*.001)>0);
  assert.equal(expected(hall)[2], '不变');
  assert.equal(.024/.001, .012/.0005);
  const twoWire = .10+.08+.12;
  assert.equal(expected(kelvin)[0], twoWire.toFixed(2)+' Ω');
  const reversed= (1.020-(-.980))/20;
  assert.equal(expected(kelvin)[1], reversed.toFixed(3)+' Ω');
  assert.equal(expected(kelvin)[2], '仅稳定热偏置抵消');
  const positive = .010*twoWire + 20e-6;
  const negative = -.010*twoWire + 20e-6;
  assert.ok(Math.abs((positive-negative)/.020-twoWire)<1e-12);
});


test('可逆活塞依照独立压强积分和理想气体状态方程复算', () => {
  const unit=units.find(u=>u.chapterId==='physics-thermodynamics-heat-capacity-adiabatic');
  const V0=2, p0=100, gamma=1.4;
  const numerical=(end, exponent)=>{
    const h=(end-V0)/20000;
    let work=0;
    for (let i=0;i<20000;i++) work+=h*p0*(V0/(V0+(i+.5)*h))**exponent;
    return work;
  };
  assert.ok(Math.abs(numerical(4,1)-138.6294)<.001);
  assert.ok(Math.abs(numerical(4,gamma)-121.0709)<.001);
  assert.ok(Math.abs(numerical(1,gamma)+159.754)<.001);
  const endpointPressure=p0*(V0/4)**gamma;
  assert.equal((300*(endpointPressure*4)/(p0*V0)).toFixed(1),'227.4');
  assert.deepEqual(unit.questions.map(({choices,answer})=>choices[answer]),['约 138.6 J','227.4 K','W=0，ΔT=0']);
});

test('对两束正交入射光逐层投影并单独计算线偏振输入', () => {
  const unit=units.find(u=>u.chapterId==='physics-wave-optics-polarization');
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
  const project=(a,d)=>d.map(component=>component*dot(a,d));
  const intensity=(wave,angle)=>{
    const axes=[[1,0],[Math.cos(angle),Math.sin(angle)],[0,1]];
    const last=axes.reduce(project,wave);
    return dot(last,last);
  };
  const unpolarized=(I,angle)=>intensity([Math.sqrt(I/2),0],angle)+intensity([0,Math.sqrt(I/2)],angle);
  assert.ok(Math.abs(unpolarized(100,Math.PI/4)-12.5)<1e-10);
  assert.ok(Math.abs(unpolarized(80,Math.PI/6)-unpolarized(80,Math.PI/3))<1e-10);
  assert.ok(Math.abs(intensity([Math.sqrt(80),0],Math.PI/4)-20)<1e-10);
  assert.deepEqual(unit.questions.map(({choices,answer})=>choices[answer]),['12.5 W/m²','不变','20 W/m²']);
});

test('用角动量冲量账和转速平方分别核算同轴接合', () => {
  const unit=units.find(u=>u.chapterId==='physics-rotation-angular-momentum');
  const finish=(i1,i2,w1,w2,impulse=0)=>{
    const initial=i1*w1**2/2+i2*w2**2/2;
    const velocity=(i1*w1+i2*w2+impulse)/(i1+i2);
    return [velocity,initial-(i1+i2)*velocity**2/2];
  };
  assert.deepEqual(finish(.02,.02,10,-10),[0,2]);
  const [w, loss]=finish(.04,.02,12,0);
  assert.ok(Math.abs(w-8)<1e-10);
  assert.ok(Math.abs(loss-.96)<1e-10);
  assert.ok(Math.abs(finish(.04,.02,12,0,-.06)[0]-7)<1e-10);
  assert.deepEqual(unit.questions.map(({choices,answer})=>choices[answer]),['8 rad/s','2 J','7 rad/s']);
});
