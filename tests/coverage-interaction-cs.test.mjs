import test from 'node:test';
import assert from 'node:assert/strict';
import { definitions, models, visuals } from '../src/labs/coverage-interaction-cs.js';
import { courses } from '../src/content/index.js';
import { modelFeedback } from '../src/labs/learning-path-feedback.js';

const near = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`);
const rounding = (parameters, step = 5) => models.floatRounding(parameters, step);
const pointing = (parameters, step = 5) => models.pointingTargets(parameters, step);

test('两项定义指向真实章节并遵守工作台的模型、指标和反馈协议', () => {
  assert.deepEqual(Object.keys(definitions), ['floatRounding', 'pointingTargets']);
  for (const [id, definition] of Object.entries(definitions)) {
    const chapter = courses.find(course => course.id === definition.courseId)?.chapters.find(item => item.id === definition.chapterId);
    assert.ok(chapter, id);
    assert.equal(definition.subject, 'cs');
    const result = models[id]({}, 5);
    assert.equal(result.totalSteps, 5);
    for (const [key] of definition.metrics) assert.ok(Number.isFinite(result[key]), id + '.' + key);
    assert.ok(result.checks.length >= 2);
    assert.ok(result.checks.every(item => item.pass));
    assert.match(modelFeedback(result), /当前步骤/);
    assert.match(visuals[id]({}, result), /role="img" aria-label="[^"]+"/);
  }
});

test('半偶舍入覆盖向下、向上和跨指数边界，不能固定向上舍入', () => {
  const low = rounding({ precision: 4, input: 1.3125 });
  assert.equal(low.lower.value, 1.25); assert.equal(low.upper.value, 1.375);
  assert.equal(low.leftDistance, 1 / 16); assert.equal(low.rightDistance, 1 / 16);
  assert.equal(low.tie, true); assert.equal(low.rounded, 1.25); assert.equal(low.error, -1 / 16);
  const high = rounding({ precision: 4, input: 1.4375 });
  assert.equal(high.tie, true); assert.equal(high.rounded, 1.5);
  const carry = rounding({ precision: 4, input: 1.9375 });
  assert.equal(carry.tie, true); assert.equal(carry.rounded, 2);
  for (const result of [low, high, carry]) {
    assert.equal(result.selected.mantissa % 2, 0);
    assert.ok(result.checks.every(check => check.pass));
  }
});

test('中点两侧一个 Number 间隔仍按真实距离选点，不用模糊阈值吞掉差异', () => {
  const below = rounding({ input: 1.3125 - Number.EPSILON });
  const above = rounding({ input: 1.3125 + Number.EPSILON });
  assert.equal(below.tie, false); assert.equal(above.tie, false);
  assert.equal(below.rounded, 1.25); assert.equal(above.rounded, 1.375);
});

test('每个二进制有效位档的中点误差界、舍入方向和幂边界可独立复算', () => {
  for (let precision = 2; precision <= 8; precision++) {
    const first = 2 ** (precision - 1);
    for (const exponent of [-1, 0, 1, 2]) {
      const spacing = 2 ** (exponent - precision + 1);
      for (const mantissa of [first, first + 1, 2 * first - 1]) {
        const input = (mantissa + .5) * spacing;
        const result = rounding({ precision, input });
        const expected = (mantissa % 2 === 0 ? mantissa : mantissa + 1) * spacing;
        assert.equal(result.rounded, expected);
        assert.equal(Math.abs(result.error), spacing / 2);
        assert.equal(result.tie, true);
        assert.ok(result.checks.every(check => check.pass));
        const down = rounding({ precision, input, rule: 'towardZero' });
        assert.equal(down.rounded, mantissa * spacing);
      }
    }
  }
  const power = rounding({ precision: 4, input: 2 });
  assert.equal(power.exact, true); assert.equal(power.error, 0);
  assert.equal(power.spacingBelow, 1 / 8); assert.equal(power.spacingAbove, 1 / 4);
  const directed = rounding({ precision: 4, input: 1.36, rule: 'towardZero' });
  assert.ok(Math.abs(directed.error) > directed.spacing / 2);
  assert.equal(directed.rounded, 1.25);
});

test('浮点阶段逐步揭示结果和误差，未计算值不是零', () => {
  assert.equal(rounding({}, 2).rounded, null);
  assert.equal(rounding({}, 3).rounded, 1.25);
  assert.equal(rounding({}, 3).error, null);
  assert.equal(rounding({}, 4).error, -1 / 16);
  assert.deepEqual(rounding({}, 2).checks, []);
});

test('Fitts预测使用中心距离和方向宽度，保持bit与毫秒的量纲', () => {
  const result = pointing({ distance: 280, width: 40, intercept: 50, slope: 100 });
  assert.equal(result.baseline.ratio, 7);
  assert.equal(result.difficulty, 3);
  assert.equal(result.movementTime, 350);
  near(result.alternative.difficulty, Math.log2(4.5));
  near(result.comparisonTime, 50 + 100 * Math.log2(4.5));
  assert.match(definitions.pointingTargets.assumption, /教学参数/);
  assert.match(definitions.pointingTargets.assumption, /不是鼠标轨迹、实测耗时或命中率/);
  assert.equal(definitions.pointingTargets.sources[0].url, 'https://www.yorku.ca/mack/hci1992.html');
});

test('同系数下加宽与靠近降低预测，等比例放大不改变ID，所有目标不含起点', () => {
  for (const distance of [120, 320, 480]) for (const width of [8, 40, 96]) {
    const wider = pointing({ distance, width, comparison: 'wider' });
    const nearer = pointing({ distance, width, comparison: 'nearer' });
    const scaled = pointing({ distance, width, comparison: 'scale' });
    assert.ok(wider.comparisonTime < wider.movementTime);
    assert.equal(wider.comparisonTime, nearer.comparisonTime);
    assert.equal(scaled.comparisonTime, scaled.movementTime);
    assert.equal(scaled.baseline.difficulty, scaled.alternative.difficulty);
    for (const result of [wider, nearer, scaled]) {
      assert.ok(result.baseline.distance > result.baseline.width / 2);
      assert.ok(result.alternative.distance > result.alternative.width / 2);
      assert.ok(result.checks.every(check => check.pass));
    }
  }
  assert.equal(pointing({ distance: 160 }).movementTime < pointing({ distance: 320 }).movementTime, true);
  assert.equal(pointing({ width: 80 }).movementTime < pointing({ width: 40 }).movementTime, true);
});

test('指向目标的阶段只表示推导步骤，不生成实测记录或命中率', () => {
  const early = pointing({}, 2);
  assert.equal(early.difficulty, null); assert.equal(early.movementTime, null); assert.equal(early.comparisonTime, null);
  assert.equal(pointing({}, 3).movementTime, null);
  assert.equal(pointing({}, 4).comparisonTime, null);
  const result = pointing();
  assert.ok(!('measuredTime' in result)); assert.ok(!('hitRate' in result));
  assert.match(visuals.pointingTargets({}, result), /模型预测/);
  assert.match(visuals.pointingTargets({}, result), /未采集个人操作数据/);
});

test('参数极值、非法输入及每一步图形都有有限数值和可访问说明', () => {
  for (const [id, definition] of Object.entries(definitions)) {
    const defaults = Object.fromEntries(definition.fields.map(([key,,,,, initial]) => [key, initial]));
    const configurations = [{}, defaults,
      Object.fromEntries(definition.fields.map(([key,, min]) => [key, min])),
      Object.fromEntries(definition.fields.map(([key,,, max]) => [key, max])),
      Object.fromEntries(definition.fields.map(([key]) => [key, NaN])),
      Object.fromEntries(definition.fields.map(([key]) => [key, Infinity])),
      { rule: '"><script>alert(1)</script>', comparison: '<img onerror=alert(1)>' },
    ];
    for (const parameters of configurations) for (const frame of [-4, 0, 1, 2, 3, 4, 5, 100, NaN, Infinity]) {
      const result = models[id](parameters, frame);
      assert.ok(result.step >= 0 && result.step <= result.totalSteps);
      const svg = visuals[id](parameters, result);
      assert.match(svg, /viewBox="0 0 800 460"/);
      assert.match(svg, /role="img" aria-label="[^"]+"/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity|<script|onerror=/);
      assert.ok(result.checks.every(check => check.pass));
    }
  }
});
