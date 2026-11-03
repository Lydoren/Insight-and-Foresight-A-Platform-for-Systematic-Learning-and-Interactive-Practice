import { courses, questions, state, view, esc, icon, link, learnHref, saveState, notify } from '../core/context.js';
import { getSubject } from '../core/subjects.js';
import { reviewQueue, scheduleReview } from '../tools/review.js';
import { studyArt } from '../components/study-art.js';

const button=(action,text,value,extra='')=>'<button type="button" data-action="'+action+'" data-value="'+esc(value)+'" '+extra+'>'+text+'</button>';
export function reviewPage() {
  const queue=reviewQueue(courses,questions,state),subject=view.reviewSubject||'all',scope=view.reviewScope||'due';
  const list=queue.filter(item=>(subject==='all'||item.course.subject===subject)&&(scope==='all'||item.due));
  const selected=list.find(item=>item.key===view.reviewKey)||list[0];
  if(selected&&view.reviewKey!==selected.key){view.reviewKey=selected.key;view.reviewRevealed=false;}
  const title=selected?.chapter.title||'为下一次理解留点时间';
  const revealed=selected&&view.reviewRevealed;
  const accent=getSubject(selected?.course.subject||'math').visual;
  const content=selected?'<div class="review-content"><div class="study-breadcrumb">'+link(learnHref(selected.course.id),esc(selected.course.title))+'</div><span class="review-subject">'+esc(getSubject(selected.course.subject).title)+'</span><h2>'+esc(title)+'</h2><p class="review-prompt">不看正文，试着解释这一节的方法，以及它什么时候不适用。</p>'
    +'<label for="review-recall">我的回忆</label><textarea id="review-recall" maxlength="5000" data-key="'+esc(selected.key)+'" placeholder="写下定义、一个例子和适用条件…">'+esc(selected.record.recall||'')+'</textarea><p class="study-status" id="review-save-status" role="status">'+(selected.record.recall?'已有回忆记录':'填写后自动保存')+'</p>'
    +'<div class="review-actions">'+button('review-reveal',revealed?'收起要点':'查看要点',selected.key,'class="primary" aria-expanded="'+!!revealed+'"')+link(learnHref(selected.course.id,selected.chapter.id),'返回课程 '+icon('arrow'),'button secondary')+'</div>'
    +(revealed?'<section class="review-points"><h3>对照要点</h3><ul>'+selected.chapter.keyPoints.map(text=>'<li>'+esc(text)+'</li>').join('')+'</ul>'+(selected.chapter.depth?'<p><strong>容易混淆：</strong>'+esc(selected.chapter.depth.mistake)+'</p>':'')+'</section>':'')
    +(selected.wrongQuestions.length?'<section class="review-wrong"><h3>回到原题再试</h3>'+selected.wrongQuestions.map(q=>link('#/practice/question/'+q.id,esc(q.prompt||q.question||q.stem||'练习题')+' '+icon('arrow'))).join('')+'</section>':'')
    +'<div class="review-schedule"><h3>下一次复习</h3>'+[[1,'明天'],[3,'3 天后'],[7,'7 天后']].map(([days,label])=>button('review-schedule',label,String(days),'data-key="'+esc(selected.key)+'" '+(!revealed?'disabled':'') )).join('')+'</div><p class="study-status">'+(revealed?'按自己的理解程度安排，不代表能力评定。':'先查看要点，再安排下次复习。')+'</p></div>'
    :'<div class="review-empty"><h2>'+(queue.length?'这个范围没有待复习内容':'从学过的一节开始')+'</h2><p>'+(queue.length?'可以查看全部记录，或调整学科筛选。':'完成章节、收藏章节或做错练习后，会在这里形成复习清单；也可在章节中手动加入。')+'</p>'+link('#/courses','选择课程 '+icon('arrow'),'button primary')+(queue.length?button('review-all','查看全部记录','all'):'')+'</div>';
  return '<div class="page study-page review-page" style="--study-accent:'+accent.accent+';--study-soft:'+accent.soft+'"><header class="study-heading review-heading"><div><h1>复习工作台</h1><p>先回忆，再对照。</p>'+link('#/studies','专题研习 '+icon('arrow'),'text-link')+'</div><div class="review-header-art" aria-hidden="true">'+studyArt('review')+'</div></header>'
    +'<div class="review-layout"><aside class="review-directory"><h2>'+(scope==='due'?'待复习':'复习清单')+' <span>'+list.length+'</span></h2><div class="study-filters">'+button('review-scope','到期','due','aria-pressed="'+(scope==='due')+'"')+button('review-scope','全部','all','aria-pressed="'+(scope==='all')+'"')+'</div><label for="review-subject">学科</label><select id="review-subject"><option value="all">全部学科</option>'+['math','cs','physics','data'].map(id=>'<option value="'+id+'" '+(subject===id?'selected':'')+'>'+esc(getSubject(id).title)+'</option>').join('')+'</select>'
    +'<nav aria-label="复习章节">'+list.map(item=>button('review-select','<span>'+esc(getSubject(item.course.subject).title)+(item.newWrong?' · 新错题':'')+'</span><strong>'+esc(item.chapter.title)+'</strong><small>'+(item.newWrong?'需要重新检查':item.dueDate?'安排于 '+esc(item.dueDate):'尚未安排')+'</small>',item.key,'class="'+(item.key===selected?.key?'active':'')+'"')).join('')+'</nav></aside>'+content+'</div></div>';
}
export function handleReviewInput(event) {
  if(event.target.id!=='review-recall')return;
  const key=event.target.dataset.key;
  state.reviews[key]={...state.reviews[key],recall:event.target.value.slice(0,5000)};
  const ok=saveState(state);document.querySelector('#review-save-status').textContent=ok?'回忆已保存':'未能保存，请在数据管理中导出备份。';
}
export function handleReviewChange(event,render) {
  if(event.target.id!=='review-subject')return false;
  view.reviewSubject=event.target.value;view.reviewKey=null;view.reviewRevealed=false;render();return true;
}
export function handleReviewAction(action,el,render) {
  const value=el.dataset.value,key=el.dataset.key;
  if(action==='review-add') {
    const [cid,chid]=(key||'').split('/');
    if(!courses.some(c=>c.id===cid&&c.chapters.some(ch=>ch.id===chid)))return true;
    state.reviews[key]=state.reviews[key]||{recall:''};notify(saveState(state)?'已加入复习工作台':'保存失败，请导出数据备份');return true;
  }
  if(!['review-select','review-reveal','review-scope','review-all','review-schedule'].includes(action))return false;
  if(action==='review-select'){view.reviewKey=value;view.reviewRevealed=false;}
  if(action==='review-reveal')view.reviewRevealed=!view.reviewRevealed;
  if(action==='review-scope'){view.reviewScope=value;view.reviewKey=null;view.reviewRevealed=false;}
  if(action==='review-all'){view.reviewScope='all';view.reviewSubject='all';view.reviewKey=null;view.reviewRevealed=false;}
  if(action==='review-schedule') {
    if(!view.reviewRevealed||key!==view.reviewKey||![1,3,7].includes(Number(value)))return true;
    state.reviews[key]=scheduleReview(state.reviews[key]||{},Number(value));
    const ok=saveState(state);view.reviewKey=null;view.reviewRevealed=false;render();notify(ok?'已安排在 '+state.reviews[key].dueDate+' 复习':'保存失败，请导出数据备份');return true;
  }
  render();return true;
}
