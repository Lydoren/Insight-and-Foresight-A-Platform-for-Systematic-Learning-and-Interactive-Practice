import { state, esc, link, icon, learnHref, missing, saveState, notify, downloadText } from '../core/context.js';
import { teachingPlans } from '../content/teaching-plans.js';
import { coursePaths } from '../content/course-paths.js';
import { checkPracticumAnswer, practicumRecord, practicumReport } from '../tools/practicum.js';
import { teachingFrame, teachingNavigation, stepNumber } from '../components/teaching-layout.js';

function matched(subject, stage) {
  const task = teachingPlans[subject].stages[stage.id].task;
  const record = state.practicum[subject + '/' + stage.id];
  return record?.checked === true && checkPracticumAnswer(task, record.answer) === true;
}

export function practicumPage(subject = 'math', stageId) {
  if (!Object.hasOwn(teachingPlans, subject)) return missing();
  const plan = teachingPlans[subject];
  const { stages } = coursePaths[subject];
  const selected = stageId ? stages.find(stage => stage.id === stageId)
    : stages[0];
  if (!selected) return missing();
  const position = stages.indexOf(selected);
  const { task, bridge } = plan.stages[selected.id];
  const key = subject + '/' + selected.id;
  const record = practicumRecord(state.practicum[key]);
  const done = stages.filter(stage => matched(subject, stage)).length;
  const next = stages[position + 1];
  const navigation = teachingNavigation({
    label: '实训任务', route: 'practicum', subject, stages, selected,
    stageLabel: stage => plan.stages[stage.id].task.title,
    marker: stage => matched(subject, stage) ? '<span class="sr-only">，已核对</span>' + icon('check') : '',
  });
  const result = record.checked ? checkPracticumAnswer(task, record.answer) : null;
  const content = `<section class="teaching-content" data-practicum="${key}" aria-labelledby="practicum-title">
    <p class="teaching-kicker">任务 ${stepNumber(position)} · ${esc(selected.title)}</p>
    <h2 id="practicum-title" tabindex="-1">${esc(task.title)}</h2>
    <p class="teaching-scenario">${esc(task.scenario)}</p>
    <form id="practicum-form" class="teaching-section">
      <h3>核对你的结果</h3>
      <div class="practicum-entry">
        <label class="practicum-prompt" for="practicum-answer">${esc(task.prompt)}</label>
        <span class="practicum-number"><input id="practicum-answer" type="text" inputmode="decimal" maxlength="64"
          value="${esc(record.answer)}" autocomplete="off" required aria-describedby="practicum-unit">
          <span id="practicum-unit">${esc(task.unit)}</span></span>
        <button class="button teaching-primary" type="submit">核对结果</button>
      </div>
      <div id="practicum-feedback" role="status">
        ${result === null ? '' : '<p class="practicum-verdict" data-match="' + result + '">'
          + (result ? '数值吻合' : '数值有差异，请对照推导检查。') + '</p>'}
      </div>
      ${result === null ? '' : '<details id="practicum-reasoning" class="teaching-reasoning" open><summary>参考推导</summary><p>'
        + esc(task.reasoning) + '</p></details>'}
    </form>
    <section class="teaching-section">
      <h3><label for="practicum-note">记录你的做法</label></h3>
      <p class="practicum-deliverable">${esc(task.deliverable)}</p>
      <textarea id="practicum-note" rows="4" maxlength="5000">${esc(record.note)}</textarea>
      <div class="practicum-actions">
        <button type="button" class="teaching-text-button" data-action="practicum-export">导出本学科记录 ${icon('download')}</button>
        <span id="practicum-save-status" role="status">${state.practicum[key] ? '已恢复本机草稿' : '草稿自动保存'}</span>
      </div>
    </section>
    <section class="teaching-section teaching-handoff">
      <h3>${next ? '带入下一阶段' : '整理实训成果'}</h3>
      <p>${esc(bridge)}</p>
      <nav aria-label="本任务相关入口">
        ${link('#/routes/' + key, '回到阶段大纲')}
        ${link(learnHref(task.courseId), '学习相关课程')}
        ${link('#/experiments/' + task.experiment, '打开关联实验')}
        ${next ? link('#/practicum/' + subject + '/' + next.id, '下一任务 ' + icon('arrow')) : ''}
      </nav>
    </section>
  </section>`;
  return teachingFrame({
    subject, route: 'practicum', heading: '综合实训', subtitle: plan.title,
    detail: '<p id="practicum-progress" class="teaching-meta">' + stages.length + ' 个任务 · ' + done
      + ' 项吻合</p><details class="practicum-brief"><summary>实训说明</summary><p>' + esc(plan.intro)
      + '</p><p><strong>交付成果</strong> ' + esc(plan.deliverable) + '</p></details>',
    navigation, content,
  });
}

function activeTask() {
  const key = document.querySelector('[data-practicum]')?.dataset.practicum;
  if (!key) return null;
  const [subject, stage] = key.split('/');
  return { key, subject, task: teachingPlans[subject].stages[stage].task };
}

function saveDraft(key, checked) {
  state.practicum[key] = practicumRecord({
    answer: document.querySelector('#practicum-answer').value,
    note: document.querySelector('#practicum-note').value,
    checked,
  });
  return saveState(state);
}

export function handlePracticumInput(event) {
  const { id } = event.target;
  if (id !== 'practicum-answer' && id !== 'practicum-note') return;
  const active = activeTask();
  if (!active) return;
  const { key, subject } = active;
  const current = state.practicum[key];
  const changed = id === 'practicum-answer' && event.target.value !== current?.answer;
  const saved = saveDraft(key, !changed && current?.checked === true);
  document.querySelector('#practicum-save-status').textContent = saved ? '草稿已保存' : '保存失败，请导出记录';
  if (changed) {
    document.querySelector('#practicum-reasoning')?.remove();
    const feedback = document.querySelector('#practicum-feedback');
    if (feedback.textContent.trim()) feedback.textContent = '结果已修改，请重新核对。';
    const { stages } = coursePaths[subject];
    const done = stages.filter(stage => matched(subject, stage)).length;
    document.querySelector('#practicum-progress').textContent = stages.length + ' 个任务 · ' + done + ' 项吻合';
    document.querySelector('.teaching-sidebar [aria-current="step"] .icon')?.remove();
    document.querySelector('.teaching-sidebar [aria-current="step"] .sr-only')?.remove();
  }
}

export function handlePracticumSubmit(event, render) {
  if (event.target.id !== 'practicum-form') return false;
  event.preventDefault();
  const { key, task } = activeTask();
  if (checkPracticumAnswer(task, document.querySelector('#practicum-answer').value) === null) {
    document.querySelector('#practicum-feedback').textContent = '请输入有限数值，单位已在输入框旁标出。';
    document.querySelector('#practicum-answer').focus();
    return true;
  }
  const saved = saveDraft(key, true);
  render();
  const feedback = document.querySelector('#practicum-feedback');
  feedback.tabIndex = -1;
  feedback.focus({ preventScroll: true });
  if (!saved) notify('本次核对已完成，保存失败，请导出记录');
  return true;
}

export function handlePracticumAction(action) {
  if (action !== 'practicum-export') return false;
  const active = activeTask();
  if (!active) return true;
  const { subject } = active;
  notify(downloadText('综合实训-' + subject + '.md', practicumReport(subject, state.practicum), 'text/markdown')
    ? '实训记录已导出' : '导出失败，请重试');
  return true;
}
