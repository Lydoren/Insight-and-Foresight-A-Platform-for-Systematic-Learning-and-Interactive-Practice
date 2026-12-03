import test from 'node:test';
import assert from 'node:assert/strict';
import { units } from '../src/content/core-gap-math.js';
import { courses, knowledge, questions } from '../src/content/index.js';
import { matchKnowledgeNodes } from '../src/tools/knowledge-search.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

const near = (actual, expected, tolerance = 1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

// Composite Simpson quadrature is independent of the antiderivatives in the text.
function integrate(f, a, b, n = 4000) {
  const h = (b - a) / n;
  let sum = f(a) + f(b);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(a + i * h);
  return sum * h / 3;
}

// Integrate the second-order equation as a first-order system, without its roots.
function rk4(a, b, forcing, y0, v0, end, count = 2000) {
  const h = end / count;
  let y = y0, v = v0;
  const f = (t, state) => [state[1], forcing(t) - a * state[1] - b * state[0]];
  for (let i = 0; i < count; i++) {
    const t = i * h, s = [y, v];
    const k1 = f(t, s);
    const k2 = f(t + h / 2, s.map((x, j) => x + h * k1[j] / 2));
    const k3 = f(t + h / 2, s.map((x, j) => x + h * k2[j] / 2));
    const k4 = f(t + h, s.map((x, j) => x + h * k3[j]));
    [y, v] = s.map((x, j) => x + h * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6);
  }
  return [y, v];
}

test('所有数学深入单元绑定真实数学章节，保留旧单元次序且都有三例三题', () => {
  assert.equal(units.length, 25);
  assert.deepEqual(units.slice(0, 3).map(unit => unit.chapterId), [
    'calculus-integral', 'math-random-variables-continuous-cdf', 'ode-case'
  ]);
  const actual = new Set(courses.filter(c => c.subject === 'math').flatMap(c => c.chapters.map(ch => ch.id)));
  const prompts = new Set();
  for (const unit of units) {
    assert.ok(actual.has(unit.chapterId));
    assert.ok(unit.body.length >= 5 && unit.steps.length >= 9);
    for (const marker of ['例一', '例二', '例三']) assert.ok(unit.body.some(p => p.includes(marker)));
    assert.ok(unit.formula && unit.counterexample);
    assert.equal(unit.questions.length, 3);
    for (const q of unit.questions) {
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices).size, 4);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
      assert.ok(q.explanation.length > 35);
      assert.ok(!prompts.has(q.prompt));
      prompts.add(q.prompt);
    }
  }
});

test('分部积分三个例子由独立数值积分及端点极限核算', () => {
  near(integrate(x => x * Math.exp(x), 0, 1), 1);
  near(integrate(x => x * x * Math.exp(x), 0, 1), Math.E - 2);
  near(integrate(x => x === 0 ? 0 : x * x * Math.log(x), 0, 1), -1 / 9);
  // Substitution x=e^-s gives a regular integral plus an explicitly bounded tail.
  for (const p of [-.5, 0, 1, 2]) {
    const rate = p + 1, end = 60 / rate;
    const tail = -Math.exp(-rate * end) * (end / rate + 1 / rate ** 2);
    near(integrate(s => -s * Math.exp(-rate * s), 0, end, 12000) + tail,
      -1 / rate ** 2, 2e-10);
  }
  const endpoint = s => -s * Math.exp(-3 * s);
  assert.ok(Math.abs(endpoint(12)) < Math.abs(endpoint(6)));
  assert.ok(Math.abs(endpoint(12)) < 1e-13);
  assert.ok(Math.E - 2 > 0 && Math.E - 2 < 1);
});

test('分部积分新题单独验算，并区分反常积分发散与未定义的端点', () => {
  const qs = units[0].questions;
  assert.equal(qs[0].choices[qs[0].answer], '(e²+1)/4');
  near(integrate(x => x * Math.exp(2 * x), 0, 1), (Math.exp(2) + 1) / 4);
  assert.equal(qs[1].answer, 0);
  near(integrate(x => x === 0 ? 0 : x * Math.log(x), 0, 1, 20000), -1 / 4, 1e-9);
  assert.equal(qs[2].answer, 2);
  // For p=-1, substitution x=e^-s makes truncation exactly -∫_0^R s ds.
  for (const r of [1, 4, 16]) near(integrate(s => -s, 0, r), -r * r / 2);
  assert.ok(-(16 ** 2) / 2 < -(4 ** 2) / 2);
});

test('三角形联合密度的边缘、条件、全概率与协方差可相互核验', () => {
  near(integrate(x => 2 * x, 0, 1), 1);
  near(integrate(y => 2 * (1 - y), 0, 1), 1);
  near(integrate(() => 1 / .6, 0, .2), 1 / 3);
  near(integrate(y => y / .6, 0, .6), .3);
  near(integrate(() => 1 / .75, .5, 1), 2 / 3);
  const marginal = integrate(y => 2 * (1 - y), 0, .5);
  const conditioned = integrate(x => 2 * x, 0, .5) + integrate(() => 1, .5, 1);
  near(marginal, 3 / 4); near(conditioned, marginal);
  const ex = integrate(x => x * 2 * x, 0, 1);
  const ey = integrate(y => y * 2 * (1 - y), 0, 1);
  // Integrating xy against constant joint density in its true triangular support.
  const exy = integrate(x => integrate(y => 2 * x * y, 0, x, 20), 0, 1, 400);
  near(ex, 2 / 3); near(ey, 1 / 3); near(exy, 1 / 4);
  near(exy - ex * ey, 1 / 36);
  assert.ok(2 * .25 * 2 * (1 - .75) > 0); // product marginals, joint is zero at (.25,.75)
});

test('三道联合密度新题使用实际支持区域和条件归一化', () => {
  const qs = units[1].questions;
  assert.equal(qs[0].choices[qs[0].answer], '3/8');
  near(integrate(x => integrate(y => x + y, 0, 1, 20), 0, 1, 20), 1);
  const givenX = integrate(y => .5 + y, 0, 1);
  near(integrate(y => (.5 + y) / givenX, 0, .5), 3 / 8);
  assert.equal(qs[1].choices[qs[1].answer], '1/2');
  near(integrate(() => 2, .75, 1) / integrate(() => 2, .5, 1), 1 / 2);
  assert.equal(qs[2].choices[qs[2].answer], '1/2');
  near(integrate(x => 2 * Math.min(x, 1 - x), 0, 1), 1 / 2);
});

test('二阶方程三例和三道新题与直接RK4求解轨迹及初始导数一致', () => {
  const cases = [
    [-3, 2, () => 0, 1, 0, t => [2 * Math.exp(t) - Math.exp(2 * t), 2 * Math.exp(t) - 2 * Math.exp(2 * t)]],
    [2, 1, () => 0, 1, 0, t => [(1 + t) * Math.exp(-t), -t * Math.exp(-t)]],
    [0, 1, Math.sin, 0, 0, t => [(Math.sin(t) - t * Math.cos(t)) / 2, t * Math.sin(t) / 2]],
    [-5, 6, () => 0, 1, 0, t => [3 * Math.exp(2 * t) - 2 * Math.exp(3 * t), 6 * Math.exp(2 * t) - 6 * Math.exp(3 * t)]],
    [4, 4, () => 0, 1, -1, t => [(1 + t) * Math.exp(-2 * t), (-1 - 2 * t) * Math.exp(-2 * t)]],
    [0, 4, t => Math.cos(2 * t), 0, 0, t => [t * Math.sin(2 * t) / 4, Math.sin(2 * t) / 4 + t * Math.cos(2 * t) / 2]]
  ];
  for (const [a, b, forcing, y0, v0, exact] of cases) {
    const initial = exact(0);
    near(initial[0], y0); near(initial[1], v0);
    for (const end of [.25, .75, 1.5]) {
      const result = rk4(a, b, forcing, y0, v0, end);
      const expected = exact(end);
      near(result[0], expected[0], 1e-8);
      near(result[1], expected[1], 1e-8);
    }
  }
  assert.deepEqual(units[2].questions.map(q => q.choices[q.answer]),
    ['3e²ᵗ−2e³ᵗ', '(1+t)e⁻²ᵗ', 't sin(2t)/4']);
});

test('二阶初值唯一性不能误作两点边界唯一性，共振试探需要独立项', () => {
  for (const amplitude of [-3, 0, 2]) {
    const y = t => amplitude * Math.sin(t);
    near(y(0), 0); near(y(Math.PI), 0);
  }
  // Numerical initial-value solutions also all return to zero at t=pi,
  // despite their different initial velocities; no choice produces endpoint 1.
  for (const velocity of [-3, 0, 2]) {
    near(rk4(0, 1, () => 0, 0, velocity, Math.PI)[0], 0, 1e-9);
  }
  const unit = units[2];
  assert.match(unit.counterexample, /无穷多个解/);
  assert.match(unit.counterexample, /无解/);
  assert.match(unit.body.join(''), /α±iβ/);
  assert.match(unit.body.join(''), /阻尼/);
});

function evolve(rhs, initial, start, end, count = 4000) {
  const h = (end - start) / count;
  let state = [...initial];
  for (let i = 0; i < count; i++) {
    const t = start + i * h;
    const k1 = rhs(t, state);
    const k2 = rhs(t + h / 2, state.map((v, j) => v + h * k1[j] / 2));
    const k3 = rhs(t + h / 2, state.map((v, j) => v + h * k2[j] / 2));
    const k4 = rhs(t + h, state.map((v, j) => v + h * k3[j]));
    state = state.map((v, j) => v + h * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6);
  }
  return state;
}

test('部分分式的三例与新题由原有理函数直接积分核算', () => {
  near(integrate(x => (3 * x + 5) / ((x + 1) * (x + 2)), 0, 1), Math.log(6));
  near(integrate(x => 1 / (x * (x + 1) ** 2), 1, 2), Math.log(4 / 3) - 1 / 6);
  near(integrate(x => (x * x + 1) / (x * x - 1), 2, 3), 1 + Math.log(3 / 2));
  for (const x of [-3, -.5, .2, 1, 4]) {
    near(1 / (x * (x + 1) ** 2), 1 / x - 1 / (x + 1) - 1 / (x + 1) ** 2);
  }
  const qs = units[3].questions;
  assert.equal(qs[0].choices[qs[0].answer], 'ln(4/3)');
  near(integrate(x => 1 / ((x + 1) * (x + 2)), 0, 1), Math.log(4 / 3));
  assert.equal(qs[1].choices[qs[1].answer], 'ln2+1/2');
  near(integrate(x => (x + 2) / (x + 1) ** 2, 0, 1), Math.log(2) + .5);
  assert.equal(qs[2].answer, 3);
  // Single-sided truncations grow in magnitude, even though symmetric sums cancel.
  for (const epsilon of [.1, .03, .01]) {
    const left = integrate(x => 1 / (x - 1), 0, 1 - epsilon, 10000);
    const right = integrate(x => 1 / (x - 1), 1 + epsilon, 2, 10000);
    near(left, Math.log(epsilon), 5e-9);
    near(right, -Math.log(epsilon), 5e-9);
    near(left + right, 0, 5e-9);
  }
});

test('三角换元的根式面积、对数积分与反常端点独立核算', () => {
  near(integrate(x => Math.sqrt(4 - x * x), 0, 1), Math.PI / 3 + Math.sqrt(3) / 2);
  near(integrate(x => 1 / Math.sqrt(1 + x * x), 0, 1), Math.log(1 + Math.sqrt(2)));
  // x=2+u² removes the endpoint singularity without the lesson's trigonometric change.
  near(integrate(u => 2 / ((2 + u * u) * Math.sqrt(4 + u * u)), 0, Math.sqrt(2)), Math.PI / 6);
  const qs = units[4].questions;
  assert.equal(qs[0].choices[qs[0].answer], '2π/3+√3/2');
  near(integrate(x => Math.sqrt(4 - x * x), 0, Math.sqrt(3)), 2 * Math.PI / 3 + Math.sqrt(3) / 2);
  assert.equal(qs[1].choices[qs[1].answer], 'ln(2+√3)');
  near(integrate(x => 1 / Math.sqrt(1 + x * x), 0, Math.sqrt(3)), Math.log(2 + Math.sqrt(3)));
  assert.equal(qs[2].answer, 3);
  for (const theta of [Math.PI / 6, 5 * Math.PI / 6]) {
    near(Math.sqrt(4 - (2 * Math.sin(theta)) ** 2), 2 * Math.abs(Math.cos(theta)));
  }
  assert.ok(2 * Math.cos(5 * Math.PI / 6) < 0);
});

test('积分因子结果由原方程逐步推进核验，浓度与质量状态保持一致', () => {
  near(evolve((t, [y]) => [6 - 2 * y], [1], 0, Math.log(2))[0], 2.5);
  near(evolve((t, [y]) => [t - y / t], [2], 1, 2)[0], 13 / 6);
  const mass = evolve((t, [m]) => [6 - m / (10 + t)], [20], 0, 10)[0];
  const concentration = evolve((t, [c]) => [(6 - 2 * c) / (10 + t)], [2], 0, 10)[0];
  near(mass, 55); near(concentration, 2.75); near(mass / 20, concentration);
  const qs = units[5].questions;
  assert.equal(qs[0].choices[qs[0].answer], '2+2e⁻³ᵗ');
  for (const t of [.2, 1, 2]) near(evolve((t, [y]) => [6 - 3 * y], [4], 0, t)[0], 2 + 2 * Math.exp(-3 * t));
  assert.equal(qs[1].answer, 2);
  near(evolve((t, [y]) => [t + y / t], [2], 1, 2)[0], 6);
  assert.equal(qs[2].choices[qs[2].answer], 'c′=(6−2c)/(10+t)');
  // Omitting volume change gives a different derivative even at the initial time.
  near((6 - 2 * 2) / 10, .2);
  assert.notEqual((6 - 2) / 10, .2);
});

test('参数变易在非多项式输入、共振与变系数方程中的例子和题目可复算', () => {
  for (const t of [.2, .7, 1]) {
    const first = rk4(0, 1, x => 1 / Math.cos(x), 0, 0, t);
    near(first[0], Math.cos(t) * Math.log(Math.cos(t)) + t * Math.sin(t));
    near(first[1], -Math.sin(t) * Math.log(Math.cos(t)) + t * Math.cos(t));
    const second = rk4(0, -1, Math.exp, 0, 0, t);
    near(second[0], (t / 2 - .25) * Math.exp(t) + .25 * Math.exp(-t));
    near(second[1], (t / 2 + .25) * Math.exp(t) - .25 * Math.exp(-t));
  }
  const variable = evolve((t, [y, v]) => [v, t + 2 * y / (t * t)], [1, 0], 1, 2);
  near(variable[0], 19 / 8); near(variable[1], -3 / 16 + 3);
  const qs = units[6].questions;
  assert.equal(qs[0].answer, 1);
  for (const t of [.2, .7, 1.4]) {
    near(rk4(0, 1, x => Math.cos(2 * x), 0, 0, t)[0], (Math.cos(t) - Math.cos(2 * t)) / 3);
  }
  assert.equal(qs[1].choices[qs[1].answer], 't⁴/10');
  for (const t of [.5, 1, 2, 3]) near(t * t * (12 * t * t / 10) - 2 * t ** 4 / 10, t ** 4);
  assert.equal(qs[2].answer, 0);
  for (const t of [.2, .7, 1.4]) {
    near(Math.exp(t) * 2 * Math.exp(t) - Math.exp(t) * 2 * Math.exp(t), 0);
    near(t * t * (-1 / (t * t)) - 2 * t / t, -3);
  }
});

test('拉普拉斯初值与分段响应以时域积分、衔接和总体面积交叉核对', () => {
  for (const t of [.2, .7, 2]) near(evolve((x, [y]) => [3 - 2 * y], [1], 0, t)[0], 1.5 - .5 * Math.exp(-2 * t));
  const delayed = evolve((t, [y, v]) => [v, 1 - y], [0, 0], Math.PI, 2 * Math.PI);
  near(delayed[0], 2); near(delayed[1], 0);
  const atClosing = evolve((t, [y]) => [1 - y], [0], 1, 3)[0];
  near(atClosing, 1 - Math.exp(-2));
  near(evolve((t, [y]) => [-y], [atClosing], 3, 5)[0], (1 - Math.exp(-2)) * Math.exp(-2));
  const openArea = integrate(t => 1 - Math.exp(-(t - 1)), 1, 3);
  const closeArea = integrate(t => (1 - Math.exp(-2)) * Math.exp(-(t - 3)), 3, 33);
  near(openArea + closeArea, 2);
  const qs = units[7].questions;
  assert.equal(qs[0].choices[qs[0].answer], '(2s+5)/(s²+3s+2)');
  for (const s of [1, 2, 4]) {
    near(integrate(t => Math.exp(-s * t) * (3 * Math.exp(-t) - Math.exp(-2 * t)), 0, 30, 30000), (2 * s + 5) / (s * s + 3 * s + 2));
  }
  const q1at0 = [3 - 1, -3 + 2];
  assert.deepEqual(q1at0, [2, -1]);
  assert.equal(qs[1].answer, 1);
  for (const s of [.5, 1, 3]) {
    near(integrate(t => t * Math.exp(-s * t), 2, 100, 24000), Math.exp(-2 * s) * (1 / s ** 2 + 2 / s));
  }
  assert.equal(qs[2].answer, 3);
  const afterOpen = evolve((t, [y]) => [1 - 2 * y], [0], 1, 2)[0];
  near(evolve((t, [y]) => [-2 * y], [afterOpen], 2, 3)[0], (1 - Math.exp(-2)) * Math.exp(-2) / 2);
});

test('数学深入单元均经公共入口导出，图谱搜索和学习链接精确指向单元', () => {
  const allEntries = buildSearchIndex({ courses, knowledge, questions, projects: [], labs: {} });
  const mathTopics = courses.filter(c => c.subject === 'math').flatMap(c =>
    c.chapters.flatMap(ch => (ch.topics || []).map(unit => ({ c, ch, unit }))));
  const topicIds = [];
  for (const raw of units) {
    const item = mathTopics.find(x => x.ch.id === raw.chapterId && x.unit.title === raw.title);
    assert.ok(item, `missing public unit: ${raw.title}`);
    const { c, ch, unit } = item;
    topicIds.push(unit.id);
    const hash = '#/learn/' + c.id + '/' + ch.id + '/' + unit.id;
    assert.ok(searchIndex(allEntries, unit.title).some(hit => hit.href === hash), hash);
    assert.ok(matchKnowledgeNodes(knowledge, courses, { query: unit.title })
      .some(node => node.chapterId === ch.id && node.topics?.some(t => t.id === unit.id)));
    raw.questions.forEach((q, i) => {
      const actual = questions.find(entry => entry.id === 'q-' + unit.id + '-' + (i + 1));
      assert.ok(actual);
      assert.equal(actual.chapterId, ch.id);
      assert.equal(actual.concept, ch.concepts[0]);
      assert.deepEqual([actual.prompt, actual.choices, actual.answer, actual.explanation],
        [q.prompt, q.choices, q.answer, q.explanation]);
    });
  }
  assert.equal(new Set(topicIds).size, 25);
  assert.deepEqual(topicIds.slice(0, 3), [
    'topic-calculus-integral-1', 'topic-math-random-variables-continuous-cdf-1', 'topic-ode-case-1'
  ]);
  assert.deepEqual(topicIds.slice(3), [
    'topic-calculus-integral-2', 'topic-math-calculus-transfer-1', 'topic-ode-separation-1', 'topic-ode-case-2', 'topic-ode-case-3',
    'topic-linear-system-1', 'topic-linear-transform-1', 'topic-math-real-analysis-cauchy-series-1',
    'topic-math-real-analysis-uniform-convergence-1', 'topic-ode-equilibrium-1', 'topic-ode-euler-1',
    'topic-math-numerical-linear-temperature-model-verification-1', 'topic-numerical-case-1',
    'topic-math-fourier-harmonic-acceptance-case-1', 'topic-math-numerical-linear-conditioning-and-perturbation-1', 'topic-numerical-integral-1',
    'topic-math-numerical-linear-sequential-and-sparse-updates-1', 'topic-math-markov-first-passage-time-1',
    'topic-math-measure-convergence-theorems-1', 'topic-math-numerical-transfer-1',
    'topic-math-complex-analysis-laurent-and-residues-1', 'topic-math-combinatorics-recurrence-states-1'
  ]);
});

const answerText = ({ choices, answer }) => choices[answer];

// Independently fit a dense linear system to the original constraints.
function solveRows(rows) {
  const matrix = rows.map(row => [...row]);
  for (let pivot = 0; pivot < rows.length; pivot++) {
    const best = matrix.reduce((bestRow, row, i) => i >= pivot &&
      Math.abs(row[pivot]) > Math.abs(matrix[bestRow][pivot]) ? i : bestRow, pivot);
    [matrix[best], matrix[pivot]] = [matrix[pivot], matrix[best]];
    const divisor = matrix[pivot][pivot];
    assert.ok(Math.abs(divisor) > 1e-12);
    matrix[pivot] = matrix[pivot].map(value => value / divisor);
    for (let i = 0; i < rows.length; i++) {
      if (i === pivot) continue;
      const factor = matrix[i][pivot];
      matrix[i] = matrix[i].map((value, j) => value - factor * matrix[pivot][j]);
    }
  }
  return matrix.map(row => row.at(-1));
}

test('对离散方程独立消元，分别核对网格误差、残差和非零边界', () => {
  function grid(segments, left = 0, right = 0) {
    const h = 1 / segments;
    const rows = Array.from({ length: segments - 1 }, (_, i) => {
      const coefficients = Array.from({ length: segments - 1 }, (_, j) =>
        i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0);
      return [...coefficients, h ** 2 * 12 * ((i + 1) * h) ** 2
        + (i === 0 ? left : 0) + (i === segments - 2 ? right : 0)];
    });
    const values = [left, ...solveRows(rows), right];
    const error = Math.max(...values.map((value, i) => {
      const x = i * h;
      return Math.abs(value - (x - x ** 4 + left * (1 - x) + right * x));
    }));
    const residual = Math.max(...values.slice(1, -1).map((value, i) =>
      Math.abs(12 * ((i + 1) * h) ** 2 - (2 * value - values[i] - values[i + 2]) / h ** 2)));
    return { values, error, residual };
  }
  const results = [2, 4, 8, 16].map(size => grid(size));
  near(results[0].error, .0625);
  for (let i = 0; i < results.length; i++) {
    near(results[i].residual, 0, 5e-11);
    if (i > 0) near(results[i - 1].error / results[i].error, 4);
  }
  const unit = units.find(entry => entry.chapterId === 'math-numerical-linear-temperature-model-verification');
  near(results[2].values[4], Number(answerText(unit.questions[0])));
  const candidate = results[0].values[1] + .001;
  const residual = Math.abs(3 - 2 * candidate / .25);
  near(residual, .008);
  near(Math.abs(candidate - results[0].values[1]), Number(answerText(unit.questions[1])));
  near(grid(2, 2, 4).values[1], Number(answerText(unit.questions[2])));
  near(grid(4, 1, 3).error, results[1].error);
});

test('从分段三次多项式的约束独立拟合，复算过冲和边界条件', () => {
  function fit(values, slopes) {
    const [a, b, c] = values;
    const rows = [
      [1, 0, 0, 0, 0, 0, 0, 0, a],
      [1, 1, 1, 1, 0, 0, 0, 0, b],
      [0, 0, 0, 0, 1, 0, 0, 0, b],
      [0, 0, 0, 0, 1, 1, 1, 1, c],
      [0, 1, 2, 3, 0, -1, 0, 0, 0],
      [0, 0, 2, 6, 0, 0, -2, 0, 0],
      slopes ? [0, 1, 0, 0, 0, 0, 0, 0, slopes[0]] : [0, 0, 2, 0, 0, 0, 0, 0, 0],
      slopes ? [0, 0, 0, 0, 0, 1, 2, 3, slopes[1]] : [0, 0, 0, 0, 0, 0, 2, 6, 0],
    ];
    return solveRows(rows);
  }
  const sample = (coefficients, local) =>
    coefficients.reduce((total, coefficient, power) => total + coefficient * local ** power, 0);
  const counterexample = fit([0, 1, 1]);
  const unit = units.find(entry => entry.chapterId === 'numerical-case');
  near(2 * fit([0, 2, 0])[6], Number(answerText(unit.questions[0]).replace('−', '-')));
  near(sample(fit([0, 1, 0]).slice(0, 4), .5), .6875);
  near(sample(counterexample.slice(4), .5), parseFloat(answerText(unit.questions[1])));
  near(sample(fit([0, 1, 8]).slice(0, 4), .5), -.0625);
  near(sample(fit([0, 1, 8], [0, 12]).slice(0, 4), .5), .125);
  assert.equal(answerText(unit.questions[2]), '分别指定两端的一阶导数');
});
const sensor = ([a, b, c, d]) => [a + b + 2*c, b + c - d, a + 2*b + 3*c - d];
const dot = (left, right) => left.reduce((sum, x, i) => sum + x * right[i], 0);

test('子空间构基允许从实际向量反解坐标，并区分仿射平移', () => {
  const unit = units.find(x => x.chapterId === 'linear-system');
  assert.deepEqual(sensor([-1, -1, 1, 0]), [0, 0, 0]);
  assert.deepEqual(sensor([-1, 1, 0, 1]), [0, 0, 0]);
  for (const [x, y, z, w] of [[0,0,0,0], [-5,2,-8,12], [5,-2,0.5,-1.5]]) {
    const k = [-(z+w), w-z, z, w];
    assert.deepEqual(sensor(k), [0, 0, 0]);
    assert.deepEqual([k[0]+x+z+w, k[1]+y+z-w, k[2], k[3]], [x, y, z, w]);
  }
  const normal = [1,2,-1];
  const [first,second] = [[-2,1,0], [1,0,1]];
  assert.equal(dot(normal,first),0);
  assert.equal(dot(normal,second),0);
  assert.equal(dot(normal,[1,0,0]),1);
  const p = (t,a,b) => a*(t-1) + b*(t*t-t);
  assert.equal(p(1,7,-2),0);
  assert.equal(p(2,0,1),2);
  assert.equal(p(0,1,0),-1);
  assert.deepEqual(unit.questions.map(answerText), ['(−2,1,0) 与 (1,0,1)', 't−1 与 t²−t', '(1,0,0)']);
  assert.match(unit.counterexample, /不含零向量/);
});

test('核像证明把基、可达性和原像对应起来，且能推进到微分算子的特征空间', () => {
  const unit = units.find(x => x.chapterId === 'linear-transform');
  assert.deepEqual(sensor([1,0,0,0]), [1,0,1]);
  assert.deepEqual(sensor([0,1,0,0]), [1,1,2]);
  for (const s of [-2,0,3]) for (const t of [-5,0,4]) {
    assert.deepEqual(sensor([1-s-t,2+t-s,s,t]), [3,2,5]);
  }
  assert.notEqual(4+1,6);
  const differentiate = polynomial => polynomial.slice(1).map((value,index) => value*(index+1));
  assert.deepEqual(differentiate([7,-5,3,1]), [-5,6,3]);
  assert.deepEqual(differentiate(differentiate(differentiate(differentiate([7,-5,3,1])))), []);
  assert.deepEqual(unit.questions.map(answerText), [
    '不可达，因为 6≠4+1', unit.questions[1].choices[1], '核为一维，像为三维，且没有特征基'
  ]);
  const chapter = courses.flatMap(c => c.chapters).find(ch => ch.id === 'linear-transform');
  assert.ok(chapter.topics[0].readingBefore.some(x => x.href === '#/learn/math-linear/linear-system/topic-linear-system-1'));
});

test('级数尾界、根值不规则及交错反例通过实际尾和与成对累加核查', () => {
  const unit = units.find(x => x.chapterId === 'math-real-analysis-cauchy-series');
  const term = n => n**2 / 3**n;
  let omitted = 0;
  for (let n = 9; n <= 100; n++) {
    omitted += term(n);
    assert.ok(term(n + 1) / term(n) <= .5);
  }
  assert.ok(omitted > term(9) && omitted <= 2*term(9));
  for (let n = 2; n <= 40; n++) {
    const sparse = n % 2 ? .75**n : 0;
    near(sparse**(1/n), n % 2 ? .75 : 0);
  }
  let p = 0, q = 0;
  for (let n=1;n<=20000;n++) {
    const row = (-1)**(n-1)/(n+2);
    q += row;
    if (n<=97) p += row;
  }
  assert.ok(Math.abs(q-p)<.01);
  for (const start of [1,2,4,8,16]) {
    let pairs = 0;
    for(let n=start+1;n<=2*start;n++) pairs += 1/n-1/(2*n);
    assert.ok(pairs >= .25);
  }
  assert.deepEqual(unit.questions.map(answerText), [
    '2a₉≈0.00823', '用各项根值的上极限 3/4<1 作判断', '条件收敛，截断到第 97 项的误差不超过 0.01'
  ]);
});

test('幂级数逐项运算在内部与解析表达相符，端点依各级数重查', () => {
  const unit = units.find(x => x.chapterId === 'math-real-analysis-uniform-convergence');
  const terms = (r, transform, count = 1000) =>
    Array.from({ length: count }, (_, i) => transform(r,i+1)).reduce((sum, value) => sum+value, 0);
  for (const r of [-.8,-.3,0,.4,.8]) {
    near(terms(r,(s,n) => s**n/n), -Math.log1p(-r));
    near(terms(r,(s,n) => s**(n-1)/3), 1/(3*(1-r)));
    near(terms(r,(s,n) => 3*s**(n+1)/(n*(n+1))), integrate(t => -Math.log1p(-(t-2)/3), 2, 2+3*r));
  }
  assert.ok(Math.abs(terms(1,(s,n) => 3*s**(n+1)/(n*(n+1)),20000)-3) < 0.00015);
  near(terms(-1,(s,n) => s**n/n,4000), -Math.log(2), 1/4001);
  const upperBound = 1/192;
  for (const r of [-.5,-.25,0,.25,.5]) {
    const tail = -Math.log1p(-r) - terms(r,(s,n) => s**n/n,5);
    assert.ok(Math.abs(tail)<=upperBound);
    if (r===.5) assert.ok(tail>1/384);
  }
  assert.deepEqual(unit.questions.map(answerText), ['R=2，[−1,3]', '[−1,3)', '1/192']);
  const chapter = courses.flatMap(c => c.chapters).find(ch => ch.id === unit.chapterId);
  assert.ok(chapter.topics[0].readingBefore.some(x => x.href.endsWith('/topic-math-real-analysis-cauchy-series-1')));
});


test('用二阶初值求解独立复算鞍点、衰减焦点及重根曲线', () => {
  const phase = units.find(u => u.chapterId === 'ode-equilibrium');
  const [saddleX, saddleV] = rk4(1, -2, () => 0, 1, -1, Math.log(2));
  near(saddleX, 5/6);
  near(saddleV + 2*saddleX, 2);
  for (const t of [.5, Math.PI/2, 2]) {
    const [x, dx] = rk4(2, 5, () => 0, 1, -1, t);
    const y = -(dx+x)/2;
    near(x, Math.exp(-t)*Math.cos(2*t));
    near(y, Math.exp(-t)*Math.sin(2*t));
    near(Math.hypot(x,y), Math.exp(-t));
  }
  const [jordanX, jordanV] = rk4(2, 1, () => 0, 0, 1, 1);
  near(jordanX, Math.exp(-1));
  near(jordanX+jordanV, Math.exp(-1)); // This is the independently recovered y.
  assert.deepEqual(phase.questions.map(answerText), [
    '沿 y=0 衰减，沿 y=3x 增长，为鞍点', '(−e^(−π/2),0)，逆时针', 't e^(−t)'
  ]);
});

test('重复更新状态向量可复算步长边界、固定时刻的误差和中心外旋', () => {
  const step = ([x,y], h, decay=1) => [
    x + h*(-decay*x-2*y), y + h*(2*x-decay*y)
  ];
  const run = (h,n,decay=1) => {
    let state=[1,0];
    for(let i=0;i<n;i++) state = step(state,h,decay);
    return Math.hypot(...state);
  };
  near(run(.2,10),.32768);
  near(run(.1,20),.19687440434072265);
  assert.ok(run(.2,10)>run(.1,20) && run(.1,20)>Math.exp(-2));
  near(run(.4,20),1);
  assert.ok(run(.5,20)>1);
  for (const h of [.01,.2,.5,1]) assert.ok(run(h,1,0)>1);
  near(.01*(-1.5)**4,.050625);
  const euler=units.find(u=>u.chapterId==='ode-euler');
  assert.deepEqual(euler.questions.map(answerText),[
    '0<h<0.2','0.32768','真实保持，欧拉对任意 h>0 增大'
  ]);
  const ch=courses.find(c=>c.id==='math-differential').chapters.find(c=>c.id==='ode-euler');
  assert.ok(ch.topics[0].readingBefore.some(x=>x.href.endsWith('/ode-equilibrium/topic-ode-equilibrium-1')));
});


test('新单元使用实际先修及题库，频域采样、最小二乘和外推可独立复算', () => {
  const find = chapter => units.find(unit => unit.chapterId === chapter);
  const fourier = find('math-fourier-harmonic-acceptance-case');
  const qr = find('math-numerical-linear-conditioning-and-perturbation');
  const quadrature = find('numerical-integral');
  const expected = unit => unit.questions.map(q => q.choices[q.answer]);
  for (const unit of [fourier, qr, quadrature]) {
    const chapter = courses.flatMap(c => c.chapters).find(h => h.id === unit.chapterId);
    const topic = chapter.topics.find(t => t.title === unit.title);
    assert.equal(topic.readingBefore.length, 3);
    assert.equal(questions.filter(q => q.id.startsWith('q-' + topic.id + '-')).length, 3);
  }
  assert.equal(expected(fourier)[0], 'k=7');
  const estimates = Array.from({length:13}, (_, k) => Math.abs(
    Array.from({length:24}, (_, n) => Math.cos(2*Math.PI*n*28/96) * Math.cos(2*Math.PI*n*k/24))
      .reduce((s, v) => s + v, 0)
  ));
  assert.equal(estimates.indexOf(Math.max(...estimates)), 7);
  near(.8 * Array.from({length:16}, (_, n) => Math.sin(Math.PI*n/16)**2).reduce((s, w) => s+w, 0) / 2, 3.2);
  assert.equal(expected(fourier)[1], '0.8');
  assert.equal(expected(fourier)[2], '以 128 Hz 重新采样');
  near(Math.cos(2*Math.PI*30/80), Math.cos(2*Math.PI*50/80));
  assert.notEqual(Math.cos(2*Math.PI*30/128), Math.cos(2*Math.PI*50/128));
  const projection = (9*3 + 2*4) / (3**2 + 4**2);
  near((9-3*projection)**2 + (2-4*projection)**2, +expected(qr)[0]);
  assert.equal(expected(qr)[1], '10⁸');
  const [a, b] = [-20,20];
  assert.equal(expected(qr)[2], '(−20,20)');
  near(a+b, 0);
  near(1e-6*b, 2e-5);
  const trap = (f, n) => Array.from({length:n}, (_, i) => (f(i/n) + f((i+1)/n))/2/n).reduce((s, value) => s+value, 0);
  const [coarse, fine, finer] = [1,2,4].map(n => trap(x => Math.abs(x-.3), n));
  near((coarse-fine)/(fine-finer),3);
  near((4*.515625-.5625)/3, +expected(quadrature)[0]);
  near((2.040-2.010)/3, +expected(quadrature)[1]);
  assert.equal(expected(quadrature)[2], '在折点处分开求积再相加');
});


test('龙格例题按对称插值复算，并核对不在原点的切比雪夫节点', () => {
  const unit=units.find(u=>u.chapterId==='math-numerical-transfer'&&u.title.includes('龙格'));
  const answers=unit.questions.map(({choices,answer})=>choices[answer]);
  const x=.5;
  // Lagrange basis at -1, 0, 1, independent of the even polynomial in the lesson.
  const value=x*(x-1)/52+(1-x*x)+x*(x+1)/52;
  near(value,79/104);
  near(1/(1+25*x*x),4/29);
  near(Math.cos(Math.PI/4),Math.sqrt(2)/2);
  assert.deepEqual(answers,['79/104','±√2/2','在同一组未用于拟合的位置比较误差']);
});

test('沿不同半径积分独立核对洛朗系数', () => {
  const unit=units.find(u=>u.chapterId==='math-complex-analysis-laurent-and-residues');
  const circular=(r)=>integrate(theta=>{
    const a=r*Math.cos(theta)-2,b=r*Math.sin(theta);
    return a/(a*a+b*b);
  },0,2*Math.PI);
  near(circular(1),-Math.PI);
  near(circular(3),0);
  const scaled=(r)=>(1/(r*(r-2))-r**-2)*r**3;
  near(scaled(100000),2,5e-5);
  assert.deepEqual(unit.questions.map(({choices,answer})=>choices[answer]),['−1/2','2','0']);
});

test('对二进制串及按钮路径逐项枚举，复核状态计数和末位筛选', () => {
  const unit=units.find(u=>u.chapterId==='math-combinatorics-recurrence-states');
  const valid=n=>Array.from({length:2**n},(_,i)=>i.toString(2).padStart(n,'0')).filter(s=>!s.includes('11'));
  assert.equal(valid(4).length,8);
  assert.equal(valid(5).filter(s=>s.endsWith('1')).length,5);
  const choicesFrom={A:['A','A','B'],B:['A']};
  const afterTwo=choicesFrom.A.flatMap(next=>choicesFrom[next]);
  assert.equal(afterTwo.filter(state=>state==='A').length,5);
  assert.deepEqual(unit.questions.map(({choices,answer})=>choices[answer]),['8','5','5']);
});
