import { icon } from './ui.js';
import { downloadStudyServiceArchive, runStudyServiceCase } from '../tools/study-service-handoff.js';
import { checkedStudyServiceCase, checkedStudyServiceSuite, maxStudyServiceCases, studyServiceCaseKinds } from '../../assets/study-service/cases.mjs';

const storageKey = 'shiji:study-service-cases:v1';
const example = { kind: 'replay', task: '读懂一次幂等重试', minutes: 30, status: 201 };

export function studyServiceHandoff() {
  return '<section class="studio-service-handoff" data-studio-service-section="my-checks" aria-labelledby="studio-service-mine-title">'
    + '<header><h2 id="studio-service-mine-title" tabindex="-1">我的接口验收</h2><p>用同一份用例核对响应和磁盘记录。</p></header>'
    + '<div class="studio-service-handoff-grid">'
    + '<form class="service-case-editor" data-service-case-form novalidate><h3>编写用例</h3><div class="service-case-fields">'
    + '<label>用例类型<select name="kind">' + Object.entries(studyServiceCaseKinds).map(([value, title]) =>
      '<option value="' + value + '"' + (value === 'replay' ? ' selected' : '') + '>' + title + '</option>').join('') + '</select></label>'
    + '<label>任务标题<input name="task" type="text" maxlength="120" value="复习二分查找"></label>'
    + '<label>学习分钟<input name="minutes" type="text" inputmode="decimal" maxlength="24" value="25"></label>'
    + '<label>预期状态<select name="status"><option value="201">201 已创建</option><option value="400">400 字段错误</option></select></label>'
    + '</div><p class="service-case-help" data-service-case-help aria-live="polite"></p>'
    + '<div class="service-case-buttons"><button class="service-case-add" type="submit" data-service-case-add>添加用例</button>'
    + '<button class="service-case-primary" type="button" data-service-case-run>' + icon('play') + '运行我的用例</button>'
    + '<button class="service-case-cancel" type="button" data-service-case-cancel hidden>取消编辑</button></div></form>'
    + '<div class="service-case-results" data-service-case-results aria-label="验收用例列表"></div>'
    + '<aside class="service-case-local" aria-labelledby="service-case-local-title"><h3 id="service-case-local-title">' + icon('code') + '本机验收</h3>'
    + '<p>解压后进入 <code>studio-study-service</code>，用 Node.js 20 或更新版运行。测试会启动 HTTP 服务并重启读取临时存档。</p>'
    + '<pre class="service-case-command"><code>npm run check:mine</code></pre>'
    + '<button class="service-case-primary" type="button" data-service-case-download>' + icon('download') + '下载含用例的项目 ZIP</button></aside>'
    + '</div><p class="service-case-feedback" role="status" data-service-case-feedback></p></section>';
}

function loadCases() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && !saved.length) return [];
    return checkedStudyServiceSuite(saved);
  } catch {
    return [{ ...example }];
  }
}

const hints = {
  create: '核对标题、时长和列表中的记录。',
  replay: '同键重试应返回 200，同键改动应返回 409。',
  invalid: '试试空标题、空分钟、小数或超出 1440 的分钟数。',
};

function createElement(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

export function mountStudyServiceHandoff(root, signal) {
  const section = root.querySelector('.studio-service-handoff');
  if (!section) return;
  const by = selector => section.querySelector(selector);
  const form = by('[data-service-case-form]');
  const kind = form.elements.namedItem('kind');
  const status = form.elements.namedItem('status');
  const task = form.elements.namedItem('task');
  const minutes = form.elements.namedItem('minutes');
  const submit = by('[data-service-case-add]');
  const run = by('[data-service-case-run]');
  const download = by('[data-service-case-download]');
  const cancel = by('[data-service-case-cancel]');
  const feedback = by('[data-service-case-feedback]');
  const list = by('[data-service-case-results]');
  let cases = loadCases();
  let editIndex = null;
  let outcomes = [];
  let busy = false;

  function syncHint() {
    by('[data-service-case-help]').textContent = hints[kind.value];
  }

  function render() {
    list.replaceChildren();
    if (!cases.length) list.append(createElement('p', '添加一条用例，再运行或下载。', 'service-case-empty'));
    for (const [index, item] of cases.entries()) {
      const result = outcomes[index];
      const row = createElement('article', null, 'service-case-row');
      const summary = createElement('div', null, 'service-case-summary');
      summary.append(
        createElement('h4', studyServiceCaseKinds[item.kind]),
        createElement('p', (item.task.trim() || '空任务') + ' · ' + (item.minutes === null ? '空分钟' : item.minutes + ' 分钟')
          + ' · 预期 ' + item.status),
      );
      const resultView = createElement('div', null, 'service-case-result');
      if (result) {
        const resultLabel = createElement('strong', result.passed ? '通过' : '需修正');
        resultLabel.dataset.passed = String(result.passed);
        const chips = createElement('div', null, 'service-case-trace');
        for (const step of result.steps) chips.append(createElement('span', step.label + ' ' + step.status));
        resultView.append(resultLabel, chips, createElement('p', result.count + ' 条记录 · 共 ' + result.total + ' 分钟'));
        for (const issue of result.issues) resultView.append(createElement('p', issue, 'service-case-issue'));
      } else {
        resultView.append(createElement('p', '待运行'));
      }
      const controls = createElement('div', null, 'service-case-row-actions');
      for (const [action, title] of [['edit', '编辑'], ['remove', '移除']]) {
        const button = createElement('button', title);
        button.type = 'button';
        button.dataset.serviceCaseAction = action;
        button.dataset.caseIndex = String(index);
        button.setAttribute('aria-label', title + '第 ' + (index + 1) + ' 条用例');
        controls.append(button);
      }
      row.append(summary, resultView, controls);
      list.append(row);
    }
    run.disabled = cases.length === 0;
    download.disabled = busy || cases.length === 0;
    submit.disabled = cases.length >= maxStudyServiceCases && editIndex === null;
    submit.textContent = editIndex === null ? '添加用例' : '保存用例';
    cancel.hidden = editIndex === null;
  }

  function persist(message) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cases));
      feedback.textContent = message;
    } catch {
      feedback.textContent = message + ' 当前浏览器无法保存，仍可下载 ZIP。';
    }
  }

  function resetEditor() {
    editIndex = null;
    form.reset();
    syncHint();
  }

  kind.addEventListener('change', () => {
    status.value = kind.value === 'invalid' ? '400' : '201';
    syncHint();
  }, { signal });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submit.disabled) return;
    const rawMinutes = minutes.value.trim();
    const number = rawMinutes && Number(rawMinutes);
    if (rawMinutes && !Number.isFinite(number)) {
      feedback.textContent = '请输入一个数值，或留空以测试缺少分钟。';
      minutes.focus();
      return;
    }
    const item = checkedStudyServiceCase({
      kind: kind.value, task: task.value, minutes: rawMinutes ? number : null, status: Number(status.value),
    });
    const adding = editIndex === null;
    if (adding) cases.push(item);
    else cases[editIndex] = item;
    outcomes = [];
    resetEditor();
    render();
    persist(adding ? '用例已添加。' : '用例已更新。');
    if (submit.disabled) run.focus();
  }, { signal });

  run.addEventListener('click', () => {
    outcomes = cases.map(runStudyServiceCase);
    render();
    feedback.textContent = '浏览器模拟通过 ' + outcomes.filter(result => result.passed).length + ' / ' + outcomes.length + ' 条。';
  }, { signal });

  cancel.addEventListener('click', () => {
    resetEditor();
    render();
    task.focus();
  }, { signal });

  list.addEventListener('click', event => {
    const button = event.target.closest('[data-service-case-action]');
    if (!button) return;
    const index = Number(button.dataset.caseIndex);
    if (button.dataset.serviceCaseAction === 'edit') {
      const item = cases[index];
      editIndex = index;
      kind.value = item.kind;
      task.value = item.task;
      minutes.value = item.minutes ?? '';
      status.value = String(item.status);
      syncHint();
      render();
      task.focus();
      return;
    }
    cases.splice(index, 1);
    outcomes = [];
    resetEditor();
    render();
    persist('已移除该用例。');
    task.focus();
  }, { signal });

  download.addEventListener('click', async () => {
    busy = true;
    render();
    feedback.textContent = '正在打包项目…';
    try {
      await downloadStudyServiceArchive(cases);
      if (!signal?.aborted) feedback.textContent = '项目已交给浏览器下载。解压后运行 npm run check:mine。';
    } catch {
      if (!signal?.aborted) feedback.textContent = '项目打包失败。请确认页面资源已加载后重试。';
    } finally {
      busy = false;
      if (!signal?.aborted) render();
    }
  }, { signal });

  syncHint();
  render();
}
