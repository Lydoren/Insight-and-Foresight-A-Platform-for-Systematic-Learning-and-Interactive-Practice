import { esc, icon, link, missing, saveState, state } from '../core/context.js';
import { smallIllustratedIcon } from '../components/illustrated-icon.js';
import { introductoryProgress, nextIntroLesson } from '../content/introductory-path.js';
import { computerLearningPaths } from '../content/computer-learning-paths.js';
import { computerModuleById } from '../content/computer-roadmap.js';
import { goalStepAction, groupGoalStepResources } from '../tools/goal-route-actions.js';
import { goalRouteProgress, setGoalStep } from '../tools/goal-route-progress.js';

const rootHref = '#/computer/path';
const groups = [
  ['development', '入门与开发', 'code', ['first-record-import', 'first-project', 'command-line-tool', 'web-release', 'offline-web', 'concurrent-reservation', 'browser-simulation']],
  ['subjects', '学科专项', 'course', ['algorithms', 'verify-data-structure', 'compiler-pipeline', 'database-queries', 'batch-acceptance', 'cohort-dashboard-report', 'systems', 'topology-delivery', 'device-io', 'journal-delivery', 'hardware', 'numerical-calibration', 'ai-data', 'prediction-training', 'monitor-live-model', 'graphics', 'render-stage']],
  ['research', '科研与复现', 'research', ['research', 'research-algorithms', 'research-systems', 'research-graphics', 'research-image-verification', 'research-software-reliability', 'research-ai-data', 'research-hci']],
];
const paths = new Map(computerLearningPaths.map(path => [path.id, path]));
const compact = () => Boolean(globalThis.matchMedia?.('(max-width: 800px)').matches);
const quickLabels = { lab:'实验', code:'代码', project:'项目' };
const quickIcons = { lab:'flask', code:'code', project:'cube' };
const stepTitle = step => step.title || computerModuleById.get(step.id).title;

function goalPicker(selected) {
  const selectedGroup = groups.find(([, , , ids]) => ids.includes(selected.id));
  return '<aside class="goal-picker"><h2>选择学习目标</h2>'
    + '<details class="goal-index-toggle" id="goal-index-toggle"' + (compact() ? '' : ' open') + '><summary>'
    + smallIllustratedIcon(selectedGroup?.[2] || 'course') + '<span>' + esc(selected.title) + icon('arrow') + '</span></summary>'
    + '<nav aria-label="学习目标">' + groups.map(([id, label, glyph, entries]) => {
      const choices = entries.map(pathId => paths.get(pathId));
      return '<details class="goal-group" id="goal-group-' + id + '"' + (entries.includes(selected.id) ? ' open' : '') + '>'
        + '<summary>' + smallIllustratedIcon(glyph) + '<span>' + label + '</span>' + icon('arrow') + '</summary>'
        + '<ul>' + choices.map(path => '<li><a href="' + rootHref + '/' + path.id + '"'
          + (path.id === selected.id ? ' aria-current="page"' : '') + '>' + esc(path.title) + icon('arrow') + '</a></li>').join('')
        + '</ul></details>';
    }).join('') + '</nav></details></aside>';
}

function evidenceDetails(step, title, groups) {
  const checks = step.checks || [];
  if (!groups.length && !checks.length) return '';
  const label = groups.length ? (checks.length ? '配套资源与验收' : '配套资源') : '查看验收要求';
  const criteria = checks.length ? '<section class="goal-criteria" aria-labelledby="goal-criteria-' + step.id + '">'
    + '<h4 id="goal-criteria-' + step.id + '">验收要求</h4>'
    + '<ul class="goal-checks">' + checks.map(check => '<li>' + esc(check) + '</li>').join('') + '</ul></section>' : '';
  const resources = groups.length ? '<nav class="goal-evidence-links" aria-label="' + esc(title + '配套资源') + '">'
    + groups.map(({ kind, label, entries }) => '<div data-goal-resource-kind="' + kind + '"><h4>' + esc(label)
      + '</h4><ul>' + entries.map(entry => '<li>' + link(entry.href, esc(entry.label) + ' ' + icon('arrow')) + '</li>').join('')
      + '</ul></div>').join('') + '</nav>' : '';
  return '<details class="goal-evidence" id="goal-evidence-' + step.id + '"><summary>' + label + '</summary>'
    + criteria + resources + '</details>';
}

function quickActions(entries, title) {
  if (!entries.length) return '';
  return '<nav class="goal-quick-actions" aria-label="' + esc(title + '快捷入口') + '">'
    + entries.map(({kind, label, href}) =>
      '<a data-goal-quick="' + kind + '" href="' + esc(href) + '">' + icon(quickIcons[kind])
      + '<span class="goal-quick-kind">' + quickLabels[kind] + '</span><span>' + esc(label) + '</span></a>').join('')
    + '</nav>';
}

function projectEntry(completed, stages) {
  const {done,total} = introductoryProgress(completed);
  const next = nextIntroLesson(completed);
  const course = done===total ? '基础课已完成 '+done+'/'+total+'。'
    : '基础课 '+done+'/'+total+' '+link(next.href,esc(next.label));
  return '<p data-intro-summary>'+course+'<br>以下 '+stages+' 项按项目成果单独自查。</p>';
}

const starterPage = [
  '<!doctype html>', '<html lang="zh-CN">', '<head>', '  <meta charset="utf-8">',
  '  <meta name="viewport" content="width=device-width, initial-scale=1">',
  '  <title>任务看板</title>', '</head>', '<body>', '  <h1>你好</h1>', '</body>', '</html>', '',
].join('\n');

function stageRow(path, step, index, next) {
  const module = computerModuleById.get(step.id);
  const [actionLabel, href] = goalStepAction(step, module);
  const title = stepTitle(step);
  const checked = state.goalRouteProgress[path.id]?.includes(step.id) ?? false;
  const starter = path.id==='first-project' && step.id==='foundations';
  const {quick, groups} = starter
    ? groupGoalStepResources('',[step.action,...step.resources])
    : groupGoalStepResources(href, step.resources);
  const action = starter
    ? '<a class="goal-action" download="index.html" href="data:text/html;charset=utf-8,'
      + encodeURIComponent(starterPage) + '">下载网页 ' + icon('download') + '</a>'
    : link(href, esc(actionLabel) + ' ' + icon('arrow'), 'goal-action');
  return '<li class="goal-step" data-goal-step="' + step.id + '"' + (checked ? ' data-goal-checked' : '')
    + (next === step.id ? ' data-goal-next' : '') + '><div class="goal-step-row">'
    + '<div class="goal-step-title"><span aria-label="第 ' + (index + 1) + ' 步">' + (index + 1) + '</span>'
    + '<h3 id="goal-step-title-' + step.id + '" tabindex="-1">' + esc(title) + '</h3></div><p>' + esc(step.deliverable) + '</p>'
    + '<div class="goal-step-actions">' + action
    + '<label><input type="checkbox" id="goal-check-' + step.id + '" data-goal-check="' + step.id + '"'
    + (checked ? ' checked' : '') + '><span>完成自查<span class="sr-only"> ' + esc(title) + '</span></span></label></div>'
    + '</div>' + quickActions(quick,title) + evidenceDetails(step,title,groups) + '</li>';
}

function progressLabel(completed, total) {
  return completed + ' / ' + total + ' 已自查';
}

function stageName(step,index,done,next) {
  return '第 ' + (index + 1) + ' 步 · ' + stepTitle(step) + ' · ' + (done ? '已自查' : next ? '下一步' : '待自查');
}

function stageStrip(path, nextStepId) {
  const checked = new Set(state.goalRouteProgress[path.id] || []);
  return '<div class="goal-stage-strip" data-goal-stage-strip role="group" aria-label="跳到学习步骤">'
    + path.steps.map((step,index)=>{
      const done = checked.has(step.id);
      const next = step.id === nextStepId;
      return '<button type="button" data-goal-marker="' + step.id + '" aria-controls="goal-step-title-'+step.id+'"'
        + ' aria-label="' + esc(stageName(step,index,done,next)) + '"' + (done ? ' data-goal-done' : '')
        + (next ? ' aria-current="step"' : '') + '><span aria-hidden="true"></span></button>';
    }).join('') + '</div>';
}

export function computerGoalPage(id) {
  const selectedId = id || state.goalPath || 'first-project';
  const path = paths.get(selectedId);
  if (!path) return missing(rootHref, '返回按目标学');
  const { completed, total, nextStepId } = goalRouteProgress(path, state);

  return '<div class="page goal-page" data-goal-path="' + path.id + '"><header class="goal-hero" data-shiji="connect"><div><h1>按目标学</h1>'
    + '<p><span>沿着先修顺序，</span><span>做出能验收的成果。</span></p></div><picture><source media="(max-width: 680px)" '
    + 'srcset="assets/goal-route-shiji-mobile.webp"><img src="assets/goal-route-shiji.webp" alt="拾迹展开地图，指向金色路径的下一站" '
    + 'width="1085" height="286" fetchpriority="high"></picture></header>'
    + '<div class="goal-layout">' + goalPicker(path) + '<article class="goal-workbook">'
    + '<header class="goal-workbook-head"><div><h2 data-goal-title>' + esc(path.title) + '</h2><p>' + esc(path.outcome) + '</p>'
    + (path.id==='first-project' ? projectEntry(state.completed,total) : '') + '</div>'
    + '<section class="goal-progress" aria-labelledby="goal-progress-title"><h3 id="goal-progress-title">' + (path.id==='first-project' ? '项目自查' : '阶段自查') + '</h3>'
    + '<progress class="sr-only" max="' + total + '" value="' + completed + '" aria-label="阶段自查进度" data-goal-progress></progress>'
    + stageStrip(path,nextStepId)
    + '<span data-goal-count role="status">' + progressLabel(completed, total) + '</span>'
    + '<button type="button" class="goal-resume" data-goal-resume' + (nextStepId ? '' : ' hidden') + '>'
    + '继续下一步 ' + icon('arrow') + '</button><p data-goal-save-note role="status"></p></section></header>'
    + '<section aria-labelledby="goal-steps-title"><h2 id="goal-steps-title">学习步骤</h2><ol class="goal-steps">'
    + path.steps.map((step, index) => stageRow(path, step, index, nextStepId)).join('') + '</ol></section></article></div></div>';
}

export function mountComputerGoal(root) {
  const path = paths.get(root.dataset.goalPath);
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const progress = root.querySelector('[data-goal-progress]');
  const count = root.querySelector('[data-goal-count]');
  const status = root.querySelector('[data-goal-save-note]');
  const nextButton = root.querySelector('[data-goal-resume]');
  const strip = root.querySelector('[data-goal-stage-strip]');
  const markers = [...strip.querySelectorAll('[data-goal-marker]')];
  const rows = new Map([...root.querySelectorAll('[data-goal-step]')].map(row => [row.dataset.goalStep,row]));
  if (state.goalPath !== path.id) {
    state.goalPath = path.id;
    saveState(state, { pathId: path.id });
  }

  function revealCurrent() {
    const current = strip.querySelector('[aria-current="step"]');
    if (!current) return;
    const region = strip.getBoundingClientRect();
    const marker = current.getBoundingClientRect();
    if (marker.left < region.left || marker.right > region.right) {
      strip.scrollLeft += marker.left - region.left - (region.width-marker.width)/2;
    }
  }

  function focusStep(id) {
    const heading = rows.get(id)?.querySelector('h3');
    if (!heading) return;
    heading.scrollIntoView({ block:'start', behavior:'instant' });
    heading.focus({ preventScroll:true });
  }

  root.addEventListener('change', event => {
    const input = event.target.closest('[data-goal-check]');
    if (!input) return;
    state.goalRouteProgress = setGoalStep(state, path.id, input.dataset.goalCheck, input.checked);
    const { completed, total, nextStepId } = goalRouteProgress(path, state);
    progress.value = completed;
    count.textContent = progressLabel(completed, total);
    const checked = new Set(state.goalRouteProgress[path.id] || []);
    markers.forEach((marker,index)=>{
      const step = path.steps[index];
      const next = step.id === nextStepId;
      const done = checked.has(step.id);
      rows.get(step.id).toggleAttribute('data-goal-next',next);
      rows.get(step.id).toggleAttribute('data-goal-checked',done);
      marker.toggleAttribute('data-goal-done',done);
      if (next) marker.setAttribute('aria-current','step');
      else marker.removeAttribute('aria-current');
      marker.setAttribute('aria-label',stageName(step,index,done,next));
    });
    nextButton.hidden = !nextStepId;
    revealCurrent();
    status.textContent = saveState(state, { pathId: path.id, stepId: input.dataset.goalCheck, checked: input.checked }) ? '' : '当前浏览器无法保存本次自查。';
  }, options);

  nextButton.addEventListener('click', () => focusStep(goalRouteProgress(path,state).nextStepId), options);
  strip.addEventListener('click',event=>{
    const marker = event.target.closest('[data-goal-marker]');
    if (marker) focusStep(marker.dataset.goalMarker);
  }, options);

  const viewport = matchMedia('(max-width: 800px)');
  viewport.addEventListener('change', () => {
    root.querySelector('.goal-index-toggle').open = !viewport.matches;
    revealCurrent();
  }, options);
  revealCurrent();
  return () => abort.abort();
}
