import { esc, icon, link } from '../components/ui.js';
import { readTraceInput, traceLink } from '../tools/algorithm-workbench.js';
import { downloadPlanner } from '../tools/planner-project-download.js';
import {
  checkedPlan, checkedPlanCase, compareDuration, plannerTaskLimit, plannerTimeLimit, plannerValueLimit,
  runPlanCase, solvePlan, starterPlan, verifyOptimum,
} from '../../assets/task-planner/model.mjs';

const storageKey = 'shiji:task-planner:v1';
const tracePath = '#/algorithm-workbench/knapsack';
const nav = [['edit', '编辑任务'], ['compare', '对照方案'], ['export', '导出复现']];

export function plannerProjectHero() {
  return '<div class="planner-project-opening"><header class="planner-project-hero">'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-planner-hero-mobile.jpg">'
    + '<img src="assets/studio-planner-hero.jpg" width="830" height="345" alt="拾迹用怀表和刻度尺衡量三项任务" fetchpriority="high"></picture>'
    + '<div><h1>任务取舍<span>实作</span></h1><p><span class="planner-copy-wide">在有限时间里选出收益最高的任务</span>'
    + '<span class="planner-copy-compact">有限时间，选好任务</span></p></div></header>'
    + '<nav class="planner-project-nav" aria-label="任务取舍工作区">'
    + nav.map(([id, label], index) => '<button type="button" data-planner-jump="' + id + '"'
      + (index === 0 ? ' aria-current="location"' : '') + '>' + label + '</button>').join('') + '</nav></div>';
}

function heading(id, glyph, name) {
  return '<h2 id="planner-' + id + '-title" tabindex="-1">' + icon(glyph) + name + '</h2>';
}

export function plannerProjectLayout() {
  return '<div class="planner-workspace"><div class="planner-workbench">'
    + '<section class="planner-card planner-editor" data-planner-section="edit" aria-labelledby="planner-edit-title">'
    + '<form data-planner-editor novalidate><header>' + heading('edit', 'notes', '编辑任务')
    + '<label class="planner-budget">时间预算（小时）<input name="budget" type="number" min="0" max="24" step="1"></label></header>'
    + '<div class="planner-task-labels" aria-hidden="true"><span>任务</span><span>耗时</span><span>收益</span>'
    + '<span>手选</span><span>必做</span><span></span></div><div data-planner-tasks></div>'
    + '<div class="planner-actions"><button type="button" data-planner-add>＋ 新增任务</button>'
    + '<button class="planner-primary" type="submit">' + icon('play') + '计算方案</button></div>'
    + '<p class="planner-status" role="status" data-planner-status></p></form></section>'
    + '<section class="planner-card planner-comparison" data-planner-section="compare" aria-labelledby="planner-compare-title">'
    + heading('compare', 'chart', '对照方案') + '<div data-planner-comparison></div></section></div>'
    + '<section class="planner-card planner-duration" aria-labelledby="planner-duration-title">' + heading('duration', 'history', '时长变化')
    + '<form data-planner-duration novalidate><label>选择任务<select name="id"></select></label>'
    + '<label>新耗时（小时）<input name="hours" type="number" min="1" max="24" step="1"></label>'
    + '<button type="submit">对照变化</button></form><div data-planner-duration-result></div>'
    + '<p class="planner-status" role="status" data-planner-duration-status></p></section>'
    + '<section class="planner-export" data-planner-section="export" aria-labelledby="planner-export-title">'
    + '<header><div>' + heading('export', 'download', '导出复现') + '<p>项目包包含任务数据、Node.js 源码和可重复运行的验收。</p></div>'
    + '<button type="button" class="planner-primary" data-planner-download>' + icon('download') + '下载 Node.js 项目 ZIP</button></header>'
    + '<form data-planner-check novalidate><label>验收范围<select name="stage"><option value="">仅使用独立动态规划</option>'
    + '<option value="baseline">自定基准最优收益</option><option value="changed">自定变化后最优收益</option></select></label>'
    + '<label>我的预期<input name="value" type="text" maxlength="8" placeholder="填写分数，或写无解" disabled></label>'
    + '<button type="submit">运行验收</button></form><p class="planner-status" role="status" data-planner-export-status></p>'
    + '<footer>' + link(tracePath, '打开背包实验 ' + icon('arrow'), 'planner-trace')
    + link('#/learn/cs-algorithm-design/cs-algorithm-design-knapsack-table', '学习背包表格 ' + icon('arrow'))
    + link('#/project/schedule', '返回项目工作簿 ' + icon('arrow')) + '</footer></section></div>';
}

function loadCase() {
  try { return checkedPlanCase(JSON.parse(localStorage.getItem(storageKey))); }
  catch { return { plan: checkedPlan(starterPlan), change: null, check: null }; }
}

function numberField(value) {
  return value === '' ? NaN : Number(value);
}

function rowHtml(task) {
  return '<div class="planner-task" data-planner-task="' + task.id + '">'
    + '<label class="planner-name"><strong>' + task.id + '</strong><span class="sr-only">任务 ' + task.id + ' 名称</span>'
    + '<input name="name" type="text" maxlength="60" value="' + esc(task.name) + '"></label>'
    + '<label class="planner-num"><span>耗时</span><input aria-label="任务 ' + task.id + ' 耗时" name="hours" type="number" min="1" max="'
    + plannerTimeLimit + '" step="1" value="' + (Number.isFinite(task.hours) ? task.hours : '') + '"></label>'
    + '<label class="planner-num"><span>收益</span><input aria-label="任务 ' + task.id + ' 收益" name="value" type="number" min="0" max="'
    + plannerValueLimit + '" step="1" value="' + (Number.isFinite(task.value) ? task.value : '') + '"></label>'
    + '<label class="planner-flag"><input aria-label="任务 ' + task.id + ' 手选" name="selected" type="checkbox"' + (task.selected ? ' checked' : '') + '><span>手选</span></label>'
    + '<label class="planner-flag"><input aria-label="任务 ' + task.id + ' 必做" name="mandatory" type="checkbox"' + (task.mandatory ? ' checked' : '') + '><span>必做</span></label>'
    + '<button type="button" data-planner-remove="' + task.id + '" aria-label="移除任务 ' + task.id + '">' + icon('close') + '</button></div>';
}

function describe(choice) {
  if (!choice) return '无可行方案';
  return (choice.ids.length ? choice.ids.join(' + ') : '空方案') + ' · ' + choice.hours + ' 小时 · ' + choice.value + ' 分';
}

function manualIssue(choice) {
  const reasons = [];
  if (choice.overBudget) reasons.push('超过预算 ' + choice.overBudget + ' 小时');
  if (choice.missing.length) reasons.push('遗漏必做 ' + choice.missing.join('、'));
  return reasons.join('，');
}

function timeline(title, choice, plan, kind) {
  if (!choice) return '<div class="planner-timeline"><strong>' + title + '</strong><p>无可行方案</p></div>';
  const warning = choice.feasible === false ? manualIssue(choice) : '';
  const parts = plan.tasks.filter(task => choice.ids.includes(task.id));
  const denominator = Math.max(1, plan.budget);
  return '<div class="planner-timeline" data-planner-witness="' + kind + '"' + (warning ? ' data-infeasible' : '') + '>'
    + '<strong>' + title + '</strong><p>' + esc(describe(choice)) + '</p><div class="planner-gauge" aria-hidden="true">'
    + parts.map(task => '<span style="--planner-portion:' + (100 * task.hours / denominator) + '%" title="' + esc(task.name) + '">' + task.id + '</span>').join('')
    + '</div>' + (warning ? '<p class="planner-warning">' + esc(warning) + '</p>' : '') + '</div>';
}

function comparisonHtml(plan, result) {
  const rows = choices => choices.map(choice => '<li><span>' + esc(describe(choice)) + '</span>'
    + '<button type="button" data-planner-apply="' + choice.ids.join(',') + '">套用手选</button></li>').join('');
  const list = result.best ? '<h3>可行方案</h3><ul class="planner-alternatives">' + rows(result.alternatives.slice(0, 5)) + '</ul>'
    + (result.alternatives.length > 5 ? '<details><summary>展开其余 ' + (result.alternatives.length - 5) + ' 种方案</summary>'
      + '<ul class="planner-alternatives">' + rows(result.alternatives.slice(5)) + '</ul></details>' : '') : '';
  return timeline('手选方案', result.manual, plan, 'manual') + timeline('最优方案', result.best, plan, 'best')
    + '<p class="planner-proof">检查 ' + result.combinations + ' 种组合，' + result.alternatives.length + ' 种可行。'
    + (result.best ? (result.tiedBest > 1 ? ' 同分 ' + result.tiedBest + ' 种，优先用时较短的。' : '')
      : ' 必做任务需 ' + result.mandatoryHours + ' 小时，超出预算。')
    + '</p>' + list;
}

function changeHtml(plan, baseline, change) {
  const task = plan.tasks.find(item => item.id === change.change.id);
  return '<div class="planner-change-grid"><p><strong>' + task.id + ' · ' + esc(task.name) + '</strong><span>' + change.before + ' → '
    + change.change.hours + ' 小时</span></p><p><strong>原最优</strong><span>' + esc(describe(baseline.best)) + '</span></p>'
    + '<p><strong>变化后最优</strong><span>' + esc(describe(change.result.best)) + '</span></p></div>'
    + (change.original && !change.original.feasible ? '<p class="planner-warning">原方案在新耗时下不可行：' + esc(manualIssue(change.original)) + '。</p>' : '');
}

function linkedTrace(plan) {
  const mandatoryTime = plan.tasks.reduce((sum, task) => task.mandatory ? sum + task.hours : sum, 0);
  const optional = plan.tasks.filter(task => !task.mandatory);
  try {
    const input = readTraceInput('knapsack', optional.map(task => task.hours + ':' + task.value).join(', '), String(plan.budget - mandatoryTime));
    return { href: traceLink('knapsack', input, 0), name: mandatoryTime ? '扣除必做时长后进入背包实验' : '用当前任务打开背包实验' };
  } catch { return { href: tracePath, name: '打开背包实验' }; }
}

export function mountPlannerProject(root, signal) {
  const by = selector => root.querySelector(selector);
  const editor = by('[data-planner-editor]');
  const taskList = by('[data-planner-tasks]');
  const add = by('[data-planner-add]');
  const budget = editor.elements.namedItem('budget');
  const compare = by('[data-planner-comparison]');
  const duration = by('[data-planner-duration]');
  const durationTask = duration.elements.namedItem('id');
  const durationValue = duration.elements.namedItem('hours');
  const durationResult = by('[data-planner-duration-result]');
  const durationStatus = by('[data-planner-duration-status]');
  const status = by('[data-planner-status]');
  const exportStatus = by('[data-planner-export-status]');
  const checks = by('[data-planner-check]');
  const stage = checks.elements.namedItem('stage');
  const expected = checks.elements.namedItem('value');
  const download = by('[data-planner-download]');
  let { plan, change, check } = loadCase();
  let baseline = solvePlan(plan);
  let adjusted;
  let dirty = false;
  let durationDirty = false;
  let busy = false;

  function drawTasks(tasks, focus = '') {
    taskList.innerHTML = tasks.map(rowHtml).join('');
    add.disabled = tasks.length >= plannerTaskLimit;
    for (const button of taskList.querySelectorAll('[data-planner-remove]')) button.disabled = tasks.length === 1;
    if (focus) taskList.querySelector('[data-planner-task="' + focus + '"] [name=name]')?.focus();
  }

  function readDraft() {
    return {
      budget: numberField(budget.value),
      tasks: [...taskList.querySelectorAll('[data-planner-task]')].map(row => ({
        id: row.dataset.plannerTask,
        name: row.querySelector('[name=name]').value,
        hours: numberField(row.querySelector('[name=hours]').value),
        value: numberField(row.querySelector('[name=value]').value),
        selected: row.querySelector('[name=selected]').checked,
        mandatory: row.querySelector('[name=mandatory]').checked,
      })),
    };
  }

  function record() { return { plan, change, check }; }

  function persist() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(record()));
      return true;
    } catch {
      return false;
    }
  }

  function drawCompare() {
    compare.innerHTML = comparisonHtml(plan, baseline);
    compare.dataset.stale = String(dirty);
    const bridge = linkedTrace(plan);
    const anchor = by('.planner-trace');
    anchor.href = bridge.href;
    anchor.firstChild.textContent = bridge.name + ' ';
  }

  function showReady() {
    download.disabled = busy;
    stage.querySelector('option[value=changed]').disabled = !adjusted;
    duration.querySelector('button[type=submit]').disabled = dirty;
    expected.disabled = !stage.value;
  }

  function clearExport() { exportStatus.textContent = ''; }

  function applyBaseline() {
    dirty = durationDirty = false;
    baseline = solvePlan(plan);
    if (change && !plan.tasks.some(task => task.id === change.id)) {
      change = null;
      if (check?.stage === 'changed') check = null;
      if (stage.value === 'changed') {
        stage.value = '';
        expected.value = '';
      }
    }
    adjusted = change ? compareDuration(plan, change, baseline) : null;
    drawCompare();
    const preferred = change?.id ?? (plan.tasks.some(task => task.id === 'B') ? 'B' : plan.tasks[0].id);
    durationTask.replaceChildren(...plan.tasks.map(task => new Option(task.id + ' · ' + task.name, task.id)));
    durationTask.value = preferred;
    durationValue.value = change?.hours ?? Math.min(plannerTimeLimit, plan.tasks.find(task => task.id === preferred).hours + 1);
    durationResult.innerHTML = adjusted ? changeHtml(plan, baseline, adjusted) : '';
    durationStatus.textContent = '';
    clearExport();
    showReady();
  }

  function markDirty() {
    dirty = true;
    compare.dataset.stale = 'true';
    status.textContent = '任务已修改。计算方案后更新对照和下载数据。';
    showReady();
  }

  function collectCheck() {
    if (!stage.value) return null;
    const value = expected.value.trim();
    if (value !== '无解' && !/^\d{1,3}$/u.test(value)) throw new Error('请输入预期整数分数，或填写“无解”。');
    return { stage: stage.value, value: value === '无解' ? null : Number(value) };
  }

  function releaseCase() {
    if (dirty) throw new Error('请先用新任务重新计算方案。');
    if (durationDirty) throw new Error('请先运行时长对照，再使用修改后的耗时。');
    return checkedPlanCase({ plan, change, check: collectCheck() });
  }

  budget.value = plan.budget;
  drawTasks(plan.tasks);
  applyBaseline();
  if (check) {
    stage.value = check.stage;
    expected.value = check.value ?? '无解';
    showReady();
  }

  editor.addEventListener('input', markDirty, { signal });
  add.addEventListener('click', () => {
    const { tasks } = readDraft();
    if (tasks.length >= plannerTaskLimit) return;
    const id = [...'ABCDEFGH'].find(candidate => !tasks.some(task => task.id === candidate));
    tasks.push({ id, name: '', hours: 1, value: 1, selected: false, mandatory: false });
    drawTasks(tasks, id);
    markDirty();
  }, { signal });

  taskList.addEventListener('click', event => {
    const target = event.target.closest('[data-planner-remove]');
    if (!target || target.disabled) return;
    const { tasks } = readDraft();
    const index = tasks.findIndex(task => task.id === target.dataset.plannerRemove);
    tasks.splice(index, 1);
    drawTasks(tasks, tasks[Math.min(index, tasks.length - 1)].id);
    markDirty();
  }, { signal });

  editor.addEventListener('submit', event => {
    event.preventDefault();
    try {
      plan = checkedPlan(readDraft());
      drawTasks(plan.tasks);
      applyBaseline();
      status.textContent = persist() ? '已计算并保存当前任务。' : '已计算。浏览器无法保存，可以直接下载。';
    } catch (error) {
      status.textContent = error.message;
    }
  }, { signal });

  compare.addEventListener('click', event => {
    const button = event.target.closest('[data-planner-apply]');
    if (!button) return;
    if (dirty) {
      status.textContent = '任务有修改。请重新计算后再套用。';
      return;
    }
    const chosen = button.dataset.plannerApply.split(',');
    for (const task of plan.tasks) task.selected = chosen.includes(task.id);
    drawTasks(plan.tasks);
    baseline = solvePlan(plan);
    drawCompare();
    if (change) {
      adjusted = compareDuration(plan, change, baseline);
      durationResult.innerHTML = changeHtml(plan, baseline, adjusted);
    }
    const applied = [...compare.querySelectorAll('[data-planner-apply]')].find(option => option.dataset.plannerApply === button.dataset.plannerApply);
    applied?.focus();
    status.textContent = persist() ? '已套用并保存手选方案。' : '已套用手选方案，可以直接下载。';
  }, { signal });

  durationTask.addEventListener('change', () => {
    const task = plan.tasks.find(item => item.id === durationTask.value);
    durationValue.value = Math.min(plannerTimeLimit, task.hours + 1);
  }, { signal });

  duration.addEventListener('input', () => {
    durationDirty = true;
    durationStatus.textContent = '点击对照变化，比较新耗时与基准。';
  }, { signal });

  duration.addEventListener('submit', event => {
    event.preventDefault();
    if (dirty) return;
    try {
      adjusted = compareDuration(plan, { id: durationTask.value, hours: numberField(durationValue.value) }, baseline);
      change = adjusted.change;
      durationDirty = false;
      durationResult.innerHTML = changeHtml(plan, baseline, adjusted);
      durationStatus.textContent = persist() ? '已保存时长对照。' : '已生成时长对照，可以直接下载。';
      clearExport();
      showReady();
    } catch (error) {
      durationStatus.textContent = error.message;
    }
  }, { signal });

  checks.addEventListener('input', () => {
    expected.disabled = !stage.value;
    clearExport();
  }, { signal });

  checks.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const current = releaseCase();
      const result = runPlanCase(current);
      check = current.check;
      persist();
      const baselinePass = result.independent.baseline.passed && result.independent.changed?.passed !== false;
      exportStatus.textContent = baselinePass ? '枚举与独立动态规划一致。' : '枚举与动态规划出现差异。';
      if (result.assertion) {
        const { actual, expected: value, passed } = result.assertion;
        const display = number => number === null ? '无解' : number + ' 分';
        exportStatus.textContent += passed ? ' 自定验收通过。'
          : ' 自定验收未通过：预期 ' + display(value) + '，实际 ' + display(actual) + '。';
      }
    } catch (error) {
      exportStatus.textContent = error.message;
    }
  }, { signal });

  download.addEventListener('click', async () => {
    let current;
    try { current = releaseCase(); }
    catch (error) { exportStatus.textContent = error.message; return; }
    busy = true;
    showReady();
    exportStatus.textContent = '正在打包可执行项目…';
    try {
      await downloadPlanner(current);
      if (!signal?.aborted) exportStatus.textContent = '已交给浏览器下载。解压后运行 npm start 或 npm test。';
    } catch {
      if (!signal?.aborted) exportStatus.textContent = '无法下载项目文件。请确认页面资源已加载后重试。';
    } finally {
      busy = false;
      if (!signal?.aborted) showReady();
    }
  }, { signal });

  root.addEventListener('click', event => {
    const button = event.target.closest('[data-planner-jump]');
    if (!button) return;
    const heading = by('#planner-' + button.dataset.plannerJump + '-title');
    for (const item of root.querySelectorAll('[data-planner-jump]')) item.removeAttribute('aria-current');
    button.setAttribute('aria-current', 'location');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }, { signal });
}
