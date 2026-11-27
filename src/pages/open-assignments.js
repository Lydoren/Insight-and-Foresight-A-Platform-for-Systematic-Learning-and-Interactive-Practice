import { state, saveState, downloadText, esc, icon, link, getSubject, learnHref, missing } from '../core/context.js';
import { openAssignments } from '../content/open-assignments.js';
import { assignmentsById, answerTemplate, checkOpenAnswer, fixtureCSV, openAnswerLimit, openAnswerStatus, openReport, parseOpenAnswer } from '../tools/open-assignment.js';

const notices = new Map();
let requestNumber = 0;

function resultsTable(task, record) {
  const result = checkOpenAnswer(task,record);
  const hasAnswers = result.rows.some(row=>row.cells.some(cell=>cell.status!=='missing'));
  const cells = result.rows.map(({condition,cells}) => '<tbody><tr class="oa-case-heading">'
    + '<th colspan="3" scope="rowgroup">' + esc(condition.label) + ' · ' + esc(condition.id) + '</th></tr>'
    + cells.map(({metric,actual,status}) => '<tr><th scope="row">' + esc(metric.label) + '</th>'
      + '<td>' + (actual === undefined ? '—' : esc(String(actual) + (metric.unit?' '+metric.unit:''))) + '</td>'
      + '<td class="oa-answer-' + status + '">' + openAnswerStatus[status] + '</td></tr>').join('') + '</tbody>').join('');
  return '<section class="oa-results" aria-labelledby="oa-results-heading"><h3 id="oa-results-heading" tabindex="-1">结果核对</h3>'
    + '<p class="oa-status" role="status" tabindex="-1">' + esc(notices.get(task.id) || '') + '</p>'
    + '<p>' + (hasAnswers ? result.checked + ' / ' + result.total + ' 项读数一致。' : '填写结果模板后，打开 CSV 或 TSV 进行核对。') + '</p>'
    + (hasAnswers ? '<table><thead><tr><th scope="col">读数</th><th scope="col">你的结果</th><th scope="col">核对</th></tr></thead>' + cells + '</table>' : '')
    + '</section>';
}

function inputTable(task) {
  const varyingFields = task.conditions.every(item=>item.rows.length===1)
    ? task.fixtureColumns.filter(({id})=>new Set(task.conditions.map(item=>item.rows[0][id])).size>1)
    : [];
  return '<table><thead><tr><th scope="col">条件</th><th scope="col">编号</th><th scope="col">已知数据</th></tr></thead><tbody>'
    + task.conditions.map(condition => '<tr><th scope="row">' + esc(condition.label) + '</th><td>' + esc(condition.id)
      + '</td><td>' + (varyingFields.length ? varyingFields.map(col=>esc(col.label)+' '+esc(String(condition.rows[0][col.id]))
        +(col.unit?' '+esc(col.unit):'')).join('<br>') : condition.rows.length+' 行') + '</td></tr>').join('') + '</tbody></table>'
    + '<details class="oa-fields"><summary>查看字段与单位</summary><dl>'
    + [...task.fixtureColumns,...task.metrics].map(col=>'<div><dt>' + esc(col.id) + '</dt><dd>' + esc(col.label)
      + (col.unit?' · '+esc(col.unit):'') + '</dd></div>').join('') + '</dl></details>';
}

function noteAndRubric(task, record) {
  return '<div class="oa-evidence"><h3>解释你的判断</h3><ol>'
    + task.prompts.map(prompt=>'<li>'+esc(prompt)+'</li>').join('')+'</ol>'
    + '<label for="open-explanation">我的过程与依据</label><textarea id="open-explanation" maxlength="5000" rows="5">'
    + esc(record.explanation || '') + '</textarea><fieldset><legend>交付前自查</legend>'
    + task.rubric.map((item,i)=>'<label><input type="checkbox" data-open-rubric="'+i+'" '+(record.rubric?.[i]?'checked':'')+'><span>'
      +esc(item)+'</span></label>').join('')+'</fieldset>'
    + '<p class="oa-save-status" role="status"></p><button type="button" class="button primary" data-open-download="report">'
    + icon('download')+'导出作业报告</button></div>';
}

export function openAssignmentsPage(id=openAssignments[0].id) {
  const task = assignmentsById.get(id);
  if (!task) return missing('#/open-assignments','返回开放作业');
  const { visual } = getSubject(task.subject);
  const record = state.openAssignmentRecords[task.id] || {};
  return '<div class="page oa-page" data-open-task="' + esc(id) + '" style="--oa-accent:' + visual.accent + ';--oa-soft:' + visual.soft + '">'
    + '<header class="oa-hero"><div class="oa-hero-copy"><h1>开放作业</h1><p>从原始数据出发，交出自己的结果。</p>'
    + '<div class="oa-actions"><button type="button" class="button primary" data-open-download="fixture">'+icon('download')+'下载任务数据</button>'
    + '<button type="button" class="button primary" data-open-file>'+icon('upload')+'打开我的结果</button>'
    + '<input id="open-answer-file" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" hidden></div></div>'
    + '<img class="oa-art" src="assets/open-assignment-apparatus.jpg" width="900" height="443" alt=""></header>'
    + '<nav class="oa-subjects" aria-label="按学科选择开放作业">' + openAssignments.map(item =>
      '<a href="#/open-assignments/' + esc(item.id) + '"' + (item.id===id?' aria-current="page"':'') + '>' + esc(getSubject(item.subject).title)
      + '</a>').join('') + '</nav>'
    + '<div class="oa-workspace"><section class="oa-brief"><h2 tabindex="-1">' + esc(task.title) + '</h2><p>' + esc(task.intro) + '</p>'
    + inputTable(task) + '</section>'
    + '<aside><h2>交付要求</h2><p>' + esc(task.deliverable) + '</p><p>数值结果按条件核对。过程和判断依据请按清单自查。</p>'
    + '<button type="button" class="button primary" data-open-download="template">下载结果模板 ' + icon('download') + '</button>'
    + '<nav aria-label="相关课程和实验">' + link(learnHref(task.courseId,task.chapterId),'查看相关课程 '+icon('arrow'))
    + link('#/experiments/'+task.labId,'打开关联实验 '+icon('arrow')) + '</nav></aside><div class="oa-work-content">'
    + resultsTable(task,record) + noteAndRubric(task,record) + '</div></div></div>';
}

function taskFor(element) {
  return assignmentsById.get(element.closest?.('[data-open-task]')?.dataset.openTask);
}

function remember(task, delta) {
  const existing = state.openAssignmentRecords[task.id];
  const record = { rows:{},explanation:'',rubric:[],...existing,...delta };
  state.openAssignmentRecords[task.id] = record;
  return saveState(state);
}

export function handleOpenAssignmentClick(event) {
  const button = event.target.closest?.('[data-open-file], [data-open-download]');
  if (!button) return false;
  const task = taskFor(button);
  if (!task) return false;
  if (button.hasAttribute('data-open-file')) {
    document.getElementById('open-answer-file').click();
    return true;
  }
  const kind = button.dataset.openDownload;
  const report = kind === 'report';
  const text = report ? openReport(task,state.openAssignmentRecords[task.id])
    : kind === 'fixture' ? fixtureCSV(task) : answerTemplate(task);
  const filename = task.id + (report ? '-作业报告.txt' : kind === 'fixture' ? '-任务数据.csv' : '-结果模板.csv');
  const saved = downloadText(filename,text,report?'text/plain;charset=utf-8':'text/csv;charset=utf-8');
  const status = button.closest('[data-open-task]').querySelector(report ? '.oa-save-status' : '.oa-status');
  status.textContent = saved ? '已开始下载。' : '当前浏览器无法下载，请检查浏览器设置。';
  return true;
}

export function handleOpenAssignmentInput(event, render) {
  const el = event.target;
  const task = taskFor(el);
  if (!task) return false;
  if (el.id === 'open-answer-file') {
    const file = el.files?.[0];
    if (!file) return true;
    const request = ++requestNumber;
    (async () => {
      const current = () => request === requestNumber && el.isConnected;
      try {
        if (file.size > openAnswerLimit) throw new Error('结果文件最多 64 KB。');
        const rows = parseOpenAnswer(task,await file.text());
        if (!current()) return;
        const saved = remember(task,{rows});
        notices.set(task.id,saved?'已读取并保存本次结果。':'已读取结果。浏览器未能保存，请先导出作业报告。');
      } catch (error) {
        if (!current()) return;
        notices.set(task.id,error.message || '无法读取文件，请重试。');
      }
      render();
      document.querySelector('.oa-status')?.focus();
    })();
    return true;
  }
  if (el.id === 'open-explanation' || el.dataset.openRubric !== undefined) {
    const page = el.closest('[data-open-task]');
    const explanation = page.querySelector('#open-explanation').value;
    const rubric = [...page.querySelectorAll('[data-open-rubric]')].map(input=>input.checked);
    const saved = remember(task,{explanation,rubric});
    page.querySelector('.oa-save-status').textContent = saved ? '已保存在当前浏览器。' : '未能保存，请导出作业报告以保留当前内容。';
    return true;
  }
  return false;
}
