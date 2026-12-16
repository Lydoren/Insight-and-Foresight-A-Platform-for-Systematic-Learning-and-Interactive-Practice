import { worksheetRecord, updateWorksheet, checkWorksheet, workbookProgress, buildWorkbookReport } from '../tools/assignment-workbook.js';

export function createWorkbookController({ state, main, saveState, downloadText, notify, render,
  initialStatus = '', document = globalThis.document }) {
  let workbookSaveStatus = initialStatus;
  const workbookSaveMessage = () => workbookSaveStatus === 'failed'
    ? '当前浏览器未能保存。草稿仍在本次页面内存中，刷新或关闭可能丢失，请先导出报告备份。'
    : workbookSaveStatus === 'saved' ? '工作簿草稿已保存到当前浏览器。' : '输入会尝试保存在当前浏览器，也可以导出备份。';
  function showWorkbookSaveStatus() {
    for (const el of main.querySelectorAll('.workbook-save-status')) {
      const message = workbookSaveMessage();
      if (el.textContent !== message) el.textContent = message;
      el.dataset.status = workbookSaveStatus;
    }
  }
  function captureWorkbookForm(form) {
    const { assignmentId, stepId } = form.dataset;
    if (!worksheetRecord(state.worksheets, assignmentId, stepId)) return false;
    for (const el of form.querySelectorAll('[data-workbook-field]')) {
      state.worksheets = updateWorksheet(state.worksheets, assignmentId, stepId, el.dataset.workbookField, el.value);
    }
    return true;
  }
  function saveWorkbook(form) {
    const ok = saveState(state, form.dataset.assignmentId + '/' + form.dataset.stepId);
    workbookSaveStatus = ok ? 'saved' : 'failed';
    showWorkbookSaveStatus();
    return ok;
  }
  function updateWorkbookDisplay(form) {
    const { assignmentId, stepId } = form.dataset;
    const entry = worksheetRecord(state.worksheets, assignmentId, stepId);
    if (!entry) return;
    if (!entry.checked) {
      form.querySelector('.workbook-feedback').textContent = '草稿尚未核对或已修改，请核对可计算结果。书写依据不会被自动判分。';
      for (const el of form.querySelectorAll('.workbook-field-result')) { el.textContent = ''; el.dataset.status = ''; }
      for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
    }
    const progress = workbookProgress(assignmentId, state.worksheets);
    [...form.querySelectorAll('.workbook-progress li')].forEach((el, i) => {
      const p = progress[i];
      if (p) el.textContent = '第' + (i + 1) + '步：' + p.status + '；' + (p.missing ? p.missing + '项未填' : '输入已填齐') + '；依据' + (p.evidence ? '已记录' : '未填');
    });
    form.querySelector('.workbook-report-content').textContent = buildWorkbookReport(assignmentId, state.worksheets);
  }
  function handleWorkbookInput(event) {
    const form = event.target.closest?.('[data-workbook-form]');
    if (!form || !event.target.dataset.workbookField) return false;
    if (!captureWorkbookForm(form)) return false;
    saveWorkbook(form);
    updateWorkbookDisplay(form);
    return true;
  }
  function handleWorkbookAction(action, el) {
    if (!['assignment-save', 'assignment-export'].includes(action)) return false;
    const form = el.closest('[data-workbook-form]');
    if (!form || !captureWorkbookForm(form)) return true;
    const saved = saveWorkbook(form);
    updateWorkbookDisplay(form);
    if (action === 'assignment-save') notify(saved ? '本步草稿已保存' : workbookSaveMessage());
    else {
      const report = buildWorkbookReport(form.dataset.assignmentId, state.worksheets);
      const downloaded = downloadText(form.dataset.assignmentId + '-三步学习工作簿.txt', report, 'text/plain;charset=utf-8');
      notify(downloaded ? '已导出三步答案、依据和缺项记录' : '下载未启动，可展开合并报告后复制保存。');
      if (!downloaded) form.querySelector('.workbook-report').open = true;
    }
    return true;
  }
  function handleWorkbookSubmit(event) {
    const form = event.target.closest?.('[data-workbook-form]');
    if (!form) return false;
    event.preventDefault();
    if (!captureWorkbookForm(form)) return true;
    state.worksheets = checkWorksheet(state.worksheets, form.dataset.assignmentId, form.dataset.stepId);
    saveWorkbook(form);
    const feedbackId = form.querySelector('.workbook-feedback').id;
    render();
    const feedback = document.getElementById(feedbackId);
    feedback?.focus({ preventScroll: true });
    feedback?.scrollIntoView({ block: 'nearest' });
    return true;
  }
  return { showWorkbookSaveStatus, handleWorkbookInput, handleWorkbookAction, handleWorkbookSubmit };
}
