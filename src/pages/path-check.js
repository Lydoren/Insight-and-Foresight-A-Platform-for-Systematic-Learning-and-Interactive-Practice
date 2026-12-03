import {questions,learnHref,esc,link,missing,getSubject} from '../core/context.js';
import {defaultPathwayGoalId,pathwayIndex,pathwayNodes} from '../content/pathway-curriculum.js';
import {disciplineArt} from '../components/discipline-art.js';
import {buildPathway} from '../tools/pathway.js';
import {selectPathQuestions,reviewFrontier,restoreCheck} from '../tools/path-check.js';

const byConcept = new Map();
for (const q of questions) {
  if (!byConcept.has(q.concept)) byConcept.set(q.concept,[]);
  byConcept.get(q.concept).push(q);
}
const memory = new Map();
const key = id => 'zhiwei-path-check/'+id;
function load(goal) {
  let saved = memory.get(goal.id);
  if (!saved) {
    try { saved = JSON.parse(sessionStorage.getItem(key(goal.id))); } catch { /* Storage may be unavailable. */ }
  }
  const variant = Number.isSafeInteger(saved?.variant) && saved.variant >=0 && saved.variant<100000 ? saved.variant : 0;
  const {steps} = buildPathway(pathwayIndex(goal.id),goal.id);
  const items = selectPathQuestions(steps,byConcept,variant);
  return {steps,items,record:restoreCheck(saved,items,variant)};
}
function save(id,r,items) {
  const data = {...r,items:items.map(q=>q.id)};
  memory.set(id,data);
  try { sessionStorage.setItem(key(id),JSON.stringify(data)); } catch { /* Memory keeps this visit usable. */ }
}
function questionForm(q,record,total) {
  const pos = record.position, answered = pos < record.answers.length;
  const choice = record.answers[pos];
  const options = q.choices.map((v,i)=>'<label><input type="radio" name="path-answer" value="'+i+'" required'+
    (answered?' disabled':'')+(choice===i?' checked':'')+'><span>'+esc(v)+'</span></label>').join('');
  const status = choice===-1?'本题已跳过':choice===q.answer?'回答正确':'需要再看一眼';
  return '<p class="check-count">第 '+(pos+1)+' / '+total+' 题</p><form id="path-check-form"><fieldset><legend>'+esc(q.prompt)+'</legend>'+
    options+'</fieldset>'+(answered ? '<div class="check-feedback" role="status"><strong>'+status+'</strong><p>答案：'+esc(q.choices[q.answer])+'</p><p>'+esc(q.explanation)+'</p></div>'+
    '<button type="button" data-check="next" class="button primary">'+(pos+1===total?'查看本轮结果':'下一题')+'</button>'
    : '<button class="button primary" type="submit">确认答案</button> <button class="text-button" type="button" data-check="skip">暂时不会</button>')+'</form>';
}
function resultPanel(steps,items,r,goal) {
  const roots = reviewFrontier(steps,items,r.answers);
  const score=items.filter((q,i)=>q.answer===r.answers[i]).length;
  const links=roots.map(n=>'<li>'+link(learnHref(n.courseId,n.chapterId),esc(n.label)+' →')+'</li>').join('');
  return '<h2 tabindex="-1" id="check-result">本轮答对 '+score+' / '+items.length+' 题</h2>'+
    (links?'<h3>建议先补这些章节</h3><ul>'+links+'</ul>':'<p>本轮抽查的知识点均已答对。</p>'+link(learnHref(goal.courseId,goal.chapterId),'打开目标章节 →'))+
    '<details><summary>查看逐题结果</summary><ol>'+items.map((q,i)=>'<li>'+esc(q.prompt)+'<p>'+esc(r.answers[i]===-1?'已跳过':q.choices[r.answers[i]])+' · 正确答案：'+esc(q.choices[q.answer])+'</p></li>').join('')+'</ol></details>'+
    '<button type="button" data-check="retry" class="button primary">换题再测</button>';
}
export function pathCheckPage(id=defaultPathwayGoalId) {
  const goal=pathwayNodes.get(id);
  if(!goal) return missing('#/pathways','选择学习目标');
  const {steps,items,record}=load(goal);
  const finished=record.position===items.length;
  const theme=getSubject(goal.subject);
  const art=goal.subject==='math' ? '<img src="assets/path-check-math.jpg" alt="" width="590" height="270">' : disciplineArt(goal.subject,'experiment');
  const side=items.map((q,i)=>'<li'+(i===record.position?' aria-current="step"':'')+'><strong>'+esc(pathwayNodes.get(q.concept).label)+'</strong>'+
    (i<record.answers.length?'<span>'+(record.answers[i]===q.answer?'答对':record.answers[i]===-1?'跳过':'待复核')+'</span>':'')+'</li>').join('');
  return '<div class="page path-check" data-goal="'+esc(id)+'" style="--check-accent:'+theme.visual.accent+';--check-paper:'+theme.visual.soft+'">'+
    '<header><div><h1>路径自测</h1><h2>'+esc(goal.label)+'</h2>'+
    link('#/pathways/'+goal.subject+'/'+goal.id,'选择目标章节 →')+'</div><div class="check-art" aria-hidden="true">'+art+'</div></header>'+
    '<div class="check-work"><section class="check-main" aria-label="自测" tabindex="-1">'+(finished?resultPanel(steps,items,record,goal):questionForm(items[record.position],record,items.length))+
    '</section><aside><h2>本轮知识点</h2><ol>'+side+'</ol></aside></div></div>';
}
export function handlePathCheck(event, render) {
  const el=event.target;
  const action=event.type==='submit' && el.id==='path-check-form'?'answer':el.closest('[data-check]')?.dataset.check;
  if(!action) return false;
  const id=document.querySelector('.path-check')?.dataset.goal, goal=pathwayNodes.get(id);
  if(!goal) return false;
  event.preventDefault();
  const {steps,items,record:r}=load(goal);
  if(action==='retry' && r.position===items.length) {
    const variant=(r.variant+1)%100000;
    save(id,{variant,answers:[],position:0},selectPathQuestions(steps,byConcept,variant));
  } else {
    if(action==='next' && r.position<r.answers.length) r.position++;
    else if((action==='skip'||action==='answer') && r.position===r.answers.length && r.position<items.length) {
      const selected=el.querySelector('input:checked');
      if(action==='answer' && !selected)return true;
      r.answers.push(action==='skip'?-1:Number(selected.value));
    } else return true;
    save(id,r,items);
  }
  render();
  const focus = document.querySelector('.path-check #check-result') || document.querySelector('.path-check [data-check="next"]') || document.querySelector('.check-main');
  focus?.focus({preventScroll:true});
  return true;
}
