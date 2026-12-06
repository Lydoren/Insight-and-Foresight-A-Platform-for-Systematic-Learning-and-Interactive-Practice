import { courses, saveState, exportJSON, downloadText, mountSimulation, state, view, main, navItems, labNames, current, courseBy, notify, persist, missing, applySettings, isSubjectId, nodeBy } from './core/context.js';
import { pathCheckPage, handlePathCheck } from './pages/path-check.js';
import { reproductionPage, handleReproductionClick, handleReproductionInput } from './pages/reproduction.js';
import { openAssignmentsPage, handleOpenAssignmentClick, handleOpenAssignmentInput } from './pages/open-assignments.js';
import { repairPage, handleRepairChange, handleRepairClick, handleRepairSubmit } from './pages/repair.js';
import { modelCheckPage, handleModelAction, handleModelChoice } from './pages/model-check.js';
import { experimentDesignPage, handleDesignClick, handleDesignKey, handleDesignSubmit } from './pages/experiment-design.js';
import { experimentDesignRecipe } from './tools/experiment-design.js';
import { schedulingRecordKey, schedulingScenarioForChapter } from './labs/cpu-scheduling-ui.js';
import { algorithmWorkbenchPage, mountAlgorithmWorkbench } from './pages/algorithm-workbench.js';
import { computerHome,computerRoadmapPage,computerGraphPage,mountComputerPath } from './pages/computer-path.js';
import { computerGoalPage, mountComputerGoal } from './pages/computer-goal.js';
import { siteName } from './core/brand.js';
import { courseCataloguePage,mountCourseCatalogue } from './pages/course-catalogue.js';
import { courseCatalogueHref,readCourseCatalogue } from './tools/course-catalogue.js';
import { computerVisualPage,mountComputerVisual } from './pages/computer-visual.js';
import { mountVisualExperimentSeries, revealVisualSeriesStep, visualExperimentSeriesPage } from './pages/visual-experiment-series.js';
import { computerVisualCatalogueHref, readComputerVisualCatalogue } from './tools/computer-visual-route.js';
import { spatialComputingPage, mountSpatialComputing } from './pages/spatial-computing.js';
import { computerStudioPage,mountComputerStudio } from './pages/computer-studio.js';
import { mountShiji } from './components/shiji.js';
import { pathwayPage, changePathway, exportPathway } from './pages/pathways.js';
import { lesson, revealActiveLessonChapter } from './pages/learning.js';
import { labs } from './pages/experiments.js';
import { practice, syncPracticeRoute, handlePracticeAction, handlePracticeChange, setPracticeSearch } from './pages/practice.js';
import { graph } from './pages/knowledge.js';
import { transferCatalog, transferDetail, handleTransferAction, handleTransferInput } from './pages/transfer.js';
import { treePath } from './tools/knowledge-tree.js';
import { projectDetail, surveyData, saveProject, handleProjectAction, handleProjectInput } from './pages/projects.js';
import { capturePage, restorePage, rememberPage, recalledPage, captureAssignmentStep, restoreAssignmentStep, captureTopicLink, restoreTopicLink, revealTopic } from './core/navigation.js';
import { captureLearningLink, goalLearningOrigin, isCodingCatalogueHash, learningOrigin, mountLearningReturn } from './core/learning-return.js';
import { myLearning, handleAccountAction, handleAccountChange, handleAccountSubmit } from './pages/account.js';
import { searchPage, analysisPage, handleToolsAction, handleToolsChange, handleToolsSubmit, syncSearchRoute } from './pages/tools.js';
import { codingWorkspacePage, mountCodingWorkspace } from './pages/coding-workspace.js';
import { codingCataloguePage, focusCodingCatalogueCard, mountCodingCatalogue, rememberCodingExercise } from './pages/coding-catalogue.js';
import { codingCatalogueHref, readCodingCatalogue } from './tools/coding-catalogue.js';
import { queueFeedbackReplayParameters, reductionReplayParameters, utf8ReplaySample } from './tools/coding-lab-bridge.js';
import { readGraphTraversalReplay } from './tools/graph-coding-bridge.js';
import { readRasterReplay } from './tools/raster-coding-bridge.js';
import { readCacheReplay } from './tools/cache-coding-bridge.js';
import { readPagingReplay } from './tools/paging-coding-bridge.js';
import { readSchedulingReplay } from './tools/scheduling-coding-bridge.js';
import { readLogicGateReplay } from './tools/logic-gate-bridge.js';
import { readIntervalReplay } from './tools/interval-merge.js';
import { readGroupAuditReplay } from './tools/grouped-validation-audit.js';
import { readPcaReplay } from './tools/pca-reconstruction.js';
import { readReportSaveReplay } from './tools/report-save-replay.js';
import { readDependencyOrderReplay } from './tools/dependency-order.js';
import { readPipelinePracticeReplay } from './tools/pipeline-practice.js';
import { readEliminationReplay } from './tools/elimination-workbench.js';
import { decodeAffineConfig } from './tools/affine-transform.js';
import { decodePriorityQueue } from './tools/priority-queue.js';
import { decodeHashIndex } from './tools/hash-index.js';
import { decodeSearchEvidence } from './tools/search-benchmark.js';
import { decodeThresholdReplay } from './tools/threshold-evaluation.js';
import { decodeGitMergeScenario } from './tools/git-merge.js';
import { decodeDnsCacheConfig } from './tools/dns-cache.js';
import { decodeReplicaReadConfig } from './tools/replica-read.js';
import { decodeDepthBufferConfig } from './tools/depth-buffer.js';
import { decodeDiffuseLightingConfig } from './tools/diffuse-lighting.js';
import { decodeStudyMinutesConfig } from './tools/study-minutes-trace.js';
import { decodeKmeansConfig } from './tools/kmeans-trace.js';
import { decodeCableEchoConfig } from './tools/cable-echo.js';
import { decodeCompilerProjectState } from './tools/compiler-project-state.js';
import { studyCatalog, studyDetail, handleStudyAction, handleStudyInput } from './pages/studies.js';
import { reviewPage, handleReviewAction, handleReviewInput, handleReviewChange } from './pages/review.js';

import { comparisonPage, handleComparisonSubmit, handleComparisonInput, handleComparisonAction } from './pages/comparisons.js';

import { diagnosticPage, handleDiagnosticInput, handleDiagnosticSubmit, handleDiagnosticAction } from './pages/diagnostics.js';

import { validationPage, handleValidationSubmit, handleValidationInput, handleValidationAction } from './pages/validation.js';

import { courseRoutePage } from './pages/course-routes.js';
import { practicumPage, handlePracticumAction, handlePracticumInput, handlePracticumSubmit } from './pages/practicum.js';
import { walkthroughPage, handleWalkthroughAction, handleWalkthroughChange } from './pages/walkthrough.js';
import { specialtyPage, handleSpecialtyAction, handleSpecialtySubmit, handleSpecialtyChange } from './pages/specialty.js';
import { handleLessonInteraction, pauseWorkedPlayback } from './components/worked-steps.js';
import { updateSiteNavigation, focusPageTitle } from './components/site-navigation.js';
import { mountSiteLight } from './components/site-light.js';
import { worksheetRecord, updateWorksheet, checkWorksheet, workbookProgress, buildWorkbookReport } from './tools/assignment-workbook.js';

mountSiteLight(document);

let workbookSaveStatus = '';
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
function saveWorkbook() {
  const ok = saveState(state);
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
  saveWorkbook();
  updateWorkbookDisplay(form);
  return true;
}
function handleWorkbookAction(action, el) {
  if (!['assignment-save', 'assignment-export'].includes(action)) return false;
  const form = el.closest('[data-workbook-form]');
  if (!form || !captureWorkbookForm(form)) return true;
  const saved = saveWorkbook();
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
  saveWorkbook();
  const feedbackId = form.querySelector('.workbook-feedback').id;
  render();
  const feedback = document.getElementById(feedbackId);
  feedback?.focus({ preventScroll: true });
  feedback?.scrollIntoView({ block: 'nearest' });
  return true;
}

let cleanup = null;
let simulationKey = null;
let releaseWorkbench = null;
const experimentSessions = new Map();
const replayKey = id => id + '/replay';
const replayParameterReaders={
  priorityQueue(token){
    const operations=decodePriorityQueue(token);
    return operations?{operations}:null;
  },
  hashIndex:decodeHashIndex,
  searchBenchmark:decodeSearchEvidence,
  thresholdEvaluation:decodeThresholdReplay,
  dnsCache:decodeDnsCacheConfig,
  replicaRead:decodeReplicaReadConfig,
  depthBuffer:decodeDepthBufferConfig,
  diffuseLighting:decodeDiffuseLightingConfig,
  studyMinutes:decodeStudyMinutesConfig,
  kmeans:decodeKmeansConfig,
  cableEcho:decodeCableEchoConfig,
  queueFeedback:queueFeedbackReplayParameters,
  triangleRaster:readRasterReplay,
  cacheAddress:readCacheReplay,
  virtualMemoryTrace:readPagingReplay,
  scheduler:readSchedulingReplay,
  gates:readLogicGateReplay,
  intervalMerge:readIntervalReplay,
  groupedValidation:readGroupAuditReplay,
  pca:readPcaReplay,
  reportSave:readReportSaveReplay,
  dependencyOrder:readDependencyOrderReplay,
  pipelineCycle:readPipelinePracticeReplay,
  gaussianElimination:readEliminationReplay,
  affine2D:decodeAffineConfig,
  compilerTrace(token) {
    const project = decodeCompilerProjectState(token);
    return project ? { ...project, phase:'execute', caseId:'custom' } : null;
  },
  gitMerge(token){
    const scenario=decodeGitMergeScenario(token);
    return scenario ? {scenario} : null;
  },
};
const replayWithEmbeddedStep = new Set(['triangleRaster', 'cacheAddress', 'virtualMemoryTrace', 'scheduler', 'gates', 'intervalMerge', 'groupedValidation', 'pca', 'reportSave', 'dependencyOrder', 'pipelineCycle', 'gaussianElimination']);
function rememberExperiment(id, snapshot) {
  experimentSessions.delete(id);
  experimentSessions.set(id, snapshot);
  if (experimentSessions.size > 24) experimentSessions.delete(experimentSessions.keys().next().value);
}
let renderedHash = location.hash || '#/home';
const isLab = id => Object.hasOwn(labNames, id);

function replaceComputerVisualCatalogue(state) {
  const href = computerVisualCatalogueHref(state);
  if (location.hash === href) return;
  history.replaceState(history.state,'',href);
  renderedHash = location.hash;
}

function replaceCodingCatalogue(state) {
  const href = codingCatalogueHref(state);
  if (location.hash===href) return;
  history.replaceState(history.state,'',href);
  renderedHash=location.hash;
}

function replacePageHash(href) {
  if (location.hash === href) return;
  history.replaceState(history.state, '', href);
  renderedHash = location.hash;
}

function focusGraphPanel(id) {
  const panel = document.getElementById(id);
  panel?.scrollIntoView({block:'start',behavior:'instant'});
  panel?.focus({preventScroll:true});
}

function render(scroll=false,sync=false,recordVisit=false){
const continuity = !scroll && !sync ? capturePage() : null;
const segments=current();
const [route='home',a,b,c,row,column,...tail]=segments;
const hasCatalogue=route==='computer-visual'&&a==='catalogue';
const graphReplay=route==='computer-visual'&&a==='traversal'&&!row
  ? readGraphTraversalReplay(b,c):null;
const catalogueOptions=hasCatalogue?{catalogue:true,...readComputerVisualCatalogue(segments.slice(2))}:{catalogue:false};
const courseBrowse=route==='computer'&&a==='catalogue'?readCourseCatalogue(segments.slice(2)):null;
const codingCatalogue=route==='code'&&(!a||a==='catalogue');
const codeCatalogueState=codingCatalogue?readCodingCatalogue(segments.slice(2)):null;
const isDesignRun=route==='experiments'&&b==='design';
const recipe=isDesignRun&&!tail.length?experimentDesignRecipe(a,c,row,column):null;
const displayedChapter=route==='learn'?(courseBy(a)?.chapters.find(ch=>ch.id===b)||courseBy(a)?.chapters[0]):null;
const chapterId=displayedChapter?.id ?? (route==='experiments'&&b==='from'?nodeBy(c)?.chapterId:undefined);
const savedScheduleRoute=route==='experiments'&&a==='scheduler'&&b==='saved';
const schedulesAtKey=savedScheduleRoute&&c&&!row?state.experiments.filter(record=>schedulingRecordKey(record)===c):[];
const savedSchedule=schedulesAtKey.length===1?schedulesAtKey[0]:null;
const isLinkedReplay=route==='experiments'&&b==='replay'&&Boolean(c)&&Object.hasOwn(replayParameterReaders,a);
const hasEmbeddedStep=replayWithEmbeddedStep.has(a);
const replayFrameFormat=a==='cableEcho'?/^(0|[1-9]\d{0,3})$/u:/^(0|[1-9]\d{0,2})$/u;
const hasReplayFrame=hasEmbeddedStep?row===undefined
  :a==='affine2D'?row===undefined||/^[0-3]$/u.test(row)
  :!row||replayFrameFormat.test(row);
const linkedReplayRecord=isLinkedReplay&&!column&&hasReplayFrame?replayParameterReaders[a](c):null;
const linkedReplay=hasEmbeddedStep?linkedReplayRecord?.parameters:linkedReplayRecord;
const linkedReplayStep=hasEmbeddedStep?linkedReplayRecord?.step:undefined;
const legacyKmeans=route==='experiments'&&a==='kmeans'&&(b==='classic'||(b==='replay'&&!c));
const legacyPca=route==='experiments'&&a==='pca'&&b==='classic';
const expectedType=route==='learn'?displayedChapter?.simulation:route==='experiments'?(isLab(a)?a:view.lab):null;
const nextKey=expectedType?[route,a,b,c,row,column,expectedType].join('/') : null;
// 首屏动作和实验输入共享状态，局部重绘时一同重新绑定。
const includesHeroControls=route==='experiments'&&!legacyPca&&['diffuseLighting','studyMinutes','groupedValidation','pca','reportSave','terminalFiles','dependencyOrder','pipelineCycle','gaussianElimination'].includes(expectedType);
const preserved=cleanup&&nextKey===simulationKey&&!includesHeroControls?document.querySelector('#simulation-host'):null;
if(cleanup&&!preserved){cleanup();cleanup=null;simulationKey=null;}
let section=route;
if(['courses','series','learn'].includes(route))section='computer';
if(['project','projects'].includes(route)||(route==='computer-studio'&&a==='project'))section='computer-studio/project';
if(route==='computer-studio'&&a!=='project')section='computer';
if(['analysis','reproduce','experiments','model-check','algorithm-workbench','experiment-design','spatial-computing'].includes(route))section='computer-visual';
if(['path-check','pathways','compare','diagnose','validate','routes','walkthrough','specialty','studies','study'].includes(route))section='computer';
if(route==='review')section='me';
if(['open-assignments','practicum'].includes(route))section='computer-studio/project';
if(route==='repair'||route==='code')section='practice';
if(sync){
if(route==='map'){
  view.graphSearch='';
  if(['network','tree','route','neighborhood','matrix','panorama'].includes(a)){
    view.graphMode=a;
    view.graphSubject=isSubjectId(b)?b:'all';
  }else if(a==='node'){
    if(view.graphMode!=='tree')view.graphMode='neighborhood';
    view.graphNode=b;
    view.graphSubject='all';
    if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(b))])];
  }else if(isSubjectId(a)){
    view.graphMode='network';
    view.graphSubject=a;
  }else view.graphSubject='all';
}
if(route==='experiments'&&isLab(a))view.lab=a;
if(route==='practice')syncPracticeRoute(a||'cs',b);
if(route==='search')syncSearchRoute(a,b);
}
updateSiteNavigation(document.querySelector('#header'),document.querySelector('#footer'),navItems,section);
applySettings();
const experiments = () => {
  if(!a)return computerVisualPage();
  if(isDesignRun&&!recipe) return missing('#/experiment-design','返回实验设计');
  if(savedScheduleRoute&&savedSchedule?.type!=='scheduler') return missing('#/me/experiments','返回实验记录');
  if(isLinkedReplay&&!linkedReplay) return missing('#/experiments/'+a,'返回'+labNames[a]);
  return a&&!isLab(a)?missing('#/experiments','返回实验中心'):labs(b==='from'?c:undefined,{fromSavedRecord:savedScheduleRoute,legacyKmeans,legacyPca});
};
const previousSeries={math:'calculus',physics:'hardware',data:'data'};
const pages={home:computerHome,courses:()=>computerRoadmapPage(a),series:()=>computerRoadmapPage(previousSeries[a]),learn:()=>lesson(a,b,{recordVisit,goalReturn:goalLearningOrigin(location.hash)}),map:()=>a?graph():computerGraphPage(),experiments,practice:()=>practice(),transfer:()=>a?transferDetail(a):transferCatalog(),projects:()=>computerStudioPage('project'),project:()=>projectDetail(a),me:()=>myLearning(a),search:()=>searchPage(),analysis:()=>analysisPage()};
pages.computer=()=>a==='path'?computerGoalPage(b):a==='catalogue'?courseCataloguePage(state,courseBrowse):computerRoadmapPage(a);
pages['computer-visual']=()=>a==='series'?visualExperimentSeriesPage(b):computerVisualPage(catalogueOptions);
pages['spatial-computing']=()=>spatialComputingPage(a==='replay'?(b||''):undefined);
pages['computer-studio']=()=>computerStudioPage(a,b,c);
pages.code=()=>{
  const source=learningOrigin(location.hash)?.hash;
  if (codingCatalogue) return codingCataloguePage(codeCatalogueState,{practiceSource:source});
  const catalogueHref=isCodingCatalogueHash(source)
    ? codingCatalogueHref({...readCodingCatalogue(source.split('/').slice(3)),from:a}) : undefined;
  return codingWorkspacePage(a,b==='trace',c,{catalogueHref});
};
Object.assign(pages,{reproduce:reproductionPage,'path-check':()=>pathCheckPage(a),pathways:()=>pathwayPage(a,b),routes:()=>courseRoutePage(a,b),practicum:()=>practicumPage(a,b),walkthrough:()=>walkthroughPage(a,b),specialty:()=>specialtyPage(a,b),validate:()=>validationPage(a),diagnose:()=>diagnosticPage(a,b),compare:()=>comparisonPage(a),studies:()=>studyCatalog(a==='subject'?b:'all'),study:()=>studyDetail(a,b),review:()=>reviewPage()});
pages['open-assignments']=()=>openAssignmentsPage(a);
pages.repair=()=>repairPage(a);
pages['model-check']=()=>modelCheckPage(a,b);
pages['experiment-design']=()=>experimentDesignPage(a);
pages['algorithm-workbench']=()=>algorithmWorkbenchPage(a,b);
pauseWorkedPlayback();
releaseWorkbench?.();
releaseWorkbench=null;
main.innerHTML=(Object.hasOwn(pages,route)?pages[route]:missing)();
const workbench=main.querySelector('[data-trace-mode]');
const studio=main.querySelector('[data-computer-studio]');
const path=main.querySelector('.cs-roadmap,.cs-graph');
const goal=main.querySelector('[data-goal-path]');
const visualSeries=main.querySelector('[data-experiment-series]');
const disposers=[];
if(workbench)disposers.push(mountAlgorithmWorkbench(workbench));
if(studio)disposers.push(mountComputerStudio(studio));
const coding=main.querySelector('[data-coding-workspace]');
if(coding){
  rememberCodingExercise(coding.dataset.codingWorkspace);
  disposers.push(mountCodingWorkspace(coding));
}
const codeCatalogueRoot=main.querySelector('[data-coding-catalogue]');
if(codeCatalogueRoot)disposers.push(mountCodingCatalogue(codeCatalogueRoot,codeCatalogueState,replaceCodingCatalogue));
if(route==='computer-visual'||(route==='experiments'&&!a))disposers.push(mountComputerVisual(main,{
  scenarioId:route==='computer-visual'&&a==='traversal'?b:undefined,
  scenarioStep:graphReplay?.step,
  ...catalogueOptions,
  onCatalogueChange:hasCatalogue?replaceComputerVisualCatalogue:undefined,
}));
const spatial=main.querySelector('[data-spatial-computing]');
if(spatial)disposers.push(mountSpatialComputing(spatial));
if(path)disposers.push(mountComputerPath(path));
if(goal)disposers.push(mountComputerGoal(goal));
if(visualSeries)disposers.push(mountVisualExperimentSeries(visualSeries));
const catalogue=main.querySelector('[data-course-catalogue]');
if(catalogue)disposers.push(mountCourseCatalogue(catalogue,state,courseBrowse,browse=>replacePageHash(courseCatalogueHref(browse))));
disposers.push(mountShiji(main,route==='projects'?'computer-studio':route,route==='projects'?'project':a));
releaseWorkbench=()=>disposers.forEach(dispose=>dispose?.());
showWorkbookSaveStatus();
mountLearningReturn(main,location.hash);
const pageTitle=main.querySelector('h1')?.textContent;
document.title=pageTitle && pageTitle!==siteName ? pageTitle+' · '+siteName : siteName;
const simulation=route==='experiments'?view.lab:displayedChapter?.simulation;
let modeSession=simulation;
if(simulation==='scheduler')modeSession=simulation+'/'+schedulingScenarioForChapter(chapterId);
if(simulation==='kmeans')modeSession=legacyKmeans?'kmeans/classic':simulation+'/'+(chapterId??'entry');
if(legacyPca)modeSession='pca/classic';
if(['compilerTrace','transactionReplay','sqlWorkbench','priorityQueue','hashIndex','searchBenchmark','thresholdEvaluation','gitMerge','dnsCache','replicaRead','depthBuffer','diffuseLighting','studyMinutes','cableEcho'].includes(simulation))modeSession=simulation+'/'+(chapterId??'entry');
const utf8Sample=route==='experiments'&&simulation==='textBytes'&&b==='sample'?utf8ReplaySample(c):null;
const reductionSample=route==='experiments'&&simulation==='parallelReduction'&&b==='sample'?reductionReplayParameters(c):null;
const sampleParameters=utf8Sample?{sample:utf8Sample}:reductionSample;
if(sampleParameters)modeSession=simulation+'/sample/'+c;
const sessionKey=linkedReplay?replayKey(simulation)+'/'+c+'/'+(row??'final')
  :route==='experiments'&&b==='replay'?replayKey(simulation):modeSession;
const rememberedSession=experimentSessions.get(sessionKey);
const replaySession=sampleParameters&&Object.entries(sampleParameters).some(([key,value])=>rememberedSession?.parameters?.[key]!==value)
  ? {parameters:sampleParameters,step:0,speed:1,observation:''}
  : rememberedSession;
const host=document.querySelector('#simulation-host');if(host&&preserved){host.replaceWith(preserved);}else if(host&&simulation){cleanup=mountSimulation(host,simulation,{
  chapterId,
  legacyKmeans,
  legacyPca,
  session: savedScheduleRoute?{parameters:savedSchedule.parameters,step:savedSchedule.result?.step,observation:savedSchedule.result?.observation}
    :linkedReplay?{parameters:linkedReplay,step:linkedReplayStep ?? (row===undefined?Number.MAX_SAFE_INTEGER:Number(row))}
    :recipe||replaySession,
  onSuspend: snapshot => {if(!isDesignRun&&!savedScheduleRoute) rememberExperiment(sessionKey,snapshot);},
  onSave:record=>{state.experiments.push({...record,at:new Date().toISOString()});const ok=saveState(state);notify(ok?'实验参数与结果已保存':'当前浏览器无法保存，请导出记录备份');return ok;}});simulationKey=nextKey;}
if(scroll){
  window.scrollTo({top:0,behavior:'instant'});
  if(route==='map'&&a==='node'&&window.matchMedia('(max-width: 1100px)').matches
    && main.querySelector('[data-ka-detail-first] #kg-node-detail')) focusGraphPanel('kg-node-detail');
  else focusPageTitle(main);
}
else if(continuity)restorePage(continuity);
if(route==='learn' && (scroll || sync)) revealActiveLessonChapter(main);
if(codeCatalogueState?.from&&(scroll||sync))focusCodingCatalogueCard(codeCatalogueRoot,codeCatalogueState.from);
if(route==='learn' && c?.startsWith('topic-') && (scroll || sync)) {
  revealTopic(c,location.hash);
}
if(route==='computer-visual' && a==='traversal' && (scroll || sync)) {
  main.querySelector('[data-cv-jump]')?.click();
}
if(visualSeries && c && (scroll || sync)) revealVisualSeriesStep(visualSeries,c);
}
function refreshInput(id){const el=document.getElementById(id),start=el?.selectionStart;render();const next=document.getElementById(id);next?.focus({preventScroll:true});try{next?.setSelectionRange(start,start);}catch{}}

document.addEventListener('click',event=>{
captureLearningLink(event,main,location.hash);
captureAssignmentStep(event);
captureTopicLink(event);
if(handleDesignClick(event,render)||handleModelAction(event,render)||handleRepairClick(event,render)||handleOpenAssignmentClick(event)||handleReproductionClick(event,render,(id,snapshot)=>rememberExperiment(replayKey(id),snapshot))||handlePathCheck(event,render)||handleLessonInteraction(event))return;
if(event.target.closest('.skip-link')){event.preventDefault();main.focus();return;}const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,value=el.dataset.value,key=el.dataset.key,id=el.dataset.id;
if(handleWorkbookAction(action,el))return;
if(action==='pathplan-export'){exportPathway();return;}
if(handleProjectAction(action,el,render)||handleTransferAction(action,el,render)||handleToolsAction(action,el,render,replacePageHash)||handleAccountAction(action,el,render))return;
if(handlePracticeAction(action,el,render))return;
if(handleValidationAction(action)||handleDiagnosticAction(action,el,render)||handleComparisonAction(action,el,render))return;
if(handleStudyAction(action,el,render)||handleReviewAction(action,el,render)||handlePracticumAction(action)||handleWalkthroughAction(action,el,render)||handleSpecialtyAction(action,el,render))return;
if(action==='panorama-course'){view.panoramaCourse=value;render();}
else if(action==='panorama-zoom'){view.panoramaZoom=Number(value);render();}
else if(action==='matrix-cell'){view.matrixFrom=el.dataset.from;view.matrixTo=el.dataset.to;render();}
else if(action==='note-tab'){view.noteTab=value==='true';render();}
else if(action==='complete'){if(!state.completed.includes(key))state.completed.push(key);persist('已记录本节完成情况');render();}
else if(action==='bookmark'){state.bookmarks=state.bookmarks.includes(key)?state.bookmarks.filter(k=>k!==key):[...state.bookmarks,key];persist('收藏已更新');render();}
else if(action==='save-note'){state.notes[key]=document.querySelector('#lesson-note').value;persist('笔记已保存');}
else if(action==='graph-subject'){view.graphSubject=value;if(value!=='all')view.graphTreeOpen=[...(view.graphTreeOpen||[]),'subject:'+value];render();}
else if(action==='graph-detail'){focusGraphPanel('kg-node-detail');}
else if(action==='graph-canvas'){focusGraphPanel('kg-relationship-canvas');}
else if(action==='graph-node'){
  view.graphNode=value;
  if(view.graphMode==='neighborhood'&&el.dataset.keepGraphSearch!=='true'){view.graphSearch='';view.graphSubject='all';}
  if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(value))])];
  const showDetail=window.matchMedia('(max-width: 1100px)').matches || Boolean(el.closest('.kg-detail-nav'));
  if(current()[1]==='node'&&nodeBy(value)){
    history.replaceState(history.state,'','#/map/node/'+encodeURIComponent(value));
    renderedHash=location.hash;
  }
  render();
  if(showDetail) focusGraphPanel('kg-node-detail');
  else {
    document.querySelector('#kg-relationship-canvas [data-action="graph-node"][data-value="'+CSS.escape(value)+'"]')
      ?.focus({preventScroll:true});
  }
}
else if(action==='graph-view'){view.graphMode=['tree','route','neighborhood','matrix','panorama'].includes(value)?value:'network';const scope=isSubjectId(view.graphSubject)?'/'+view.graphSubject:'';history.replaceState(null,'','#/map/'+view.graphMode+scope);renderedHash=location.hash;render();}
else if(action==='tree-expand'){view.graphTreeOpen=[...new Set(courses.flatMap(course=>['subject:'+course.subject,'course:'+course.id]))];render();}
else if(action==='tree-collapse'){view.graphTreeOpen=[...new Set(courses.map(course=>'subject:'+course.subject))];render();}
else if(action==='graph-all'){view.graphAll=!view.graphAll;view.graphZoom=1;render();}
else if(action==='zoom-in'){view.graphZoom=Math.min(2,view.graphZoom+.2);render();}
else if(action==='zoom-out'){view.graphZoom=Math.max(.6,view.graphZoom-.2);render();}
else if(action==='zoom-reset'){view.graphZoom=1;render();}
else if(action==='lab'){location.hash='/experiments/'+value;}
else if(action==='export-survey'){const r=state.projects.survey||{};downloadText('调查示例数据.csv','\uFEFF编号,学习时长（小时每周）,学习方式,满意度\n'+surveyData(r).map(row=>row.map(v=>v===null?'':v).join(',')).join('\n'),'text/csv');notify('数据已导出');}
else if(action==='export-data'){if(!exportJSON(state))notify('当前浏览器无法下载，请稍后重试');else notify('学习记录已导出');}
});
document.addEventListener('input',event=>{
if(event.isComposing)return;
const el=event.target;
if(el.id==='open-explanation'&&handleOpenAssignmentInput(event,render))return;
if(handleWorkbookInput(event))return;handleTransferInput(event);handleProjectInput(event);
handleStudyInput(event);handleReviewInput(event);handleComparisonInput(event);handleDiagnosticInput(event);handleValidationInput(event);handlePracticumInput(event);
if(el.closest?.('#plan-form'))handleAccountChange(event);
if(el.id==='global-search'){view.globalSearch=el.value;view.searchPageNumber=1;refreshInput(el.id);}
if(el.id==='practice-search'){setPracticeSearch(el.value);refreshInput(el.id);}
if(el.id==='graph-search'){view.graphSearch=el.value.trim();refreshInput(el.id);}
if(el.id==='experiment-search'){view.experimentSearch=el.value;refreshInput(el.id);}
if(el.id==='lesson-note'){const [,c,ch]=current();const chapter=courseBy(c)?.chapters.find(x=>x.id===ch)||courseBy(c)?.chapters[0];if(chapter){state.notes[c+'/'+chapter.id]=el.value;persist();}}
if(el.id==='project-note'){const [,id]=current();saveProject(id);persist();}
});
document.addEventListener('compositionend',event=>{event.target.dispatchEvent(new Event('input',{bubbles:true}));});
document.addEventListener('change',event=>{
const el=event.target;if(handleModelChoice(event,render)||handleRepairChange(event)||handleOpenAssignmentInput(event,render)||handleReproductionInput(event,render)||handleWorkbookInput(event))return;if(changePathway(event))return;handleTransferInput(event);handleProjectInput(event);
if(el.id==='exp-mobile-lab'&&isLab(el.value)){location.hash='/experiments/'+el.value;return;}
if(handlePracticeChange(event,render))return;
if(handleReviewChange(event,render)||handleWalkthroughChange(event,render)||handleSpecialtyChange(event))return;
if(handleToolsChange(event,render)||handleAccountChange(event,render))return;
if(el.dataset.setting){state.settings[el.dataset.setting]=el.checked;applySettings();persist('阅读设置已保存');}
if(el.name==='strategy'){const r=saveProject('survey');r.strategy=el.value;persist();render();}
if(el.id==='survey-fill'){const r=saveProject('survey');persist();render();}
});
document.addEventListener('submit',event=>{if(handleToolsSubmit(event,replacePageHash)||handleDesignSubmit(event,render)||handleRepairSubmit(event,render)||handleWorkbookSubmit(event)||handlePathCheck(event,render)||handleSpecialtySubmit(event,render)||handlePracticumSubmit(event,render)||handleValidationSubmit(event,render)||handleDiagnosticSubmit(event,render)||handleComparisonSubmit(event,render))return;handleAccountSubmit(event,render);});
document.addEventListener('toggle',event=>{const element=event.target;if(!element.isConnected||!element.matches?.('details[data-tree-key]')||view.graphSearch)return;const opened=new Set(view.graphTreeOpen||[]);if(element.open)opened.add(element.dataset.treeKey);else opened.delete(element.dataset.treeKey);view.graphTreeOpen=[...opened];},true);
let focusSearch=false;
document.addEventListener('keydown',event=>{
  if(handleDesignKey(event,render))return;
  if((event.ctrlKey||event.metaKey)&&!event.altKey&&!event.shiftKey&&event.key.toLowerCase()==='k'){
    event.preventDefault();
    const search=document.getElementById('global-search');
    if(search)search.focus();
    else {focusSearch=true;location.hash='/search';}
  }
  if((event.key==='Enter'||event.key===' ')&&event.target.classList.contains('graph-node')){
    event.preventDefault();
    event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange', () => {
  rememberPage(renderedHash, view);
  const [, lastRoute, lastSubject] = renderedHash.split('/');
  renderedHash = location.hash || '#/home';
  const [route, subject, stage] = current();
  const previous = recalledPage(renderedHash, view);
  const switchStage = (route === 'routes' || route === 'practicum' || route === 'walkthrough' || route === 'specialty') && stage
    && route === lastRoute && subject === lastSubject;
  const changingGoal = route === 'pathways' && lastRoute === 'pathways';
  const changingAssignment = route === 'open-assignments' && lastRoute === 'open-assignments';
  const picker = changingGoal ? document.activeElement?.id : null;
  render(!previous && !switchStage && !changingGoal && !changingAssignment, !previous, true);
  if (!previous && changingAssignment) main.querySelector('.oa-subjects [aria-current="page"]')?.focus({preventScroll:true});
  if (!previous && changingGoal && (picker === 'pathplan-goal' || picker === 'pathplan-subject')) {
    document.getElementById(picker)?.focus({preventScroll:true});
  }
  if (previous) {
    restorePage(previous);
  } else if (switchStage) {
    const heading = main.querySelector('.teaching-content h2');
    heading?.scrollIntoView({ block: 'nearest' });
    heading?.focus({ preventScroll: true });
  }
  restoreAssignmentStep(renderedHash);
  restoreTopicLink(renderedHash);
  if (focusSearch) {
    focusSearch=false;
    document.getElementById('global-search')?.focus();
  }
});
render(false,true,true);
