import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runPlanCase, solvePlan, starterPlan } from './model.mjs';

const project = JSON.parse(await readFile(new URL('./case.json', import.meta.url), 'utf8'));
const run = runPlanCase(project);

test('教学基线按 5 小时预算选 A + B，收益 8 分', () => {
  assert.deepEqual(solvePlan(starterPlan).best, { ids: ['A', 'B'], hours: 5, value: 8 });
});

test('手选方案、最优见证和枚举都遵守输入约束', () => {
  const verifyWitness = (plan, result) => {
    for (const choice of result.alternatives) {
      const found = plan.tasks.filter(task => choice.ids.includes(task.id));
      assert.equal(new Set(choice.ids).size, found.length);
      assert.equal(choice.ids.length, found.length);
      assert.ok(plan.tasks.every(task => !task.mandatory || choice.ids.includes(task.id)));
      assert.equal(found.reduce((sum, task) => sum + task.hours, 0), choice.hours);
      assert.equal(found.reduce((sum, task) => sum + task.value, 0), choice.value);
      assert.ok(choice.hours <= plan.budget);
    }
    if (result.best) assert.deepEqual(result.best, result.alternatives[0]);
    else assert.deepEqual(result.alternatives, []);
    assert.deepEqual(result.manual.ids, plan.tasks.filter(task => task.selected).map(task => task.id));
    assert.equal(result.manual.feasible, !result.manual.overBudget && !result.manual.missing.length);
  };
  verifyWitness(project.plan, run.baseline);
  if (run.changed) verifyWitness(run.changed.adjusted, run.changed.result);
});

test('独立动态规划得到与枚举一致的收益', () => {
  assert.equal(run.independent.baseline.passed, true);
  if (run.changed) assert.equal(run.independent.changed.passed, true);
});

if (run.assertion) {
  test('核对作者设定的收益预期', () => {
    assert.equal(run.assertion.actual, run.assertion.expected, '实际最优收益与作者预期不一致');
  });
}
