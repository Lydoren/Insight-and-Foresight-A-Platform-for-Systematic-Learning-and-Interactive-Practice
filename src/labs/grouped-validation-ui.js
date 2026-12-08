import { icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { groupAuditCodingHref, groupAuditReplayHref, groupAuditScenario } from '../tools/grouped-validation-audit.js';
import { bindPlayback, playbackMarkup } from './playback.js';
import { makePacket, packetText } from './reproduction.js';

const splits = [
  ['record', '按记录划分'],
  ['object', '按对象划分'],
];
const sceneNames = [
  ['controlled', '固定检验名单'],
  ['classroom', '课堂八条记录'],
];

function actions() {
  return '<div class="gv-actions"><a class="gv-code" data-gv-code href="'
    + groupAuditCodingHref({ scenario:'controlled', split:'record' }, 0) + '">'
    + icon('code') + '用这组划分写代码</a>'
    + '<button type="button" class="gv-report" data-gv-report>' + icon('download')
    + '下载对照报告</button></div><p class="gv-action-note" data-gv-action-note></p>'
    + '<p class="gv-report-status" data-gv-report-status role="status"></p>';
}

export function groupedValidationPage(back, related) {
  return '<article class="page gv-page" data-lab="groupedValidation">'
    + '<nav class="gv-breadcrumb" aria-label="实验位置">'
    + link('#/computer-visual/catalogue/research', icon('flask') + '科研与数据实验', 'text-link')
    + '<span aria-hidden="true">›</span><span aria-current="page">分组验证</span>' + back + '</nav>'
    + '<header class="gv-hero"><div class="gv-hero-copy"><h1>按对象隔离验证</h1>'
    + '<p>固定检验名单，追踪哪些对象跨过训练边界。</p></div>'
    + '<picture><source media="(max-width: 680px)" srcset="assets/grouped-validation-shiji-mobile.webp">'
    + '<img src="assets/grouped-validation-shiji.webp" width="1280" height="427" alt="" fetchpriority="high"></picture>'
    + '<div class="gv-hero-actions">' + actions() + '</div></header>'
    + '<div id="simulation-host"></div>' + related + '</article>';
}

export function groupedValidationThumbnail() {
  return '<img class="gv-thumb" src="assets/grouped-validation-shiji-mobile.webp" width="130" height="76" alt="" loading="lazy">';
}

function planShell(split, title, id) {
  return '<section class="gv-plan" data-gv-plan="' + split + '" aria-labelledby="' + id + '-' + split + '">'
    + '<header><h3 id="' + id + '-' + split + '">' + icon('layers') + title + '</h3>'
    + '<div class="gv-score"><span>当前答对</span><output data-gv-score>—</output></div></header>'
    + '<div class="gv-trays" data-gv-trays></div><p class="gv-trace" data-gv-trace></p><footer><p data-gv-overlap></p>'
    + '<button type="button" data-gv-mode="' + split + '" aria-pressed="false" aria-label="用'
    + title + '写代码">选用此划分</button></footer></section>';
}

function workspace(id, embedded, onSave) {
  return '<div class="gv-workspace" data-gv-workspace>'
    + (embedded ? '<div class="gv-embedded-header">' + actions() + '</div>' : '')
    + '<section class="gv-scenarios" aria-label="实验场景"><div class="gv-scenario-bar">'
    + '<strong>' + icon('flask') + '实验场景</strong><div role="group" aria-label="选择实验场景">'
    + sceneNames.map(([key, label]) => '<button type="button" data-gv-scenario="' + key
      + '" aria-pressed="false">' + label + '</button>').join('')
    + '</div></div><p data-gv-description></p></section>'
    + '<section class="gv-playback" aria-label="检验进度" data-gv-step="0">'
    + playbackMarkup(id, { extraSettings:'', settingsLabel:'设置' }) + '<p role="status" data-gv-progress></p></section>'
    + '<div class="gv-board" aria-label="划分对照">' + splits.map(([split, title]) => planShell(split, title, id)).join('') + '</div>'
    + '<section class="gv-explanation"><h3>标签记忆规则</h3>'
    + '<p>示例只记住训练中出现的对象及其标签，遇见新对象就预测为 0。'
    + '卡片编号的字母代表对象，数字区分它的多次记录。本次得分仅对应这份合成数据和这条规则。</p>'
    + '<div class="gv-notes-actions"><a class="text-link" data-gv-replay>' + icon('route') + '本步回放</a>'
    + '<button type="button" data-gv-classroom-report hidden>' + icon('download') + '下载课堂复现文件</button></div></section>'
    + (onSave ? '<section class="gv-observe"><label for="' + id + '-observe">记录你的观察</label>'
      + '<p>两边有重复对象时，哪一条检验记录的预测发生了变化？</p>'
      + '<textarea id="' + id + '-observe" data-gv-note maxlength="800" rows="2"></textarea>'
      + '<button type="button" data-gv-save>保存实验记录</button><p data-gv-save-status role="status"></p></section>' : '')
    + '</div>';
}

function tray(lane, rows, shared, { predictions = [], step = 0, tracedGroup } = {}) {
  const isTest = lane === 'test';
  const title = isTest ? '检验记录' : '训练记录';
  const cards = rows.map(({ id, group, label }, index) => {
    const prediction = isTest && index < step ? predictions[index] : undefined;
    return '<li class="gv-specimen" data-gv-row="' + id + '" data-gv-group="' + group + '" data-gv-label="' + label + '"'
      + (shared.includes(group) ? ' data-gv-shared' : '')
      + (!isTest && group === tracedGroup ? ' data-gv-match' : '')
      + (isTest && index === step - 1 ? ' aria-current="step"' : '') + '>'
      + '<strong>' + id + '</strong><span class="gv-face" aria-hidden="true"></span>'
      + '<span class="gv-class">类别 ' + label + '</span>'
      + (isTest ? '<span class="gv-prediction"'
        + (prediction === undefined ? '' : ' data-gv-prediction="' + prediction + '" data-gv-correct="' + (prediction === label) + '"')
        + '>' + (prediction === undefined ? '待预测' : '预测 ' + prediction + (prediction === label ? ' ✓' : ' ×')) + '</span>' : '')
      + '</li>';
  }).join('');
  return '<div class="gv-tray" data-gv-lane="' + lane + '"><p>'
    + icon(isTest ? 'flask' : 'data') + '<strong>' + title + '</strong><span>' + rows.length + ' 条</span></p>'
    + '<ul aria-label="' + title + '">' + cards + '</ul></div>';
}

function observed(plan, step) {
  const { sharedGroups, predictions } = plan.result;
  const correct = predictions.slice(0,step).filter((label,index) => label === plan.testRows[index].label).length;
  return { tested:step, correct, accuracy:step ? correct / step : null, overlap:sharedGroups.length };
}

function predictionTrace(plan, step) {
  if (!step) return '播放后会高亮本步检验记录和同组训练记录。';
  const { id, group } = plan.testRows[step-1];
  const matches = plan.trainRows.filter(row => row.group === group);
  const reason = matches.length
    ? '训练中找到同组 ' + matches.map(row => row.id).join('、')
    : '训练中未见对象 ' + group + '，沿用默认值';
  return id + ' · ' + reason + ' · 预测 ' + plan.result.predictions[step-1];
}

let nextMount = 0;
export function mountGroupedValidation(host, { session, onSave, onSuspend } = {}) {
  const id = 'gv-' + (++nextMount);
  const page = host.closest('.gv-page');
  const savedParameters = session?.parameters;
  let scenario = groupAuditScenario(savedParameters?.scenario ?? (savedParameters?.split ? 'classroom' : 'controlled'))
    ?? groupAuditScenario('controlled');
  let split = savedParameters?.split === 'object' ? 'object' : 'record';
  let currentStep = 0;
  let disposed = false;
  let saving = false;
  host.innerHTML = workspace(id, !page, onSave);
  const root = host.firstElementChild;
  const controls = page ?? root;
  const q = selector => root.querySelector(selector);
  const code = controls.querySelector('[data-gv-code]');
  const report = controls.querySelector('[data-gv-report]');
  const actionNote = controls.querySelector('[data-gv-action-note]');
  const reportStatus = controls.querySelector('[data-gv-report-status]');
  const note = q('[data-gv-note]');
  const description = q('[data-gv-description]');
  const progress = q('[data-gv-progress]');
  const stepSection = q('[data-gv-step]');
  const panels = [...root.querySelectorAll('[data-gv-plan]')];
  const sceneButtons = [...root.querySelectorAll('[data-gv-scenario]')];
  const parameters = () => ({ scenario:scenario.id, split });
  if (note) note.value = session?.observation ?? '';

  function selectPlan() {
    for (const panel of panels) {
      const selected = panel.dataset.gvPlan === split;
      const button = panel.querySelector('[data-gv-mode]');
      button.setAttribute('aria-pressed',String(selected));
      button.textContent = selected ? '当前用于写代码' : '选用此划分';
      panel.toggleAttribute('data-gv-selected',selected);
    }
    const title = splits.find(([key]) => key === split)[1];
    actionNote.textContent = '代码练习使用「' + title + '」';
    code.href = groupAuditCodingHref(parameters(),currentStep);
    q('[data-gv-replay]').href = groupAuditReplayHref(parameters(),currentStep);
  }

  function render(step) {
    currentStep = step;
    description.textContent = scenario.description;
    for (const button of sceneButtons) {
      button.setAttribute('aria-pressed',String(button.dataset.gvScenario === scenario.id));
    }
    for (const panel of panels) {
      const plan = scenario.plans[panel.dataset.gvPlan];
      const { sharedGroups, predictions } = plan.result;
      const { correct, tested, overlap } = observed(plan,step);
      panel.querySelector('[data-gv-score]').textContent = tested ? correct + '/' + tested : '—';
      panel.querySelector('[data-gv-trays]').innerHTML = tray('train',plan.trainRows,sharedGroups,
        { tracedGroup:plan.testRows[step-1]?.group })
        + tray('test',plan.testRows,sharedGroups,{ predictions, step });
      panel.querySelector('[data-gv-trace]').textContent = predictionTrace(plan,step);
      panel.querySelector('[data-gv-overlap]').innerHTML = '<strong>' + overlap + '</strong> 个重复对象'
        + (overlap ? '<span> · ' + sharedGroups.join('、') + '</span>' : '');
    }
    stepSection.dataset.gvStep = String(step);
    progress.textContent = step === 0 ? '先看两列的重复对象，再播放检验。'
      : step === scenario.totalSteps ? '两列都已检验完毕。对照相同对象在训练和检验中的分布。'
      : '两列各完成 ' + step + ' 条检验，描边卡片是本步记录。';
    q('[data-gv-classroom-report]').hidden = scenario.id !== 'classroom';
    selectPlan();
  }

  const playback = bindPlayback(root, {
    getMax: () => scenario.totalSteps,
    onFrame: render,
    initialStep: session?.step ?? savedParameters?.step,
    interval:820,
  });
  playback.speed(session?.speed);
  q('[data-playback-speed]').value = String(playback.state().speed);

  function exportComparison() {
    playback.pause();
    const plans = Object.fromEntries(Object.entries(scenario.plans).map(([key, plan]) => [
      key, { input:plan.input, result:plan.result, observed:observed(plan,currentStep) },
    ]));
    const data = { format:'shiji-group-holdout', version:1, ...parameters(), step:currentStep, plans };
    const downloaded = downloadText('grouped-validation-' + scenario.id + '.json',JSON.stringify(data,null,2) + '\n','application/json');
    reportStatus.textContent = downloaded ? '已下载两种划分的完整输入、结果与本步读数。' : '当前浏览器无法下载报告。';
  }

  async function handleClick(event) {
    const button = event.target.closest('button');
    const next = button?.dataset.gvScenario;
    if (next && next !== scenario.id) {
      scenario = groupAuditScenario(next);
      reportStatus.textContent = '';
      playback.seek(0);
      return;
    }
    if (button?.dataset.gvMode) {
      split = button.dataset.gvMode;
      reportStatus.textContent = '';
      selectPlan();
      return;
    }
    if (button === report) exportComparison();
    if (button?.hasAttribute('data-gv-classroom-report') && scenario.id === 'classroom') {
      playback.pause();
      const packet = makePacket('groupedValidation',{ split },currentStep);
      const downloaded = downloadText('grouped-validation-classroom-reproduction.json',packetText(packet),'application/json');
      reportStatus.textContent = downloaded ? '已下载课堂文件，可在实验复现页复查。' : '当前浏览器无法下载课堂文件。';
    }
    if (!button?.hasAttribute('data-gv-save') || saving) return;
    playback.pause();
    const saveStatus = q('[data-gv-save-status]');
    saving = true;
    button.disabled = true;
    try {
      const result = { ...observed(scenario.plans[split],currentStep), step:currentStep, observation:note.value.trim() };
      const saved = await onSave({ type:'groupedValidation', parameters:parameters(), result });
      if (!disposed) saveStatus.textContent = saved === false ? '保存失败，请下载对照报告。' : '已保存划分、进度和观察。';
    } catch {
      if (!disposed) saveStatus.textContent = '保存失败，请稍后再试。';
    } finally {
      saving = false;
      if (!disposed) button.disabled = false;
    }
  }
  controls.addEventListener('click',handleClick);

  return () => {
    if (disposed) return;
    disposed = true;
    onSuspend?.({ parameters:parameters(), step:currentStep, speed:playback.state().speed, observation:note?.value ?? '' });
    playback.dispose();
    controls.removeEventListener('click',handleClick);
    root.remove();
  };
}
