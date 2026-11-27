import { courses, saveState, exportJSON, downloadText, mountSimulation, state, view, main, navItems, labNames, current, courseBy, notify, persist, missing, applySettings, isSubjectId, nodeBy } from './core/context.js';
import { pathCheckPage, handlePathCheck } from './pages/path-check.js';
import { reproductionPage, handleReproductionClick, handleReproductionInput } from './pages/reproduction.js';
import { openAssignmentsPage, handleOpenAssignmentClick, handleOpenAssignmentInput } from './pages/open-assignments.js';
import { repairPage, handleRepairChange, handleRepairClick, handleRepairSubmit } from './pages/repair.js';
import { modelCheckPage, handleModelAction, handleModelChoice } from './pages/model-check.js';
import { pathwayPage, changePathway, exportPathway } from './pages/pathways.js';
import { home, catalog, series } from './pages/catalog.js';
import { lesson } from './pages/learning.js';
import { labs } from './pages/experiments.js';
import { practice, syncPracticeRoute, handlePracticeAction, handlePracticeChange, setPracticeSearch } from './pages/practice.js';
import { graph } from './pages/knowledge.js';
import { transferCatalog, transferDetail, handleTransferAction, handleTransferInput } from './pages/transfer.js';
import { treePath } from './tools/knowledge-tree.js';
import { projectCatalog, projectDetail, surveyData, saveProject, handleProjectAction, handleProjectInput } from './pages/projects.js';
import { capturePage, restorePage, rememberPage, recalledPage, captureAssignmentStep, restoreAssignmentStep, captureTopicLink, restoreTopicLink, revealTopic } from './core/navigation.js';
import { captureLearningLink, mountLearningReturn } from './core/learning-return.js';
import { myLearning, handleAccountAction, handleAccountChange, handleAccountSubmit } from './pages/account.js';
import { searchPage, analysisPage, handleToolsAction, handleToolsChange } from './pages/tools.js';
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
import { updateSiteNavigation, closeMobileNavigation, handleNavigationFocus, focusPageTitle } from './components/site-navigation.js';
import { worksheetRecord, updateWorksheet, checkWorksheet, workbookProgress, buildWorkbookReport } from './tools/assignment-workbook.js';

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
const experimentSessions = new Map();
const replayKey = id => id + '/replay';
function rememberExperiment(id, snapshot) {
  experimentSessions.delete(id);
  experimentSessions.set(id, snapshot);
  if (experimentSessions.size > 24) experimentSessions.delete(experimentSessions.keys().next().value);
}
let renderedHash = location.hash || '#/home';
const isLab = id => Object.hasOwn(labNames, id);

function render(scroll=false,sync=false){
const continuity = !scroll && !sync ? capturePage() : null;
let [route='home',a,b,c]=current();const expectedType=route==='learn'?(courseBy(a)?.chapters.find(ch=>ch.id===b)||courseBy(a)?.chapters[0])?.simulation:route==='experiments'?(isLab(a)?a:view.lab):null;const nextKey=expectedType?[route,a,b,c,expectedType].join('/') : null;const preserved=cleanup&&nextKey===simulationKey?document.querySelector('#simulation-host'):null;if(cleanup&&!preserved){cleanup();cleanup=null;simulationKey=null;}let section=route;
if(route==='series'||route==='learn')section='courses';if(route==='project')section='projects';if(route==='analysis'||route==='reproduce')section='experiments';
if(route==='path-check'||route==='pathways'||route==='compare'||route==='diagnose'||route==='validate'||route==='routes'||route==='walkthrough'||route==='specialty')section='courses';
if(route==='studies'||route==='study')section='courses';if(route==='review')section='me';
if(route==='open-assignments')section='practicum';
if(route==='repair')section='practice';
if(route==='model-check')section='experiments';
if(sync){
if(route==='map'){view.graphSearch='';if(['tree','route','neighborhood','matrix','panorama'].includes(a)){view.graphMode=a;view.graphSubject=isSubjectId(b)?b:'all';}else if(a==='node'){if(['matrix','panorama'].includes(view.graphMode))view.graphMode='neighborhood';view.graphNode=b;view.graphSearch='';view.graphSubject='all';if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(b))])];}else if(isSubjectId(a))view.graphSubject=a;else view.graphSubject='all';}
if(route==='experiments'&&isLab(a))view.lab=a;
if(route==='practice')syncPracticeRoute(a,b);
if(route==='projects')view.projectSubject=isSubjectId(a)?a:'all';
}
updateSiteNavigation(document.querySelector('#header'),document.querySelector('#footer'),navItems,section);
applySettings();
const pages={home:()=>home(),courses:()=>catalog(),series:()=>series(a,b),learn:()=>lesson(a,b),map:()=>graph(),experiments:()=>a&&!isLab(a)?missing('#/experiments','返回实验中心'):labs(b==='from'?c:undefined),practice:()=>practice(),transfer:()=>a?transferDetail(a):transferCatalog(),projects:()=>projectCatalog(),project:()=>projectDetail(a),me:()=>myLearning(a),search:()=>searchPage(),analysis:()=>analysisPage()};
Object.assign(pages,{reproduce:reproductionPage,'path-check':()=>pathCheckPage(a),pathways:()=>pathwayPage(a,b),routes:()=>courseRoutePage(a,b),practicum:()=>practicumPage(a,b),walkthrough:()=>walkthroughPage(a,b),specialty:()=>specialtyPage(a,b),validate:()=>validationPage(a),diagnose:()=>diagnosticPage(a,b),compare:()=>comparisonPage(a),studies:()=>studyCatalog(a==='subject'?b:'all'),study:()=>studyDetail(a,b),review:()=>reviewPage()});
pages['open-assignments']=()=>openAssignmentsPage(a);
pages.repair=()=>repairPage(a);
pages['model-check']=()=>modelCheckPage(a,b);
pauseWorkedPlayback();
main.innerHTML=(Object.hasOwn(pages,route)?pages[route]:missing)();
showWorkbookSaveStatus();
mountLearningReturn(main,location.hash);
document.title=(main.querySelector('h1')?.textContent||'知微见远')+' · 知微见远';
let simulation=null;if(route==='learn')simulation=(courseBy(a)?.chapters.find(ch=>ch.id===b)||courseBy(a)?.chapters[0])?.simulation;if(route==='experiments')simulation=view.lab;
const sessionKey = route==='experiments' && b==='replay' ? replayKey(simulation) : simulation;
const host=document.querySelector('#simulation-host');if(host&&preserved){host.replaceWith(preserved);}else if(host&&simulation){cleanup=mountSimulation(host,simulation,{
  session: experimentSessions.get(sessionKey),
  onSuspend: snapshot => rememberExperiment(sessionKey, snapshot),
  onSave:record=>{state.experiments.push({...record,at:new Date().toISOString()});const ok=saveState(state);notify(ok?'实验参数与结果已保存':'当前浏览器无法保存，请导出记录备份');return ok;}});simulationKey=nextKey;}
if(scroll){window.scrollTo({top:0,behavior:'instant'});focusPageTitle(main);}
else if(continuity)restorePage(continuity);
if(route==='learn' && c?.startsWith('topic-') && (scroll || sync)) {
  revealTopic(c,location.hash);
}
}
function refreshInput(id){const el=document.getElementById(id),start=el?.selectionStart;render();const next=document.getElementById(id);next?.focus({preventScroll:true});try{next?.setSelectionRange(start,start);}catch{}}

document.addEventListener('click',event=>{
captureLearningLink(event,main,location.hash);
captureAssignmentStep(event);
captureTopicLink(event);
if(!event.target.closest('.site-mobile-navigation')||event.target.closest('.site-mobile-navigation a'))closeMobileNavigation();
if(handleModelAction(event,render)||handleRepairClick(event,render)||handleOpenAssignmentClick(event)||handleReproductionClick(event,render,(id,snapshot)=>rememberExperiment(replayKey(id),snapshot))||handlePathCheck(event,render)||handleLessonInteraction(event))return;
if(event.target.closest('.skip-link')){event.preventDefault();main.focus();return;}const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,value=el.dataset.value,key=el.dataset.key,id=el.dataset.id;
if(handleWorkbookAction(action,el))return;
if(action==='pathplan-export'){exportPathway();return;}
if(handleProjectAction(action,el,render)||handleTransferAction(action,el,render)||handleToolsAction(action,el,render)||handleAccountAction(action,el,render))return;
if(handlePracticeAction(action,el,render))return;
if(handleValidationAction(action)||handleDiagnosticAction(action,el,render)||handleComparisonAction(action,el,render))return;
if(handleStudyAction(action,el,render)||handleReviewAction(action,el,render)||handlePracticumAction(action)||handleWalkthroughAction(action,el,render)||handleSpecialtyAction(action,el,render))return;
if(action==='course-subject'){view.subject=value;render();}
else if(action==='course-level'){view.level=value;render();}
else if(action==='series-stage'){view.seriesStages={...(view.seriesStages||{}),[el.dataset.subject]:value};history.replaceState(null,'','#/series/'+el.dataset.subject+'/'+value);renderedHash=location.hash;render();}
else if(action==='panorama-course'){view.panoramaCourse=value;render();}
else if(action==='panorama-zoom'){view.panoramaZoom=Number(value);render();}
else if(action==='matrix-cell'){view.matrixFrom=el.dataset.from;view.matrixTo=el.dataset.to;render();}
else if(action==='note-tab'){view.noteTab=value==='true';render();}
else if(action==='complete'){if(!state.completed.includes(key))state.completed.push(key);persist('已记录本节完成情况');render();}
else if(action==='bookmark'){state.bookmarks=state.bookmarks.includes(key)?state.bookmarks.filter(k=>k!==key):[...state.bookmarks,key];persist('收藏已更新');render();}
else if(action==='save-note'){state.notes[key]=document.querySelector('#lesson-note').value;persist('笔记已保存');}
else if(action==='graph-subject'){view.graphSubject=value;if(value!=='all')view.graphTreeOpen=[...(view.graphTreeOpen||[]),'subject:'+value];render();}
else if(action==='graph-node'){
  view.graphNode=value;
  if(view.graphMode==='neighborhood'&&el.dataset.keepGraphSearch!=='true'){view.graphSearch='';view.graphSubject='all';}
  if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(value))])];
  const showDetail=window.matchMedia('(max-width: 780px)').matches && !!el.closest('.kg-svg,.kt-leaf,.kv-node');
  render();
  if(showDetail){
    const detail=document.getElementById('kg-node-detail');
    detail?.scrollIntoView({block:'start'});
    detail?.focus({preventScroll:true});
  }else if(view.graphMode==='tree'){
    document.querySelector('.kt-leaf[data-value="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});
  }
}
else if(action==='graph-view'){view.graphMode=['tree','route','neighborhood','matrix','panorama'].includes(value)?value:'network';const scope=isSubjectId(view.graphSubject)?'/'+view.graphSubject:'';history.replaceState(null,'',view.graphMode==='network'?'#/map'+scope:'#/map/'+view.graphMode+scope);renderedHash=location.hash;render();}
else if(action==='tree-expand'){view.graphTreeOpen=[...new Set(courses.flatMap(course=>['subject:'+course.subject,'course:'+course.id]))];render();}
else if(action==='tree-collapse'){view.graphTreeOpen=[...new Set(courses.map(course=>'subject:'+course.subject))];render();}
else if(action==='graph-all'){view.graphAll=!view.graphAll;view.graphZoom=1;render();}
else if(action==='zoom-in'){view.graphZoom=Math.min(2,view.graphZoom+.2);render();}
else if(action==='zoom-out'){view.graphZoom=Math.max(.6,view.graphZoom-.2);render();}
else if(action==='zoom-reset'){view.graphZoom=1;render();}
else if(action==='lab'){location.hash='/experiments/'+value;}
else if(action==='project-subject'){view.projectSubject=value;render();}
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
if(el.id==='global-search'){view.globalSearch=el.value;refreshInput(el.id);}
if(el.id==='practice-search'){setPracticeSearch(el.value);refreshInput(el.id);}
if(el.id==='course-search'){view.search=el.value.trim();refreshInput(el.id);}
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
document.addEventListener('submit',event=>{if(handleRepairSubmit(event,render)||handleWorkbookSubmit(event)||handlePathCheck(event,render)||handleSpecialtySubmit(event,render)||handlePracticumSubmit(event,render)||handleValidationSubmit(event,render)||handleDiagnosticSubmit(event,render)||handleComparisonSubmit(event,render))return;handleAccountSubmit(event,render);});
document.addEventListener('toggle',event=>{const element=event.target;if(!element.isConnected||!element.matches?.('details[data-tree-key]')||view.graphSearch)return;const opened=new Set(view.graphTreeOpen||[]);if(element.open)opened.add(element.dataset.treeKey);else opened.delete(element.dataset.treeKey);view.graphTreeOpen=[...opened];},true);
let focusSearch=false;
document.addEventListener('focusin',handleNavigationFocus);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape')closeMobileNavigation(true);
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
  closeMobileNavigation();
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
  render(!previous && !switchStage && !changingGoal && !changingAssignment, !previous);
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
render(false,true);
