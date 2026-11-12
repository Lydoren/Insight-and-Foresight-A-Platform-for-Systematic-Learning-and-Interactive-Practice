import { courses, questions, projects, saveState, exportJSON, downloadText, mountSimulation, icon, link, state, view, main, navItems, labNames, current, courseBy, title, search, notify, persist, missing, applySettings, isSubjectId, nodeBy } from './core/context.js';
import { home, catalog, series } from './pages/catalog.js';
import { lesson } from './pages/learning.js';
import { labs } from './pages/experiments.js';
import { practice, questionList, currentQuestion, resetQuestion } from './pages/practice.js';
import { graph } from './pages/knowledge.js';
import { transferCatalog, transferDetail, handleTransferAction, handleTransferInput } from './pages/transfer.js';
import { treePath } from './tools/knowledge-tree.js';
import { projectCatalog, projectDetail, surveyData, saveProject, handleProjectAction, handleProjectInput } from './pages/projects.js';
import { capturePage, restorePage, rememberPage, recalledPage } from './core/navigation.js';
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

let cleanup = null;
let simulationKey = null;
let renderedHash = location.hash || '#/home';
const isLab = id => Object.hasOwn(labNames, id);

function header(section){document.querySelector('#header').innerHTML='<div class="header-inner">'+link('#/home','<img src="assets/logo.svg" alt=""><span>知微见远</span>','brand')+'<nav class="main-nav" aria-label="主要导航">'+navItems.map(([id,label])=>link('#/'+id,icon({home:'home',courses:'book',map:'graph',experiments:'flask',practice:'file',transfer:'target',practicum:'check',projects:'cube'}[id])+label,section===id?'active':'')).join('')+'</nav>'+link('#/search','<span class="sr-only">全站搜索</span>'+icon('search'),'header-search')+link('#/me','我的学习','user-link'+(section==='me'?' active':''))+link('#/me/settings','<span class="sr-only">阅读设置</span>'+icon('user'),'avatar')+'</div>';document.querySelector('#footer').innerHTML='<span>知微见远 · 系统学习与交互实践平台</span>';}

function render(scroll=false,sync=false){
const continuity = !scroll && !sync ? capturePage() : null;
let [route='home',a,b]=current();const expectedType=route==='learn'?(courseBy(a)?.chapters.find(ch=>ch.id===b)||courseBy(a)?.chapters[0])?.simulation:route==='experiments'?(isLab(a)?a:view.lab):null;const nextKey=expectedType?[route,a,b,expectedType].join('/') : null;const preserved=cleanup&&nextKey===simulationKey?document.querySelector('#simulation-host'):null;if(cleanup&&!preserved){cleanup();cleanup=null;simulationKey=null;}let section=route;
if(route==='series'||route==='learn')section='courses';if(route==='project')section='projects';if(route==='analysis')section='experiments';
if(route==='compare'||route==='diagnose'||route==='validate'||route==='routes'||route==='walkthrough'||route==='specialty')section='courses';
if(route==='studies'||route==='study')section='courses';if(route==='review')section='me';
if(sync){
if(route==='map'){if(['tree','route','neighborhood','matrix','panorama'].includes(a)){view.graphMode=a;view.graphSubject=isSubjectId(b)?b:'all';}else if(a==='node'){if(['matrix','panorama'].includes(view.graphMode))view.graphMode='neighborhood';view.graphNode=b;view.graphSearch='';view.graphSubject='all';if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(b))])];}else if(isSubjectId(a))view.graphSubject=a;else view.graphSubject='all';}
if(route==='experiments'&&isLab(a))view.lab=a;
if(route==='practice'){view.practiceStatus='all';view.practiceFilterIds=null;view.practiceSearch='';view.practiceConcept=null;if(a==='concept'){const n=nodeBy(b);if(n){view.practiceConcept=b;view.practiceSubject=n.subject;view.practiceMode='all';view.practiceCourse=null;view.question=0;}}else if(a==='question'){const q=questions.find(x=>x.id===b);if(q){view.practiceSubject=q.subject;view.practiceMode='all';view.practiceCourse=null;view.question=questions.filter(x=>x.subject===q.subject).findIndex(x=>x.id===q.id);}}else if(isSubjectId(a)){view.practiceSubject=a;view.practiceMode='all';view.practiceCourse=null;view.question=0;}view.choice=null;view.checked=false;view.hints=0;}
if(route==='projects')view.projectSubject=isSubjectId(a)?a:'all';
}
header(section);applySettings();
const pages={home:()=>home(),courses:()=>catalog(),series:()=>series(a,b),learn:()=>lesson(a,b),map:()=>graph(),experiments:()=>labs(),practice:()=>practice(),transfer:()=>a?transferDetail(a):transferCatalog(),projects:()=>projectCatalog(),project:()=>projectDetail(a),me:()=>myLearning(a),search:()=>searchPage(),analysis:()=>analysisPage()};
Object.assign(pages,{routes:()=>courseRoutePage(a,b),practicum:()=>practicumPage(a,b),walkthrough:()=>walkthroughPage(a,b),specialty:()=>specialtyPage(a,b),validate:()=>validationPage(a),diagnose:()=>diagnosticPage(a,b),compare:()=>comparisonPage(a),studies:()=>studyCatalog(a==='subject'?b:'all'),study:()=>studyDetail(a,b),review:()=>reviewPage()});
main.innerHTML=(Object.hasOwn(pages,route)?pages[route]:missing)();
document.title=(main.querySelector('h1')?.textContent||'知微见远')+' · 知微见远';
let simulation=null;if(route==='learn')simulation=(courseBy(a)?.chapters.find(ch=>ch.id===b)||courseBy(a)?.chapters[0])?.simulation;if(route==='experiments')simulation=view.lab;
const host=document.querySelector('#simulation-host');if(host&&preserved){host.replaceWith(preserved);}else if(host&&simulation){cleanup=mountSimulation(host,simulation,{onSave:record=>{state.experiments.push({...record,at:new Date().toISOString()});const ok=saveState(state);notify(ok?'实验参数与结果已保存':'当前浏览器无法保存，请导出记录备份');return ok;}});simulationKey=nextKey;}
if(scroll){window.scrollTo({top:0,behavior:'instant'});main.focus({preventScroll:true});}
else if(continuity)restorePage(continuity);
}
function refreshInput(id){const el=document.getElementById(id),start=el?.selectionStart;render();const next=document.getElementById(id);next?.focus({preventScroll:true});try{next?.setSelectionRange(start,start);}catch{}}

document.addEventListener('click',event=>{
if(event.target.closest('.skip-link')){event.preventDefault();main.focus();return;}const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,value=el.dataset.value,key=el.dataset.key,id=el.dataset.id;
if(handleProjectAction(action,el,render)||handleTransferAction(action,el,render)||handleToolsAction(action,el,render)||handleAccountAction(action,el,render))return;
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
else if(action==='graph-node'){view.graphNode=value;if(view.graphMode==='neighborhood'){view.graphSearch='';view.graphSubject='all';}if(view.graphMode==='tree')view.graphTreeOpen=[...new Set([...(view.graphTreeOpen||[]),...treePath(nodeBy(value))])];render();if(view.graphMode==='tree')document.querySelector('.kt-leaf[data-value="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});}
else if(action==='graph-view'){view.graphMode=['tree','route','neighborhood','matrix','panorama'].includes(value)?value:'network';const scope=isSubjectId(view.graphSubject)?'/'+view.graphSubject:'';history.replaceState(null,'',view.graphMode==='network'?'#/map'+scope:'#/map/'+view.graphMode+scope);renderedHash=location.hash;render();}
else if(action==='tree-expand'){view.graphTreeOpen=[...new Set(courses.flatMap(course=>['subject:'+course.subject,'course:'+course.id]))];render();}
else if(action==='tree-collapse'){view.graphTreeOpen=[...new Set(courses.map(course=>'subject:'+course.subject))];render();}
else if(action==='graph-all'){view.graphAll=!view.graphAll;view.graphZoom=1;render();}
else if(action==='zoom-in'){view.graphZoom=Math.min(2,view.graphZoom+.2);render();}
else if(action==='zoom-out'){view.graphZoom=Math.max(.6,view.graphZoom-.2);render();}
else if(action==='zoom-reset'){view.graphZoom=1;render();}
else if(action==='lab'){location.hash='/experiments/'+value;}
else if(action==='practice-subject'){view.practiceSubject=value;view.practiceCourse=null;view.practiceConcept=null;resetQuestion();history.replaceState(null,'','#/practice/'+value);renderedHash=location.hash;render();}
else if(action==='practice-mode'){view.practiceMode=value;if(value==='wrong')view.reviewIds=questions.filter(q=>state.answers[q.id]?.correct===false).map(q=>q.id);resetQuestion();render();}
else if(action==='practice-course'){view.practiceCourse=value||null;view.practiceConcept=null;view.practiceStatus='all';view.practiceFilterIds=null;view.practiceSearch='';resetQuestion();render();}
else if(action==='practice-status'){view.practiceStatus=['unanswered','correct','review'].includes(value)?value:'all';if(value==='all')view.practiceSearch='';view.practiceFilterIds=questions.filter(q=>value==='unanswered'?!state.answers[q.id]:value==='correct'?state.answers[q.id]?.correct===true:value==='review'?state.answers[q.id]?.correct===false:true).map(q=>q.id);resetQuestion();render();}
else if(action==='practice-jump'){const target=Number(value);if(Number.isInteger(target)&&target>=0&&target<questionList().length){view.question=target;view.choice=null;view.checked=false;view.hints=0;render();}}
else if(action==='previous-question'){view.question=Math.max(0,view.question-1);view.choice=null;view.checked=false;view.hints=0;render();}
else if(action==='answer-choice'){if(!view.checked){view.choice=Number(value);render();}}
else if(action==='check-answer'){const q=currentQuestion();if(!q)return;if(view.choice===null){notify('请先选择一个答案');return;}view.checked=true;state.answers[q.id]={choice:view.choice,correct:view.choice===q.answer,at:new Date().toISOString()};persist();render();}
else if(action==='hint'){const q=currentQuestion();view.hints=Math.min(view.hints+1,q?.hints.length||0);render();}
else if(action==='next-question'){view.question=(view.question+1)%Math.max(1,questionList().length);view.choice=null;view.checked=false;view.hints=0;render();}
else if(action==='project-subject'){view.projectSubject=value;render();}
else if(action==='export-survey'){const r=state.projects.survey||{};downloadText('调查示例数据.csv','\uFEFF编号,学习时长（小时每周）,学习方式,满意度\n'+surveyData(r).map(row=>row.map(v=>v===null?'':v).join(',')).join('\n'),'text/csv');notify('数据已导出');}
else if(action==='export-data'){if(!exportJSON(state))notify('当前浏览器无法下载，请稍后重试');else notify('学习记录已导出');}
});
document.addEventListener('input',event=>{
if(event.isComposing)return;const el=event.target;handleTransferInput(event);handleProjectInput(event);
handleStudyInput(event);handleReviewInput(event);handleComparisonInput(event);handleDiagnosticInput(event);handleValidationInput(event);handlePracticumInput(event);
if(el.closest?.('#plan-form'))handleAccountChange(event);
if(el.id==='global-search'){view.globalSearch=el.value;refreshInput(el.id);}
if(el.id==='practice-search'){view.practiceSearch=el.value;resetQuestion();refreshInput(el.id);}
if(el.id==='course-search'){view.search=el.value.trim();refreshInput(el.id);}
if(el.id==='graph-search'){view.graphSearch=el.value.trim();refreshInput(el.id);}
if(el.id==='lesson-note'){const [,c,ch]=current();const chapter=courseBy(c)?.chapters.find(x=>x.id===ch)||courseBy(c)?.chapters[0];if(chapter){state.notes[c+'/'+chapter.id]=el.value;persist();}}
if(el.id==='project-note'){const [,id]=current();saveProject(id);persist();}
});
document.addEventListener('compositionend',event=>{event.target.dispatchEvent(new Event('input',{bubbles:true}));});
document.addEventListener('change',event=>{
const el=event.target;handleTransferInput(event);handleProjectInput(event);
if(el.id==='exp-mobile-lab'&&isLab(el.value)){location.hash='/experiments/'+el.value;return;}
if(handleReviewChange(event,render)||handleWalkthroughChange(event,render)||handleSpecialtyChange(event))return;
if(handleToolsChange(event,render)||handleAccountChange(event,render))return;
if(el.dataset.setting){state.settings[el.dataset.setting]=el.checked;applySettings();persist('阅读设置已保存');}
if(el.name==='strategy'){const r=saveProject('survey');r.strategy=el.value;persist();render();}
if(el.id==='survey-fill'){const r=saveProject('survey');persist();render();}
});
document.addEventListener('submit',event=>{if(handleSpecialtySubmit(event,render)||handlePracticumSubmit(event,render)||handleValidationSubmit(event,render)||handleDiagnosticSubmit(event,render)||handleComparisonSubmit(event,render))return;handleAccountSubmit(event,render);});
document.addEventListener('toggle',event=>{const element=event.target;if(!element.isConnected||!element.matches?.('details[data-tree-key]')||view.graphSearch)return;const opened=new Set(view.graphTreeOpen||[]);if(element.open)opened.add(element.dataset.treeKey);else opened.delete(element.dataset.treeKey);view.graphTreeOpen=[...opened];},true);
document.addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.classList.contains('graph-node')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}});
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange', () => {
  rememberPage(renderedHash, view);
  const [, lastRoute, lastSubject] = renderedHash.split('/');
  renderedHash = location.hash || '#/home';
  const [route, subject, stage] = current();
  const previous = recalledPage(renderedHash, view);
  const switchStage = (route === 'routes' || route === 'practicum' || route === 'walkthrough' || route === 'specialty') && stage
    && route === lastRoute && subject === lastSubject;
  render(!previous && !switchStage, !previous);
  if (previous) {
    restorePage(previous, { focus: false });
  } else if (switchStage) {
    const heading = main.querySelector('.teaching-content h2');
    heading?.scrollIntoView({ block: 'nearest' });
    heading?.focus({ preventScroll: true });
  }
});
render(false,true);
