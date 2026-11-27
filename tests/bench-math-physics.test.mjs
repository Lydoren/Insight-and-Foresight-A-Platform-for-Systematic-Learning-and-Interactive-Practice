import test from 'node:test';
import assert from 'node:assert/strict';
import { definitions, models, visuals, integratingFactor, spinAnalyzer } from '../src/labs/bench-math-physics.js';
const near = (actual, expected, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);

function advance(rhs, initial, start, end, n = 2000) {
  const h = (end - start) / n;
  let y = initial;
  for (let i = 0; i < n; i++) {
    const t = start + i * h, k1 = rhs(t, y), k2 = rhs(t + h / 2, y + h * k1 / 2);
    const k3 = rhs(t + h / 2, y + h * k2 / 2), k4 = rhs(t + h, y + h * k3);
    y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
  }
  return y;
}
test('两实验定义可调整、拥有真实阶段，尚未推演的结果不提前显示', () => {
  for (const id of Object.keys(models)) {
    assert.ok(definitions[id].fields.length >= 2);
    const r = models[id]();
    assert.equal(r.step, 0); assert.ok(r.totalSteps > 3);
  }
  assert.equal(integratingFactor({}, 12).trace.length, 13);
  assert.ok(integratingFactor({}, 12).trace.every(x => x.time <= 1.2));
  const initial = spinAnalyzer();
  assert.equal(initial.finalPlus, null); assert.equal(initial.retained, null);
  assert.deepEqual(initial.branches, []); assert.equal(initial.directPlus, null);
  assert.equal(spinAnalyzer({}, 4).overallPlus, null);
  assert.ok(spinAnalyzer({}, 4).branches.every(b => b.conditionalPlus !== null && b.jointPlus === null));
});
test('积分因子默认与零衰减边界、零输入和极小系数稳定', () => {
  const r = integratingFactor({}, 60);
  near(r.value, 4 - 3 * Math.exp(-3)); near(r.mu, Math.exp(3));
  near(r.accumulated, 4 * (Math.exp(3) - 1)); near(r.naive, 13);
  for (const input of ['constant', 'ramp', 'pulse']) {
    const zero = integratingFactor({ decay: 0, input }, 60);
    near(zero.value, zero.naive); near(zero.mu, 1);
    near(integratingFactor({ decay: 1e-12, input }, 60).value, zero.value, 1e-8);
    const free = integratingFactor({ decay: .7, initial: -2, amplitude: 0, input }, 40);
    near(free.value, -2 * Math.exp(-2.8));
  }
});
test('三种输入的解析轨迹与独立RK4时域推进相符，有限输入切换连续', () => {
  for (const k of [0, .5, 1.5]) for (const amplitude of [0, 2, 6]) for (const initial of [-2, 1, 6]) {
    for (const input of ['constant', 'ramp', 'pulse']) {
      let value = initial;
      if (input === 'pulse') {
        value = advance((t, y) => -k * y, value, 0, 1);
        value = advance((t, y) => amplitude - k * y, value, 1, 3);
        value = advance((t, y) => -k * y, value, 3, 6);
      } else value = advance((t, y) => (input === 'constant' ? amplitude : amplitude * t / 6) - k * y, value, 0, 6);
      const result = integratingFactor({ decay: k, amplitude, initial, input }, 60);
      near(result.value, value, 1e-8);
      assert.ok(result.checks.every(c => c.pass));
    }
  }
  const pulse = { input: 'pulse', decay: .5, initial: 1, amplitude: 2 };
  near(integratingFactor(pulse, 10).value, Math.exp(-.5));
  const closing = integratingFactor(pulse, 30);
  near(closing.value, Math.exp(-1.5) + 4 * (1 - Math.exp(-1)));
  assert.equal(closing.q, 0);
  near(integratingFactor(pulse, 31).value, closing.value * Math.exp(-.05));
});

function spinor(angle, sign = 1) {
  const a = angle * Math.PI / 360;
  return sign === 1 ? [Math.cos(a), Math.sin(a)] : [-Math.sin(a), Math.cos(a)];
}
const projection = (a, b) => (a[0] * b[0] + a[1] * b[1]) ** 2;
test('自旋默认z→x→z、筛选与绕过第一分析器有不同且可核算的概率', () => {
  const all = spinAnalyzer({}, 6);
  near(all.retained, 1); near(all.finalPlus, .5); near(all.overallPlus, .5); near(all.directPlus, 1);
  near(all.stateAfterFirst.x, 0); near(all.stateAfterFirst.z, 0);
  const plus = spinAnalyzer({ selection: 'plus' }, 6);
  near(plus.retained, .5); near(plus.finalPlus, .5); near(plus.overallPlus, .25);
  near(spinAnalyzer({ selection: 'bypass' }, 6).finalPlus, 1);
  const impossible = spinAnalyzer({ preparation: 180, firstAngle: 0, selection: 'plus' }, 6);
  assert.equal(impossible.retained, 0); assert.equal(impossible.finalPlus, null);
  assert.equal(impossible.stateAfterFirst, null); assert.equal(impossible.overallPlus, 0);
  assert.equal(impossible.branches[0].conditionalPlus, null);
  assert.equal(impossible.branches[0].state, null);
  assert.ok(impossible.checks.every(c => c.pass));
});
test('顺序投影由独立二维自旋振幅核对，保留率与最终条件概率不混淆', () => {
  for (const preparation of [0, 30, 90, 180]) for (const firstAngle of [0, 45, 90, 180]) for (const finalAngle of [0, 60, 90, 180]) {
    for (const selection of ['all', 'plus', 'bypass']) {
      const prepared = spinor(preparation), final = spinor(finalAngle);
      let retained = 0, jointPlus = 0;
      if (selection === 'bypass') { retained = 1; jointPlus = projection(prepared, final); }
      else for (const sign of [1, -1]) {
        const first = spinor(firstAngle, sign), firstProbability = projection(prepared, first);
        if (selection === 'all' || sign === 1) {
          retained += firstProbability;
          jointPlus += firstProbability * projection(first, final);
        }
      }
      const r = spinAnalyzer({ preparation, firstAngle, finalAngle, selection }, 6);
      near(r.retained, retained); near(r.overallPlus, jointPlus);
      if (retained > 1e-12) near(r.finalPlus, jointPlus / retained);
      else assert.equal(r.finalPlus, null);
      assert.ok(r.checks.every(c => c.pass));
    }
  }
});
test('重复同轴测量与测量后混合态符合边界，输入帧与参数有限化', () => {
  for (const angle of [0, 30, 90, 180]) {
    const r = spinAnalyzer({ preparation: angle, firstAngle: angle, finalAngle: angle }, 6);
    near(r.finalPlus, 1);
    const filtered = spinAnalyzer({ firstAngle: angle, finalAngle: angle, selection: 'plus' }, 6);
    if (filtered.retained > 0) near(filtered.finalPlus, 1);
  }
  assert.equal(spinAnalyzer({}, -8).step, 0);
  assert.equal(spinAnalyzer({}, 99).step, 6);
  assert.equal(integratingFactor({}, NaN).step, 0);
  assert.equal(integratingFactor({ decay: Infinity }, 60).k, .5);
  assert.ok(spinAnalyzer({ firstAngle: NaN }, 6).checks.every(c => c.pass));
});
test('两张实验图使用独立参考底图与真实当前结果，不泄漏未推演的概率', () => {
  for (const [id, parameters] of [
    ['integratingFactor', {}], ['integratingFactor', { decay: 0, input: 'pulse', initial: -2 }],
    ['integratingFactor', { decay: 1.5, amplitude: 6, input: 'ramp' }],
    ['spinAnalyzer', {}], ['spinAnalyzer', { selection: 'bypass' }],
    ['spinAnalyzer', { selection: 'plus', preparation: 180, firstAngle: 0 }]
  ]) {
    for (const frame of [0, 3, 6, 60]) {
      const r = models[id](parameters, frame), svg = visuals[id](parameters, r);
      assert.ok(svg.includes(`./assets/bench-${id}.jpg`));
      assert.ok(svg.includes('role="img"') && svg.includes('viewBox="0 0 800 480"'));
      assert.ok(!/NaN|undefined|Infinity/.test(svg));
    }
  }
  const early = visuals.spinAnalyzer({}, spinAnalyzer({}, 0));
  assert.ok(early.includes('保留者中最终正结果概率—'));
  const empty = visuals.spinAnalyzer({}, spinAnalyzer({ selection: 'plus', preparation: 180, firstAngle: 0 }, 6));
  assert.ok(empty.includes('条件概率未定义'));
  const current = integratingFactor({}, 10);
  const graph = visuals.integratingFactor({}, current);
  assert.ok(graph.includes('当前1秒') && !graph.includes('当前6秒'));
});
