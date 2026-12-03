import { assignmentsForLesson, assignmentStepHref } from '../content/course-assignments.js';
import { esc, link, icon } from './ui.js';
import { worksheetRecord, evaluateWorksheet, workbookProgress, buildWorkbookReport, WORKBOOK_VALUE_LIMIT, WORKBOOK_EVIDENCE_LIMIT } from '../tools/assignment-workbook.js';

function workbook(assignment, step, worksheets) {
  const entry = worksheetRecord(worksheets, assignment.id, step.id) || { values: {}, evidence: '', checked: false };
  const result = evaluateWorksheet(assignment.id, step.id, entry);
  const prefix = 'workbook-' + assignment.id + '-' + step.id;
  const feedback = !entry.checked ? '填写后可核对可计算结果；你的书写依据不会被自动判分。'
    : result?.allPassed ? '本步可计算项已核对。请继续检查自己的计算过程、反例和适用条件。'
      : '还有可计算项需要检查。请按各项提示修改后再次核对。';
  const fields = step.workbook.fields.map(field => {
    const id = prefix + '-' + field.id, value = entry.values[field.id] || '';
    const check = entry.checked ? result?.fields.find(f => f.id === field.id) : null;
    const attrs = ' id="' + esc(id) + '" name="' + esc(field.id) + '" data-workbook-field="' + esc(field.id)
      + '" aria-describedby="' + esc(id + '-help ' + id + '-result') + '"'
      + (check && check.status !== 'pass' ? ' aria-invalid="true"' : '');
    const control = field.kind === 'choice'
      ? '<select' + attrs + '><option value="">请选择</option>' + field.options.map(o => '<option value="' + esc(o.value) + '"' + (value === o.value ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select>'
      : '<input type="text"' + attrs + ' maxlength="' + WORKBOOK_VALUE_LIMIT + '" value="' + esc(value) + '" autocomplete="off" spellcheck="false"'
        + (field.kind === 'number' ? ' inputmode="decimal"' : '') + '>';
    return '<div class="workbook-field"><label for="' + esc(id) + '">' + esc(field.label) + '</label>' + control
      + '<p class="small workbook-field-help" id="' + esc(id + '-help') + '">' + esc(field.help || '按本步条件选择。') + '</p>'
      + '<p class="workbook-field-result" id="' + esc(id + '-result') + '" data-status="' + esc(check?.status || '') + '">' + esc(check?.message || '') + '</p></div>';
  }).join('');
  const progress = workbookProgress(assignment.id, worksheets);
  return '<form class="assignment-workbook" data-workbook-form data-assignment-id="' + esc(assignment.id) + '" data-step-id="' + esc(step.id) + '" novalidate>'
    + '<h4>我的工作簿</h4><p class="small">三步各自保留草稿，跨章后可以继续。可计算项和书写依据分开记录；不会自动标记课程完成。</p>'
    + '<ol class="workbook-progress">' + progress.map((p, i) => '<li>第' + (i + 1) + '步：' + esc(p.status) + '；' + (p.missing ? p.missing + '项未填' : '输入已填齐') + '；依据' + (p.evidence ? '已记录' : '未填') + '</li>').join('') + '</ol>'
    + '<div class="workbook-fields">' + fields + '</div>'
    + '<label for="' + esc(prefix + '-evidence') + '">我的计算过程与依据（不自动判分）</label>'
    + '<p class="small" id="' + esc(prefix + '-evidence-help') + '">' + esc(step.workbook.evidencePrompt) + '</p>'
    + '<textarea id="' + esc(prefix + '-evidence') + '" data-workbook-field="evidence" name="evidence" rows="6" maxlength="' + WORKBOOK_EVIDENCE_LIMIT + '" aria-describedby="' + esc(prefix + '-evidence-help') + '">' + esc(entry.evidence) + '</textarea>'
    + '<div class="workbook-actions"><button type="submit" class="primary">核对可计算结果</button>'
    + '<button type="button" class="secondary" data-action="assignment-save">保存本步草稿</button>'
    + '<button type="button" class="secondary" data-action="assignment-export">导出三步学习报告</button></div>'
    + '<p id="' + esc(prefix + '-feedback') + '" class="workbook-feedback" role="status" aria-live="polite" tabindex="-1">' + esc(feedback) + '</p>'
    + '<p class="small workbook-save-status" role="status" aria-live="polite">输入会尝试保存在当前浏览器，也可以导出备份。</p>'
    + '<details id="' + esc('workbook-report-' + assignment.id) + '" class="workbook-report"><summary>预览三步合并报告与缺项</summary><pre class="workbook-report-content">' + esc(buildWorkbookReport(assignment.id, worksheets) || '') + '</pre></details>'
    + '</form>';
}

export function renderCourseAssignment({ assignment, step, index }, worksheets = {}) {
  const referenceId = 'assignment-reference-' + assignment.id + '-' + step.id;
  const previous = assignment.steps[index - 1], next = assignment.steps[index + 1];
  return '<section class="lesson-extension course-assignment" data-assignment="' + esc(assignment.id) + '">'
    + '<p class="lesson-extension-label">跨课作业 · 第 ' + (index + 1) + ' / ' + assignment.steps.length + ' 步</p>'
    + '<h2>' + esc(assignment.title) + '</h2><p>' + esc(assignment.intro) + '</p>'
    + '<p><strong>最终交付</strong> ' + esc(assignment.deliverable) + '</p>'
    + '<nav aria-label="' + esc(assignment.title) + '的步骤"><ol>'
    + assignment.steps.map((item, position) => '<li>' + (position === index
      ? '<strong aria-current="step">' + esc(item.title) + '（当前）</strong>'
      : link(assignmentStepHref(item), esc(item.title))) + '</li>').join('') + '</ol></nav>'
    + '<h3>本步：' + esc(step.title) + '</h3><p>' + esc(step.goal) + '</p>'
    + '<h4>给定输入</h4>' + step.input.map(paragraph => '<p>' + esc(paragraph) + '</p>').join('')
    + '<div class="formula">' + esc(step.formula) + '</div>'
    + '<h4>需要完成</h4><ol>' + step.work.map(item => '<li>' + esc(item) + '</li>').join('') + '</ol>'
    + (step.resources?.length ? '<nav class="lesson-jumps" aria-label="本步实作入口">'
      + step.resources.map(([label, href]) => link(href, esc(label) + ' ' + icon('arrow'), 'text-link')).join('') + '</nav>' : '')
    + '<p><strong>再查一个反例</strong> ' + esc(step.counterexample) + '</p>'
    + workbook(assignment, step, worksheets)
    + '<p class="small">先完成自己的工作簿，再展开参考解；依据是否成立需要你逐项复核。</p>'
    + '<details id="' + esc(referenceId) + '" class="lesson-understanding"><summary>展开本步参考解与反例核对</summary><ol>'
    + step.reference.map(item => '<li>' + esc(item) + '</li>').join('') + '</ol></details>'
    + '<p><strong>' + (next ? '带到下一步' : '交付前核对') + '</strong> ' + esc(step.carry) + '</p>'
    + '<nav class="lesson-jumps" aria-label="跨课作业前后步骤">'
    + (previous ? link(assignmentStepHref(previous), '返回上一步：' + esc(previous.title), 'text-link') : '')
    + (next ? link(assignmentStepHref(next), '进入下一步：' + esc(next.title) + ' ' + icon('arrow'), 'text-link')
      : link(assignmentStepHref(assignment.steps[0]), '返回作业起点', 'text-link'))
    + '</nav><p class="small">' + esc(assignment.sourceNote) + '</p></section>';
}

export function courseAssignmentSection(courseId, chapterId, worksheets = {}) {
  const entries = assignmentsForLesson(courseId + '/' + chapterId);
  return entries.length ? '<div id="lesson-assignment" tabindex="-1" aria-label="跨课作业">'
    + entries.map(entry => renderCourseAssignment(entry, worksheets)).join('') + '</div>' : '';
}
