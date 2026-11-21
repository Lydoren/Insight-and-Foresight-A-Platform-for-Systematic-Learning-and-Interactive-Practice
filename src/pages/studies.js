import { state, courses, esc, icon, link, courseBy, learnHref, missing, saveState, notify, downloadText } from '../core/context.js';
import { getSubject, isSubjectId } from '../core/subjects.js';
import { studies, studyBy } from '../content/studies.js';
import { studyKey, studyProgress, checkStudyAnswer, studyMarkdown } from '../tools/studies.js';
import { studyChallenges } from '../content/study-challenges.js';
import { studyArt } from '../components/study-art.js';

function capstone(item){
 const c=studyChallenges[item.id];if(!c)return '';
 const record=state.studies[item.id+'/capstone']||{};
 return '<section class="study-capstone"><h3>综合挑战</h3><p>'+esc(c.question)+'</p><label for="study-capstone">我的推导与验证</label><textarea id="study-capstone" maxlength="5000">'+esc(record.reflection||'')+'</textarea><p id="capstone-status" role="status" class="study-status">填写后自动保存</p><details><summary>对照参考推导</summary><ol>'+c.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol><h3>自查标准</h3><ul>'+c.checks.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul></details>'+link('#/compare/'+item.subject,'动手比较两种方法 '+icon('arrow'),'text-link')+'</section>';
}
const theme=id=>'--study-accent:'+getSubject(id).visual.accent+';--study-soft:'+getSubject(id).visual.soft;
const action=(name,text,id,extra='class="secondary"')=>'<button type="button" data-action="'+name+'" data-id="'+esc(id)+'" '+extra+'>'+text+'</button>';
export function studyCatalog(subject='all') {
  if (!isSubjectId(subject))subject='all';
  const list=studies.filter(item=>subject==='all'||item.subject===subject);
  // Interleave subjects so the first screen expresses all four disciplines.
  const ordered=subject==='all'?[...list.filter((_,i)=>i%2===0),...list.filter((_,i)=>i%2===1)]:list;
  return '<div class="page study-page study-directory"><header class="study-heading"><h1>专题研习</h1><nav class="study-heading-links" aria-label="研习工具">'+link('#/compare','方法对照 '+icon('arrow'),'text-link')+link('#/diagnose','问题诊断 '+icon('arrow'),'text-link')+link('#/review','复习工作台 '+icon('arrow'),'text-link')+'</nav></header>'
    +'<nav class="study-filters" aria-label="专题学科">'+[['all','全部'],...['math','cs','physics','data'].map(id=>[id,getSubject(id).title])].map(([id,label])=>link(id==='all'?'#/studies':'#/studies/subject/'+id,esc(label),'study-filter'+(subject===id?' active':''))).join('')+'</nav>'
    +'<div class="study-list">'+ordered.map(item=>{const done=studyProgress(item,state.studies);return '<article class="study-row" style="'+theme(item.subject)+'"><div class="study-discipline">'+esc(getSubject(item.subject).title)+'</div><div class="study-row-art" aria-hidden="true">'+studyArt(item.id)+'</div><div class="study-row-copy"><h2>'+link('#/study/'+item.id,esc(item.title))+'</h2><p>'+esc(item.summary)+'</p></div><div class="study-row-entry">'+link('#/study/'+item.id,(done?'继续研习':'开始研习')+' '+icon('arrow'),'text-link')+'<span>'+done+' / '+item.steps.length+' 项检查通过</span></div></article>';}).join('')+'</div></div>';
}

export function studyDetail(id,stepId) {
  const item=studyBy(id);if(!item)return missing();
  const step=item.steps.find(s=>s.id===stepId)||item.steps[0];
  const key=studyKey(item,step),record=state.studies[key]||{},result=checkStudyAnswer(step,record.answer);
  const primary=courseBy(step.courseId),stepIndex=item.steps.indexOf(step),next=item.steps[stepIndex+1];
  const feedback=record.checked?'<div id="study-feedback" class="study-feedback" role="status"><strong>'+(result.correct?'数值核对通过':result.valid?'结果还不一致':'请填写有效数字')+'</strong><p>'+(result.correct?'继续解释方法适用的条件。数值正确不代表解释已经通过。':result.valid?'检查已知条件与单位，再按推导过程重新计算。':'可输入整数或小数，不需要填写单位。')+'</p></div>':'';
  return '<div class="page study-page study-detail" style="'+theme(item.subject)+'" data-study="'+id+'" data-study-step="'+step.id+'">'
    +'<div class="study-breadcrumb">'+link('#/studies','专题研习')+' / '+link('#/studies/subject/'+item.subject,esc(getSubject(item.subject).title))+'</div>'
    +'<header class="study-detail-heading"><div><h1>'+esc(item.title)+'</h1><p>'+esc(item.summary)+'。</p></div><div class="study-detail-art" aria-hidden="true">'+studyArt(item.id)+'</div></header>'
    +'<div class="study-layout"><aside class="study-outline"><h2>学习环节</h2><nav aria-label="专题环节">'+item.steps.map((s,i)=>link('#/study/'+id+'/'+s.id,'<span>'+(state.studies[studyKey(item,s)]?.checked&&checkStudyAnswer(s,state.studies[studyKey(item,s)].answer).correct?icon('check'):i+1)+'</span><strong>'+esc(s.title)+'</strong>',s.id===step.id?'active':'')).join('')+'</nav><p>'+esc(item.goal)+'</p>'+action('study-export',icon('download')+'导出研习记录',id)+'</aside>'
    +'<article class="study-body"><h2>'+esc(step.title)+'</h2><p class="study-problem">'+esc(step.problem)+'</p>'
    +'<div class="study-relation"><span>核心关系</span><strong>'+esc(step.relation)+'</strong></div>'
    +'<details class="study-derivation" id="study-derivation-'+key.replace('/','-')+'" open><summary>推导过程</summary><ol>'+step.reasoning.map(text=>'<li>'+esc(text)+'</li>').join('')+'</ol></details>'
    +'<details class="study-boundary"><summary>方法的边界</summary><p>'+esc(step.boundary)+'</p></details>'
    +'<section class="study-check"><h3>检查理解</h3><p>'+esc(step.check)+'</p><label for="study-answer">我的结果'+(step.unit?'（'+esc(step.unit)+'）':'')+'</label><div class="study-answer-row"><input id="study-answer" inputmode="decimal" type="text" maxlength="64" value="'+esc(record.answer||'')+'" autocomplete="off">'+action('study-check','核对',id,'class="primary"')+'</div>'+feedback
    +'<label for="study-reflection">'+esc(step.explanation)+'</label><textarea id="study-reflection" maxlength="5000" placeholder="用自己的语言写下依据与条件…">'+esc(record.reflection||'')+'</textarea>'
    +'<p id="study-save-status" class="study-status" role="status">'+(record.updatedAt?'已有保存记录':'填写后自动保存')+'</p>'+action('study-save','保存记录',id,'class="secondary"')+'</section>'
    +'<section class="study-challenge"><h3>进一步尝试</h3><p>'+esc(step.challenge)+'</p></section>'
    +(!next?capstone(item):'')+'<div class="study-next">'+(next?link('#/study/'+id+'/'+next.id,'下一环节：'+esc(next.title)+' '+icon('arrow'),'button primary'):link('#/review','安排一次复习 '+icon('arrow'),'button primary'))+'</div></article>'
    +'<aside class="study-resources"><h2>关联课程</h2>'+link(learnHref(step.courseId,step.chapterId),'<span>本环节</span><strong>'+esc(primary.title)+'</strong>'+icon('arrow'),'study-resource')
    +'<h3>专题课程</h3>'+item.courseIds.filter(c=>c!==step.courseId).map(cid=>link(learnHref(cid),esc(courseBy(cid).title)+' '+icon('arrow'),'study-resource')).join('')
    +link('#/experiments/'+step.lab,'相关实验 '+icon('arrow'),'button primary')+link('#/practice/concept/'+primary.chapters.find(ch=>ch.id===step.chapterId).concepts[0],'相关练习 '+icon('arrow'),'text-link')
    +'<p>实验范围请以实验说明为准；不代替本页全部模型。</p></aside></div></div>';
}

function activeStudy() {
  const host=document.querySelector('[data-study]');
  const item=studyBy(host?.dataset.study),step=item?.steps.find(s=>s.id===host?.dataset.studyStep);
  return step?{item,step,key:studyKey(item,step)}:null;
}
function collect(active) {
  return {...state.studies[active.key],answer:(document.querySelector('#study-answer')?.value||'').slice(0,64),reflection:(document.querySelector('#study-reflection')?.value||'').slice(0,5000),updatedAt:new Date().toISOString()};
}
export function handleStudyInput(event) {
  if(event.target.id==='study-capstone'){const active=activeStudy();if(!active)return;state.studies[active.item.id+'/capstone']={answer:'',checked:false,reflection:event.target.value.slice(0,5000)};document.querySelector('#capstone-status').textContent=saveState(state)?'挑战记录已保存':'保存失败，请导出记录';return;}
  if(!['study-answer','study-reflection'].includes(event.target.id))return;
  const active=activeStudy();if(!active)return;
  const record=collect(active);
  if(event.target.id==='study-answer'){record.checked=false;const feedback=document.querySelector('#study-feedback');if(feedback)feedback.hidden=true;}
  state.studies[active.key]=record;
  const ok=saveState(state);document.querySelector('#study-save-status').textContent=ok?'草稿已保存':'未能保存，请导出研习记录备份。';
}
export function handleStudyAction(name,element,render) {
  if(!['study-check','study-save','study-export'].includes(name))return false;
  const active=activeStudy();if(!active)return true;
  const record=collect(active);if(name==='study-check')record.checked=true;
  state.studies[active.key]=record;
  if(name==='study-export'){notify(downloadText('专题研习-'+active.item.title+'.md',studyMarkdown(active.item,state.studies),'text/markdown')?'研习记录已导出':'导出失败，请重试');return true;}
  const ok=saveState(state);render();notify(ok?(name==='study-check'?'已核对并保存':'记录已保存'):'保存失败，请导出研习记录备份。');return true;
}
