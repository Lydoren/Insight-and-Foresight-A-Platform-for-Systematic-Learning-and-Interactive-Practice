export const plannerTaskLimit = 8;
export const plannerTimeLimit = 24;
export const plannerValueLimit = 99;

export const starterPlan = {
  budget: 5,
  tasks: [
    { id: 'A', name: '练习题', hours: 2, value: 3, mandatory: false, selected: false },
    { id: 'B', name: '写总结', hours: 3, value: 5, mandatory: false, selected: false },
    { id: 'C', name: '做实验', hours: 4, value: 6, mandatory: false, selected: true },
  ],
};

function boundedInteger(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(label + '需为 ' + min + ' 至 ' + max + ' 的整数。');
  }
  return value;
}

export function checkedPlan(input) {
  const budget = boundedInteger(input?.budget, 0, plannerTimeLimit, '时间预算');
  if (!Array.isArray(input.tasks) || input.tasks.length < 1 || input.tasks.length > plannerTaskLimit) {
    throw new Error('请填写 1 至 ' + plannerTaskLimit + ' 项任务。');
  }
  const ids = new Set();
  const tasks = input.tasks.map(task => {
    const { id, name, hours, value, mandatory, selected } = task ?? {};
    if (typeof id !== 'string' || !/^[A-H]$/u.test(id) || ids.has(id)) throw new Error('任务编号须为 A 到 H，且每个编号只用一次。');
    ids.add(id);
    if (typeof name !== 'string' || !name.trim() || name.length > 60) throw new Error('任务 ' + id + ' 需要 1 至 60 个字符的名称。');
    if (typeof mandatory !== 'boolean' || typeof selected !== 'boolean') throw new Error('任务 ' + id + ' 的“必做”和“手选”须使用布尔值。');
    return {
      id, name: name.trim(), hours: boundedInteger(hours, 1, plannerTimeLimit, '任务 ' + id + ' 的耗时'),
      value: boundedInteger(value, 0, plannerValueLimit, '任务 ' + id + ' 的收益'), mandatory, selected,
    };
  });
  return { budget, tasks };
}

export function checkedDurationChange(input, change) {
  if (!input.tasks.some(task => task.id === change?.id)) throw new Error('请选择要调整的任务。');
  return { id: change.id, hours: boundedInteger(change.hours, 1, plannerTimeLimit, '调整后的耗时') };
}

function summarize(tasks) {
  return {
    ids: tasks.map(task => task.id),
    hours: tasks.reduce((total, task) => total + task.hours, 0),
    value: tasks.reduce((total, task) => total + task.value, 0),
  };
}

function checkedChoice(plan, tasks) {
  const result = summarize(tasks);
  const missing = plan.tasks.filter(task => task.mandatory && !result.ids.includes(task.id)).map(task => task.id);
  const overBudget = Math.max(0, result.hours - plan.budget);
  return { ...result, missing, overBudget, feasible: !missing.length && overBudget === 0 };
}

export function solvePlan(input) {
  const plan = checkedPlan(input);
  const mandatory = plan.tasks.reduce((mask, task, index) => task.mandatory ? mask | (1 << index) : mask, 0);
  const alternatives = [];
  const combinations = 2 ** plan.tasks.length;
  for (let mask = 0; mask < combinations; mask += 1) {
    if ((mask & mandatory) !== mandatory) continue;
    const choice = summarize(plan.tasks.filter((_, index) => (mask & (1 << index)) !== 0));
    if (choice.hours <= plan.budget) alternatives.push({ ...choice, mask });
  }
  alternatives.sort((a, b) => b.value - a.value || a.hours - b.hours || a.mask - b.mask);
  const feasible = alternatives.map(({ mask, ...choice }) => choice);
  const best = feasible[0] ?? null;
  return {
    budget: plan.budget, alternatives: feasible, best, combinations,
    tiedBest: best ? feasible.filter(choice => choice.value === best.value).length : 0,
    manual: checkedChoice(plan, plan.tasks.filter(task => task.selected)),
    mandatoryHours: summarize(plan.tasks.filter(task => task.mandatory)).hours,
  };
}

// Compare enumeration with descending-capacity 0/1 DP after reserving mandatory time.
export function verifyOptimum(input) {
  const { budget, tasks } = checkedPlan(input);
  const must = summarize(tasks.filter(task => task.mandatory));
  const remaining = budget - must.hours;
  if (remaining < 0) return null;
  const valueAt = new Array(remaining + 1).fill(0);
  for (const task of tasks.filter(item => !item.mandatory)) {
    for (let room = remaining; room >= task.hours; room -= 1) {
      valueAt[room] = Math.max(valueAt[room], valueAt[room - task.hours] + task.value);
    }
  }
  return must.value + valueAt[remaining];
}

export function compareDuration(input, proposed, baseline = solvePlan(input)) {
  const plan = checkedPlan(input);
  const change = checkedDurationChange(plan, proposed);
  const before = plan.tasks.find(task => task.id === change.id).hours;
  const adjusted = { budget: plan.budget, tasks: plan.tasks.map(task => task.id === change.id ? { ...task, hours: change.hours } : task) };
  const original = baseline.best ? checkedChoice(adjusted, adjusted.tasks.filter(task => baseline.best.ids.includes(task.id))) : null;
  return { change, before, adjusted, result: solvePlan(adjusted), original };
}

export function checkedPlanCase(input) {
  const plan = checkedPlan(input?.plan);
  const change = input.change == null ? null : checkedDurationChange(plan, input.change);
  let check = null;
  if (input.check != null) {
    const { stage, value } = input.check;
    if (stage !== 'baseline' && (stage !== 'changed' || !change)) throw new Error('请先完成时长对照，再验收调整后的方案。');
    check = { stage, value: value === null ? null : boundedInteger(value, 0, plannerTaskLimit * plannerValueLimit, '预期收益') };
  }
  return { plan, change, check };
}

export function runPlanCase(input) {
  const { plan, change, check } = checkedPlanCase(input);
  const baseline = solvePlan(plan);
  const changed = change ? compareDuration(plan, change, baseline) : null;
  const verify = (candidate, solution) => {
    const value = verifyOptimum(candidate);
    return { value, passed: value === (solution.best?.value ?? null) };
  };
  const actual = check ? (check.stage === 'baseline' ? baseline.best : changed.result.best)?.value ?? null : null;
  return {
    baseline, changed, independent: { baseline: verify(plan, baseline), changed: changed ? verify(changed.adjusted, changed.result) : null },
    assertion: check ? { expected: check.value, actual, passed: check.value === actual } : null,
  };
}
