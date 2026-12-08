import { projects, state, view, esc, link, icon, button, nodeBy, learnHref, saveState, notify, downloadText, missing } from '../core/context.js';
import { projectCheckGuides } from '../content/project-checks.js';
import { projectArt } from '../components/project-art.js';
import { projectIndex } from '../components/studio-project-index.js';
import { computerProjectIds } from '../content/computer-roadmap.js';
import {
  workflowStages, projectBriefs, workflowValue, noteKey, evaluateProject, projectRecordText,
  verificationFields, verdictLabels, updateProjectNotes,
} from '../tools/project-workflow.js';

const stageIcons = ['target', 'notes', 'code', 'flask', 'layers'];
const compactStageNames = ['明确需求', '设计方案', '执行记录', '检查结果', '总结交付'];
const reportNote = '这份清单记录你的实践过程。作品验收请依据实际验证结果。';
const draft = () => ({ step: 0, notes: {}, strategy: 'keep' });

function field(record, key, label, placeholder = '', extra = '') {
  return '<label class="pw-field ' + extra + '"><span>' + esc(label) + '</span>'
    + '<textarea data-project-field="' + key + '" maxlength="12000" placeholder="' + esc(placeholder) + '">'
    + esc(workflowValue(record, key)) + '</textarea></label>';
}

function baselineExample(data, labels) {
  return '<dl>' + data.map((value, index) => '<dt>' + labels[index] + '</dt><dd>' + esc(value) + '</dd>').join('') + '</dl>';
}

function checkReference(example) {
  if (!example) return '';
  return '<details class="pw-example"><summary>参考条件与判读</summary>'
    + baselineExample([example.conditions, example.expected, example.interpretation], ['条件', '预期', '判读']) + '</details>';
}

function checkStatus(row) {
  if (row.status === 'empty') return '未填写';
  if (row.status === 'incomplete') return '缺少' + row.missing.join('、');
  return verdictLabels[row.status];
}

function checks(record, rows, guide) {
  const sections = rows.map((row, index) => {
    const example = guide?.cases[index];
    const title = '检查 ' + row.number + (example ? ' · ' + esc(example.title) : '');
    const fields = verificationFields.map(([key, label, placeholder]) =>
      field(record, 'test-' + index + '-' + key, label, placeholder)).join('');
    const options = Object.entries(verdictLabels).map(([value, label]) =>
      '<option value="' + value + '"' + (row.verdict === value ? ' selected' : '') + '>' + label + '</option>').join('');
    return '<section class="pw-check-row"><header><h3>' + title + '</h3>'
      + '<span class="pw-check-status" role="status" data-project-check="' + index + '" data-status="' + row.status + '">' + checkStatus(row) + '</span></header>'
      + checkReference(example) + '<div class="pw-check-fields">' + fields + '</div>'
      + '<label class="pw-verdict"><span>自查结论</span><select data-project-field="test-' + index
      + '-verdict"><option value="">未填写</option>' + options + '</select></label></section>';
  }).join('');
  const validationLink = guide?.validationSubject
    ? '<p>' + link('#/validate/' + guide.validationSubject, '到验证工作台练习 ' + icon('arrow')) + '</p>'
    : '';
  return '<p class="pw-check-intro">选一项检查，先写预期再运行作品。修改条件、预期或实测结果后，请重新选择该项自查结论。</p>'
    + validationLink + '<div class="pw-checks">' + sections + '</div>';
}

function surveyMaterial(record, step, surveyTable, surveyStats) {
  const stats = surveyStats(record);
  const strategies = [['keep', '保留缺失'], ['drop', '排除缺失记录'], ['fill', '补充核实值']];
  return '<details class="pw-material"' + (step === 2 ? ' open' : '') + '><summary>查看教学数据与处理</summary>'
    + '<p>本页提供 6 条原创教学示例。</p>' + surveyTable(record)
    + '<div class="radio-row">' + strategies.map(([value, label]) =>
      '<label><input type="radio" name="strategy" value="' + value + '"'
        + ((record.strategy || 'keep') === value ? ' checked' : '') + '>' + label + '</label>').join('') + '</div>'
    + (record.strategy === 'fill' ? '<label>补充时长（0—168小时）<input id="survey-fill" type="number" min="0" max="168" step="0.1" value="'
      + esc(record.fill ?? '') + '"></label>' : '')
    + '<p class="pw-data-result">有效 ' + stats.valid + ' 条 · 平均 ' + stats.mean.toFixed(2) + ' 小时/周</p>'
    + button('export-survey', icon('download') + '导出 CSV', 'secondary') + '</details>';
}

function editorFields(record, project, brief, step) {
  const prompts = {
    0: [brief.deliverable, '列出输入、输出、适用范围与约束'],
    1: [project.steps[1], '写出可手算或独立复现的比较方案'],
    2: [project.steps[2], '填写文件名、作品地址或具体结果'],
    4: ['说明由哪些结果支持你的结论', '说明适用范围、待解决问题与下一步'],
  };
  const values = workflowStages[step].fields.map(([key, label], index) => field(record, key, label, prompts[step][index]));
  if (step === 0) values.push(field(record, 'acceptance', '自定验收标准', '可选。结合右侧检查示例，写出验收时可以观察的结果。'));
  return '<div class="pw-fields">' + values.join('') + '</div>';
}

function renderStageNav(id, current, status) {
  const buttons = workflowStages.map((stage, index) => {
    const done = status.stages[index].complete;
    const attrs = 'data-id="' + id + '" data-value="' + index + '" data-project-step="' + index + '"'
      + ' aria-label="' + stage.title + '"'
      + (index === current ? ' aria-current="step"' : '') + (done ? ' data-recorded="true"' : '');
    return button('project-step', '<span class="pw-step-icon">' + icon(stageIcons[index]) + '</span>'
      + '<span class="pw-stage-full">' + stage.title + '</span><span class="pw-stage-short">' + compactStageNames[index]
      + '</span><span class="pw-stage-checked" aria-hidden="true">' + icon('check') + '</span>',
    'pw-step', attrs);
  }).join('');
  return '<nav class="pw-stages" aria-label="实践步骤">' + buttons + '</nav>';
}

function stageStatus(stage, index, current) {
  if (stage.complete) return '已记录';
  return index === current ? '当前步骤' : '待记录';
}

function guidePanel(project, brief, related, status, current) {
  const checklist = status.stages.map((stage, index) =>
    '<li data-project-stage="' + stage.id + '"' + (stage.complete ? ' class="done"' : '')
    + '><span class="pw-check-box" aria-hidden="true">' + icon('check') + '</span><span>' + stage.title
    + '</span><span class="pw-stage-status">' + stageStatus(stage, index, current) + '</span></li>').join('');
  const resources = related.slice(0, 3).map((node, index) => link(learnHref(node.courseId, node.chapterId),
    icon(['play', 'code', 'book'][index]) + '<span>' + esc(node.label) + '</span>' + icon('arrow'))).join('');
  const exportButton = button('export-report', icon('download') + ' 导出报告', 'secondary', 'data-id="' + project.id + '"');
  return '<aside class="pw-guide" aria-label="交付与学习资料"><section class="pw-delivery"><h2>'
    + icon('cube') + '交付清单 <span data-project-count aria-label="已记录阶段">' + status.count + '/' + workflowStages.length
    + '</span></h2><ul class="pw-completion">' + checklist + '</ul></section>'
    + '<section class="pw-learning"><h2>' + icon('book') + '实验与学习资料</h2>'
    + '<nav class="pw-resources" aria-label="配套课程">' + resources + '</nav>'
    + '<div class="pw-export">' + exportButton + '</div>'
    + '<details class="pw-materials"><summary>项目材料与验收标准</summary><p>' + esc(brief.materials)
    + '</p><ul>' + brief.criteria.map(item => '<li>' + esc(item) + '</li>').join('') + '</ul></details>'
    + '<details class="pw-example"><summary>独立检查示例</summary>'
    + baselineExample(brief.example, ['条件', '预期', '复核方式']) + '</details></section></aside>';
}

function finishMessage(status) {
  return (status.complete ? '记录已齐全，可完成工作簿。' : '仍需完善：' + status.missing.join('、') + '。') + reportNote;
}

function actionBar(id, step, record, status) {
  const attrs = 'data-id="' + id + '"';
  const previous = step > 0 ? button('project-step', '<span class="pw-back-arrow">' + icon('arrow') + '</span>上一步',
    'secondary', attrs + ' data-value="' + (step - 1) + '"') : '';
  const next = step < workflowStages.length - 1
    ? button('project-step', '下一步 ' + icon('arrow'), 'secondary pw-next', attrs + ' data-value="' + (step + 1) + '"')
    : button('finish-project', record.complete && status.complete ? '工作簿已完成' : '完成工作簿', 'secondary pw-next', attrs);
  const savedLabel = record.updated ? '已保存 ' + new Date(record.updated).toLocaleTimeString('zh-CN') : '尚未保存';
  return '<footer class="pw-actionbar"><span class="pw-save-status" role="status">' + esc(savedLabel) + '</span><div>'
    + previous + button('save-project', icon('save') + ' 保存记录', 'primary', attrs) + next + '</div></footer>';
}

export function renderProjectWorkbook(id, { surveyTable, surveyStats }) {
  const project = projects.find(item => item.id === id);
  if (!project) return missing();
  const record = state.projects[id] || draft();
  const step = Math.max(0, Math.min(record.step || 0, workflowStages.length - 1));
  const stage = workflowStages[step];
  const brief = projectBriefs[id];
  const status = evaluateProject(record);
  const related = project.concepts.map(nodeBy).filter(Boolean);
  const art = id === 'learning-web'
    ? '<img src="assets/shiji-project-workbench.webp" width="748" height="248" alt="" fetchpriority="high">'
      + '<img class="pw-workbook-mascot" src="assets/shiji-stickers/think.webp" width="360" height="360" alt="" decoding="async">'
    : projectArt(id);
  const material = id === 'survey' ? surveyMaterial(record, step, surveyTable, surveyStats) : '';
  const featuredProject = computerProjectIds.has(id);
  const startLabel = step === 0 && !workflowValue(record, 'goal').trim() ? '开始写需求' : '继续填写';
  const start = featuredProject ? button('project-focus', icon('notes') + startLabel, 'pw-hero-start', 'data-project-start aria-controls="pw-current-editor"') : '';
  const interactive = id === 'image-tool' ? link('#/computer-studio/project/image-tool', icon('play') + '打开图片尺寸工具', 'pw-hero-start')
    : id === 'learning-web' ? link('#/computer-studio/project/quiz', icon('play') + '打开答题学习页', 'pw-hero-start')
      : id === 'schedule' ? link('#/computer-studio/project/planner', icon('play') + '打开任务取舍实作', 'pw-hero-start')
        : id === 'dashboard' ? link('#/computer-studio/project/dashboard', icon('play') + '打开数据看板实作', 'pw-hero-start') : '';
  const old = Object.entries(record.notes || {}).filter(([key, value]) => /^\d+$/.test(key) && value?.trim());
  const legacy = old.length ? '<details class="pw-legacy"><summary>原阶段记录 · ' + old.length + ' 项</summary>'
    + old.map(([key, value]) => '<section><h3>' + esc(project.steps[Number(key)] || '原记录') + '</h3><p>'
      + esc(value) + '</p></section>').join('') + '</details>' : '';
  const ending = step === workflowStages.length - 1
    ? '<div class="pw-finish-note">' + esc(finishMessage(status)) + '</div>'
      + '<details class="pw-report"><summary>预览报告</summary><pre data-project-report>'
      + esc(projectRecordText(project, record)) + '</pre></details>'
    : '';
  return '<div class="page wide projects-v4 project-workbook-v4 pw-workspace" data-project-workbook="' + id + '"'
    + (featuredProject ? ' data-studio-independent' : '') + '>'
    + '<header class="pw-heading"><div><h1>' + esc(project.title) + '</h1><p>' + esc(brief.deliverable) + '</p>' + interactive + start + '</div>'
    + '<div class="pw-art' + (id === 'learning-web' ? ' pw-art-wide' : '') + '" aria-hidden="true">' + art + '</div></header>'
    + renderStageNav(id, step, status) + '<div class="pw-layout"><div class="pw-main"><article class="pw-editor" id="pw-current-editor">'
    + '<header>' + icon(stageIcons[step]) + '<div><h2 tabindex="-1">' + stage.title + '</h2><p>' + esc(project.steps[step]) + '</p></div></header>'
    + material + (stage.id === 'verification' ? checks(record, status.rows, projectCheckGuides[id]) : editorFields(record, project, brief, step))
    + field(record, 'journal', '项目笔记', '可选。记录尝试过的方法、遇到的问题和下一步。', 'pw-journal')
    + ending + actionBar(id, step, record, status) + '</article>' + legacy + '</div>'
    + guidePanel(project, brief, related, status, step) + '</div>' + (featuredProject ? projectIndex(id) : '') + '</div>';
}

export function saveProject(id) {
  const record = state.projects[id] || draft();
  const inputs = [...document.querySelectorAll('[data-project-field]')];
  const old = record.notes || {};
  const notes = updateProjectNotes(old, inputs.map(input => [input.dataset.projectField, input.value]));
  if (Object.entries(notes).some(([key, value]) => (old[key] ?? '') !== value)) record.complete = false;
  record.notes = notes;
  for (const input of inputs) {
    const saved = notes[noteKey(input.dataset.projectField)];
    if (input.value !== saved) input.value = saved;
  }
  const fill = document.querySelector('#survey-fill');
  if (fill) {
    if (String(record.fill ?? '') !== fill.value) record.complete = false;
    record.fill = fill.value;
  }
  record.updated = new Date().toISOString();
  state.projects[id] = record;
  return record;
}

function saveFeedback(record) {
  const ok = saveState(state);
  const label = document.querySelector('.pw-save-status');
  const message = ok ? '已保存 ' + new Date(record.updated).toLocaleTimeString('zh-CN') : '保存失败，可导出报告备份';
  if (label && label.textContent !== message) label.textContent = message;
  return ok;
}

function updateChecklist(project, record) {
  const status = evaluateProject(record);
  const finish = document.querySelector('[data-action="finish-project"]');
  if (finish) finish.textContent = record.complete && status.complete ? '工作簿已完成' : '完成工作簿';
  const message = document.querySelector('.pw-finish-note');
  if (message) message.textContent = finishMessage(status);
  const counter = document.querySelector('[data-project-count]');
  if (counter) counter.textContent = status.count + '/' + workflowStages.length;
  for (const [index, stage] of status.stages.entries()) {
    const item = document.querySelector('[data-project-stage="' + stage.id + '"]');
    if (item) {
      item.classList.toggle('done', stage.complete);
      item.querySelector('.pw-stage-status').textContent = stageStatus(stage, index, record.step);
    }
    const tab = document.querySelector('[data-project-step="' + index + '"]');
    if (tab) {
      if (stage.complete) tab.setAttribute('data-recorded', 'true');
      else tab.removeAttribute('data-recorded');
    }
  }
  for (const [index, row] of status.rows.entries()) {
    const line = document.querySelector('[data-project-check="' + index + '"]');
    if (line) {
      line.dataset.status = row.status;
      const label = checkStatus(row);
      if (line.textContent !== label) line.textContent = label;
    }
  }
  const preview = document.querySelector('[data-project-report]');
  if (preview) preview.textContent = projectRecordText(project, record);
}

export function handleProjectInput(event) {
  const input = event.target;
  if (!input.matches?.('[data-project-field],#survey-fill,input[name="strategy"]')) return false;
  const id = document.querySelector('[data-project-workbook]')?.dataset.projectWorkbook;
  const project = projects.find(item => item.id === id);
  if (!project) return false;
  const record = saveProject(id);
  if (input.name === 'strategy' && record.strategy !== input.value) {
    record.strategy = input.value;
    record.complete = false;
  }
  saveFeedback(record);
  updateChecklist(project, record);
  return true;
}

export function handleProjectAction(action, el, render) {
  if (action === 'project-focus') {
    const input = el.closest('[data-project-workbook]')?.querySelector('#pw-current-editor [data-project-field]');
    input?.scrollIntoView({block:'start'});
    input?.focus({preventScroll:true});
    return true;
  }
  if (action === 'project-status') {
    view.projectStatus = el.dataset.value;
    render();
    return true;
  }
  if (!['project-step', 'save-project', 'finish-project', 'export-report'].includes(action)) return false;
  const id = el.dataset.id;
  const project = projects.find(item => item.id === id);
  if (!project) return true;
  if (action === 'export-report') {
    exportReport(id);
    return true;
  }
  const record = saveProject(id);
  if (action !== 'save-project' && id === 'survey' && record.strategy === 'fill'
    && (record.fill === '' || record.fill == null || !Number.isFinite(Number(record.fill)) || Number(record.fill) < 0 || Number(record.fill) > 168)) {
    notify('请填写 0—168 小时之间的已核实数值，或更换处理方式');
    return true;
  }
  if (action === 'project-step') {
    const next = Number(el.dataset.value);
    if (!Number.isInteger(next) || next < 0 || next >= workflowStages.length) return true;
    record.step = next;
  }
  if (action === 'finish-project') {
    const result = evaluateProject(record);
    if (!result.complete) {
      notify('还需完善：' + result.missing.join('、'));
      return true;
    }
    record.complete = true;
  }
  const ok = saveFeedback(record);
  if (action === 'save-project') {
    notify(ok ? '项目记录已保存' : '保存失败，可导出报告备份');
    return true;
  }
  render();
  if (!ok) notify('保存失败，可导出报告备份');
  else if (action === 'finish-project') notify('工作簿记录流程已完成');
  document.querySelector('.pw-editor h2')?.focus?.();
  return true;
}

export function exportReport(id) {
  const project = projects.find(item => item.id === id);
  if (!project) return;
  const record = saveProject(id);
  saveFeedback(record);
  notify(downloadText(project.title + '-实践报告.md', projectRecordText(project, record), 'text/markdown')
    ? '实践报告已导出' : '当前浏览器无法导出');
}
