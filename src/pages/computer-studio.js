import { icon, link } from '../components/ui.js';
import { projectIndex } from '../components/studio-project-index.js';
import { imageResizePage, mountImageResize } from './image-resize-studio.js';
import { projectGallery, mountProjectGallery } from './project-gallery.js';
import { normalizeStudioState } from '../tools/computer-studio.js';
import { mountTypingStudio, typingStudioPage } from './typing-studio.js';
import { browserBoardHero, browserBoardLayout, mountBrowserBoard } from './browser-board-project.js';
import { mountStudyServiceProject, studyServiceHero, studyServiceProject } from './study-service-project.js';
import { mountSensorProject, sensorProjectPage } from './sensor-project.js';
import { compilerProjectPage, mountCompilerProject } from './compiler-project.js';
import { quizProjectHero, quizProjectLayout, mountQuizProject } from './quiz-project.js';
import { plannerProjectHero, plannerProjectLayout, mountPlannerProject } from './planner-project.js';
import { dashboardProjectHero, dashboardProjectLayout, mountDashboardProject } from './dashboard-project.js';
import { renderStageProjectHero, renderStageProjectLayout, mountRenderStageProject } from './render-stage-project.js';
import { predictionProjectHero, predictionProjectLayout, mountPredictionProject } from './prediction-project.js';
import { journalProjectHero, journalProjectLayout, mountJournalProject } from './journal-project.js';
import { topologyProjectHero, topologyProjectLayout, mountTopologyProject } from './topology-project.js';
import { batchProjectHero, batchProjectLayout, mountBatchProject } from './batch-project.js';

const storageKey = 'zhiwei-computer-studio-v1';
function readState() {
  try {
    return normalizeStudioState(JSON.parse(window.localStorage.getItem(storageKey)));
  } catch {
    return normalizeStudioState(null);
  }
}

function saveState(state) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(normalizeStudioState(state)));
    return true;
  } catch {
    return false;
  }
}

function reaction(root, correct) {
  root.dispatchEvent(new CustomEvent('shiji-result', {
    bubbles: true, detail: { correct, activity: root.dataset.computerStudio },
  }));
}

function serviceChallengeHero() {
  return '<header class="studio-delivery-hero" data-shiji="deploy"><div><h1>学习记录服务</h1>'
    + '<p class="studio-filter-subtitle">任务名筛选挑战</p><div class="studio-delivery-actions">'
    + '<a class="studio-gold-action" href="assets/studio-study-service.zip" download="拾迹学习记录服务.zip">'
    + icon('download') + '下载项目 ZIP</a><button class="studio-gold-action studio-quiet-action" type="button" data-studio-service-jump="challenge">'
    + icon('code') + '对照 HTTP 响应</button></div></div>'
    + '<picture><source media="(max-width:660px)" srcset="assets/studio-service-filter-shiji-mobile.webp" width="590" height="497">'
    + '<img src="assets/studio-service-filter-shiji.webp" alt="" width="1280" height="674" fetchpriority="high"></picture>'
    + '<span class="sr-only" role="status"></span></header>';
}

export function computerStudioPage(mode = 'typing', track, token) {
  if (mode === 'typing' && !track) return typingStudioPage(readState());
  if (mode === 'project' && !track) return projectGallery();
  if (mode === 'project' && track === 'quiz') {
    return '<div class="page computer-studio quiz-project" data-computer-studio="project" data-studio-track="quiz">'
      + quizProjectHero() + projectIndex('quiz') + quizProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'dashboard') {
    return '<div class="page computer-studio dashboard-project" data-computer-studio="project" data-studio-track="dashboard">'
      + dashboardProjectHero() + projectIndex('dashboard-studio') + dashboardProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'render-stage') {
    return '<div class="page computer-studio render-stage-project" data-computer-studio="project" data-studio-track="render-stage">'
      + renderStageProjectHero() + projectIndex('render-stage') + renderStageProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'prediction') {
    return '<div class="page computer-studio prediction-project" data-computer-studio="project" data-studio-track="prediction">'
      + predictionProjectHero() + projectIndex('prediction') + predictionProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'batch') {
    return '<div class="page computer-studio batch-project" data-computer-studio="project" data-studio-track="batch">'
      + batchProjectHero() + projectIndex('batch') + batchProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'topology') {
    return '<div class="page computer-studio topology-project" data-computer-studio="project" data-studio-track="topology">'
      + topologyProjectHero() + projectIndex('topology') + topologyProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'journal') {
    return '<div class="page computer-studio journal-project" data-computer-studio="project" data-studio-track="journal">'
      + journalProjectHero() + projectIndex('journal') + journalProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'planner') {
    return '<div class="page computer-studio planner-project" data-computer-studio="project" data-studio-track="planner">'
      + plannerProjectHero() + projectIndex('planner') + plannerProjectLayout() + '</div>';
  }
  if (mode === 'project' && track === 'image-tool') return imageResizePage();
  if (mode === 'project' && track === 'sensor') return sensorProjectPage(token);
  if (mode === 'project' && track === 'compiler') return compilerProjectPage(token);
  if (mode !== 'project' || !['browser','service'].includes(track)) {
    return '<div class="page computer-studio"><h1>找不到这个页面</h1>'
      + link('#/computer-studio/typing', '返回打字训练', 'studio-secondary') + '</div>';
  }
  const state = readState();
  const service = track === 'service';
  const browser = track === 'browser';
  const challengeFirst = service && token === 'filter';
  return '<div class="page computer-studio" data-computer-studio="' + mode + '"'
    + (track ? ' data-studio-track="' + track + '"' : '')
    + (challengeFirst ? ' data-studio-service-filter' : '') + '>'
    + (browser ? browserBoardHero() : challengeFirst ? serviceChallengeHero() : studyServiceHero())
    + projectIndex(track)
    + (service ? studyServiceProject({challengeFirst}) : browserBoardLayout(state)) + '</div>';
}

export function mountComputerStudio(root) {
  if (!root) return () => {};
  if (root.dataset.studioTrack === 'sensor') return mountSensorProject(root);
  if (root.dataset.studioTrack === 'compiler') {
    const controller = new AbortController();
    mountCompilerProject(root, { signal: controller.signal });
    return () => controller.abort();
  }
  const controller = new AbortController();
  if (root.dataset.studioTrack === 'dashboard') mountDashboardProject(root, controller.signal);
  if (root.dataset.studioTrack === 'render-stage') mountRenderStageProject(root, controller.signal);
  if (root.dataset.studioTrack === 'prediction') mountPredictionProject(root, controller.signal);
  if (root.dataset.studioTrack === 'journal') mountJournalProject(root, controller.signal);
  if (root.dataset.studioTrack === 'topology') mountTopologyProject(root, controller.signal);
  if (root.dataset.studioTrack === 'batch') mountBatchProject(root, controller.signal);
  else if (root.dataset.studioTrack === 'planner') mountPlannerProject(root, controller.signal);
  else if (root.dataset.studioTrack === 'quiz') mountQuizProject(root, controller.signal);
  else if (root.dataset.studioTrack === 'image-tool') mountImageResize(root, controller.signal);
  else if (root.dataset.studioTrack === 'service') mountStudyServiceProject(root, controller.signal);
  else if (root.dataset.studioTrack === 'browser') mountBrowserBoard(root, readState(), {signal:controller.signal,saveState,onComplete:()=>reaction(root,true)});
  else if (root.dataset.computerStudio === 'project') mountProjectGallery(root, controller.signal);
  else mountTypingStudio(root, readState(), {signal: controller.signal, saveState});
  return () => controller.abort();
}
