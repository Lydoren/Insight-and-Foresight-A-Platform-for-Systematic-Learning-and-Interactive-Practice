import { courses, knowledge, questions, state, subjectList, getSubject, link, esc, icon, learnHref, missing, downloadText, notify } from '../core/context.js';
import { labsForChapter } from '../labs/course-labs.js';
import { buildPathway } from '../tools/pathway.js';

const nodes = new Map(knowledge.map(node => [node.id, node]));
const nodesByChapter = new Map(knowledge.map(node => [node.courseId + '/' + node.chapterId, node]));
const goals = { math: 'x-bisection-method', cs: 'k-binary-search', physics: 'n-physics-measurement-calibration', data: 'a-data-regression-transfer' };
const statuses = { new: '待学习', review: '有错题待复核', done: '已学' };
const questionConcepts = new Map(questions.map(q => [q.id, q.concept]));

function planFor(id) {
  const review = new Set(Object.entries(state.answers).filter(([, answer]) => !answer.correct).map(([qid]) => questionConcepts.get(qid)));
  return buildPathway(nodes, id, new Set(state.completed), review);
}

function chapterOptions(subject, selected) {
  return courses.filter(course => course.subject === subject).map(course => {
    const options = course.chapters.map(chapter => {
      const node = nodesByChapter.get(course.id + '/' + chapter.id);
      return '<option value="'+esc(node.id)+'"'+(node.id===selected?' selected':'')+'>'+esc(node.label)+'</option>';
    });
    return '<optgroup label="'+esc(course.title)+'">'+options.join('')+'</optgroup>';
  }).join('');
}

function stepRow(step, i, target) {
  const n = step.node;
  const why = step.requiredBy.length ? '用于'+nodes.get(step.requiredBy[0]).label : '目标章节';
  return '<li class="pathplan-step"><span aria-hidden="true" class="pathplan-marker '+step.status+'">'+(step.status==='done'?'✓':(i+1))+'</span>'
    + '<div>'+link(learnHref(n.courseId,n.chapterId), esc(n.label)+icon('arrow'), 'pathplan-step-link')
    + '<p>'+esc(getSubject(n.subject).title)+' · '+statuses[step.status]+'</p>'
    + (n.id===target?'':'<p class="pathplan-reason">'+esc(why)+'</p>')+'</div></li>';
}

export function pathwayPage(subject = 'math', id) {
  const group = subjectList.find(item => item.id === subject);
  if (!group) return missing('#/pathways','返回学习路径规划');
  const goal = nodes.get(id || goals[subject]) || (!id && knowledge.find(n=>n.subject===subject));
  if (!goal || goal.subject !== subject) return missing('#/pathways/'+subject,'重新选择目标');
  const plan = planFor(goal.id);
  const practiceCount = questions.filter(q=>q.concept===goal.id).length;
  const labs = labsForChapter(goal.chapterId);
  const rows = plan.steps.map((step,i)=>stepRow(step,i,goal.id));
  const lead = plan.next?.node;
  const shouldReview = plan.next?.status === 'review';
  const pendingQuestion = shouldReview && questions.find(q => q.concept === lead.id && state.answers[q.id]?.correct === false);
  const nextHref = pendingQuestion ? '#/practice/question/' + pendingQuestion.id : lead && learnHref(lead.courseId,lead.chapterId);
  const subjectOptions = subjectList.map(s=>'<option value="'+esc(s.id)+'"'+(s.id===subject?' selected':'')+'>'+esc(s.title)+'</option>').join('');
  return '<div class="page pathway-page" data-goal="'+esc(goal.id)+'" style="--pathplan-ink:'+group.visual.accent+';--pathplan-tint:'+group.visual.soft+'">'
    + '<header class="pathplan-hero"><div class="pathplan-landscape" aria-hidden="true"><svg viewBox="0 0 800 205" preserveAspectRatio="none"><path d="M0 192 C55 192 79 145 144 144 S238 150 312 109 S423 125 508 77 S635 91 760 24"/><g><circle cx="144" cy="144" r="8"/><circle cx="312" cy="109" r="8"/><circle cx="508" cy="77" r="8"/><circle cx="760" cy="24" r="8"/></g></svg></div><div class="pathplan-heading"><h1>学习路径规划</h1><p>选定目标章节，按先修顺序学习和复核。</p></div></header>'
    + '<div class="pathplan-controls"><label>学科<select id="pathplan-subject">'+subjectOptions+'</select></label><label>目标章节<select id="pathplan-goal">'+chapterOptions(subject,goal.id)+'</select></label></div>'
    + '<div class="pathplan-workspace"><section class="pathplan-itinerary" aria-label="按先修排序的学习步骤"><ol class="pathplan-list">'+rows.slice(0,6).join('')+'</ol>'
    + (rows.length>6?'<details id="pathplan-more"><summary>查看其余 '+(rows.length-6)+' 步</summary><ol class="pathplan-list" start="7">'+rows.slice(6).join('')+'</ol></details>':'')+'</section>'
    + '<aside class="pathplan-goal"><h2>当前学习目标</h2><h3>'+esc(goal.label)+'</h3><p class="pathplan-metrics">'+(plan.steps.length-1)+' 个先修 · 已学 '+plan.finished+' / '+plan.steps.length+' 步 · '+practiceCount+' 道目标练习</p>'
    +link(learnHref(goal.courseId,goal.chapterId),'打开目标章节','pathplan-primary')
    +'<nav aria-label="目标学习资源">'+link('#/path-check/'+goal.id,'路径自测')+link('#/practice/concept/'+goal.id,'关联练习')+labs.slice(0,1).map(lab=>link('#/experiments/'+lab+'/from/'+goal.id,'交互实验')).join('')+link('#/map/node/'+goal.id,'图谱详情')+'</nav>'
    +(lead && (lead.id!==goal.id || shouldReview) ? link(nextHref,(shouldReview?'复核错题 · ':'下一步 · ')+esc(lead.label)+' '+icon('arrow'),'pathplan-next'):'')
    +'<button type="button" data-action="pathplan-export">'+icon('download')+' 导出学习清单</button></aside></div></div>';
}

export function changePathway(event) {
  const el=event.target;
  if(el.id==='pathplan-subject') location.hash='/pathways/'+el.value;
  else if(el.id==='pathplan-goal' && nodes.has(el.value)) location.hash='/pathways/'+nodes.get(el.value).subject+'/'+el.value;
  else return false;
  return true;
}

export function exportPathway() {
  const goal=nodes.get(document.querySelector('.pathway-page')?.dataset.goal);
  if(!goal)return;
  const plan=planFor(goal.id);
  const lines=plan.steps.map(({node,status},i)=>(i+1)+'. ['+statuses[status]+'] '+node.label+' · '+getSubject(node.subject).title);
  const ok=downloadText(goal.label+'-学习路径.md','# '+goal.label+'\n\n'+lines.join('\n'),'text/markdown;charset=utf-8');
  notify(ok?'学习清单已导出':'当前浏览器无法下载');
}
