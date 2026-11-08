import assert from 'node:assert/strict';
import test from 'node:test';
import { courses } from '../src/content/index.js';
import { walkthroughs } from '../src/content/walkthroughs.js';

const cases = Object.values(walkthroughs).flat();
const build = (id, option) => cases.find(entry => entry.id === id).build(option);
const values = value => [...value.matchAll(/-?\d+(?:\.\d+)?/gu)].map(match => Number(match[0]));
const withinRounding = (displayed, exact) => assert.ok(Math.abs(displayed - exact) <= 0.00005001, displayed + ' vs ' + exact);

test('walkthrough options return three finite steps and link to real chapters in the same subject', () => {
  assert.deepEqual(Object.keys(walkthroughs), ['math', 'cs', 'physics', 'data']);
  assert.equal(new Set(cases.map(entry => entry.id)).size, 8);
  for (const [subject, entries] of Object.entries(walkthroughs)) {
    assert.equal(entries.length, 2);
    for (const entry of entries) {
      assert.ok(entry.title && entry.intro && entry.boundary, entry.id);
      const course = courses.find(item => item.id === entry.courseId);
      assert.equal(course?.subject, subject, entry.id);
      assert.ok(course.chapters.some(item => item.id === entry.chapterId), entry.id);
      assert.equal(entry.options.length, 3, entry.id);
      assert.equal(new Set(entry.options.map(item => item.id)).size, 3, entry.id);
      for (const option of entry.options) {
        assert.ok(option.label);
        const steps = entry.build(option.id);
        assert.equal(steps.length, 3, entry.id);
        assert.deepEqual(steps, entry.build(option.id));
        for (const row of steps) {
          for (const key of ['title', 'explanation', 'expression', 'result']) {
            assert.equal(typeof row[key], 'string');
            assert.ok(row[key].length > 0);
            assert.doesNotMatch(row[key], /NaN|Infinity|undefined/u);
          }
        }
      }
      assert.throws(() => entry.build('constructor'), RangeError);
    }
  }
});

test('gradient options move each coordinate by its own residual slope and expose overshoot', () => {
  // At (0,0), slopes are −8 and 2 × −4. Hand substitute each new coordinate in J.
  const expected = [
    ['small', [1, 1], 3 * 3 + 2],
    ['medium', [2, 2], 2 * 2],
    ['large', [6, 6], 2 * 2 + 2 * 4 * 4],
  ];
  for (const [id, position, loss] of expected) {
    const [initial, move, final] = build('gradient', id);
    assert.deepEqual(values(initial.result), [24]);
    assert.deepEqual(values(move.result), position);
    assert.match(final.result, new RegExp('^损失 ' + loss + ' m²（' + (loss < 24 ? '下降' : '上升') + '）$'));
  }
});

test('distribution follows the closed form around its stationary split and preserves total orders', () => {
  for (const [id, toB] of [['low', 0.1], ['middle', 0.25], ['high', 0.4]]) {
    const equilibriumA = 10 / (toB + 0.1);
    const steps = build('distribution', id);
    for (const rounds of [1, 2]) {
      const [a, b] = values(steps[rounds].result);
      withinRounding(a, equilibriumA + (80 - equilibriumA) * (0.9 - toB) ** rounds);
      withinRounding(a + b, 100);
    }
  }
});

test('hash table counts the initial probe and wraps only after the last slot', () => {
  for (const [id, start, probes, target, trace] of [
    ['wrap', 5, 4, 1, '5（12） → 6（19） → 0（14） → 1（空）'],
    ['near', 0, 2, 1, '0（14） → 1（空）'],
    ['direct', 2, 1, 2, '2（空）'],
  ]) {
    const steps = build('hash-probe', id);
    assert.deepEqual(steps.map(item => values(item.result)[0]), [start, probes, target]);
    assert.equal(steps[1].expression, trace);
  }
});

test('conditional stock update rejects the second order and preserves the inventory identity', () => {
  for (const [id, approved] of [['stale', 'A、B'], ['atomic-a', 'A'], ['atomic-b', 'B']]) {
    const steps = build('lost-update', id);
    assert.equal(steps[1].result, '批准 ' + approved);
    const [committed, remaining] = values(steps[2].result);
    assert.equal(remaining, 2);
    assert.equal(committed + remaining === 5, id !== 'stale');
  }
});

test('RC energy equals the full-charge energy times the squared voltage fraction', () => {
  for (const seconds of [1, 2, 6]) {
    const steps = build('rc-charge', seconds + 's');
    const voltageFraction = -Math.expm1(-seconds * 0.5);
    assert.equal(steps[0].result, 'τ = 2 s');
    withinRounding(values(steps[1].result)[0], 10 * voltageFraction);
    withinRounding(values(steps[2].result)[0], 50 * voltageFraction ** 2);
  }
});

test('cart braking distance agrees with the constant-acceleration identity', () => {
  for (const [id, deceleration] of [['gentle', 2], ['medium', 3], ['strong', 4]]) {
    const steps = build('braking', id);
    const distance = 6 ** 2 / (2 * deceleration);
    assert.equal(values(steps[0].result)[0], 3);
    assert.equal(values(steps[1].result)[0], distance);
    assert.equal(values(steps[2].result)[0], 3 + distance);
  }
});

test('weighted survey agrees with combining two known zone proportions by population size', () => {
  for (const [id, eastPopulation] of [['equal', 80], ['more', 40], ['all', 20]]) {
    const steps = build('weighted-sample', id);
    const westPopulation = 40;
    const eastShare = eastPopulation / (eastPopulation + westPopulation);
    assert.deepEqual(values(steps[0].result), [eastPopulation / 20, 4]);
    withinRounding(values(steps[2].result)[0], (eastShare * 0.8 + (1 - eastShare) * 0.3) * 100);
  }
});

test('Brier scores distinguish probability estimates that agree on all binary decisions', () => {
  for (const [id, squaredHundredths] of [
    ['balanced', 20 ** 2 + 30 ** 2 + 20 ** 2 + 30 ** 2],
    ['low', 40 ** 2 + 45 ** 2 + 40 ** 2 + 45 ** 2],
    ['mixed', 1 ** 2 + 49 ** 2 + 1 ** 2 + 49 ** 2],
  ]) {
    const steps = build('probability-score', id);
    assert.equal(steps[0].result, '正确 4/4 项');
    withinRounding(values(steps[1].result)[0], squaredHundredths / 10000);
    withinRounding(values(steps[2].result)[0], squaredHundredths / 40000);
  }
});
