import { esc, icon, link, learnHref, getSubject, subjectList, state, saveState, missing } from '../core/context.js';
import { questionFigure } from '../components/question-figure.js';
import { beginRepairCheck, repairQueue, repairQuestions, repairRecordFor, repairResources, repairStatus } from '../tools/repair.js';

const sample = new Map(subjectList.map(subject=>[subject.id,[...repairQuestions.values()].find(q=>q.subject===subject.id)]));
sample.set('math',repairQuestions.get('q-calculus-derivative') || sample.get('math'));
const labels = { checked:'本轮已核对', pending:'待核对', retry:'需要再练', original:'已核对原题' };
const steps = ['回看原题','补前置','换题核对'];
const titleOf = question=>question.title || question.prompt;

function stageNavigation(record) {
  return '<nav class="repair-steps" aria-label="修复步骤">' + steps.map((label,index)=>
    '<button type="button" data-repair-step="' + index + '"' + (record.step===index?' aria-current="step"':'')
      + '>' + esc(label) + '</button>').join('') + '</nav>';
}

function listPanel(queue,selected) {
  return '<aside class="repair-directory" aria-labelledby="repair-queue-heading">'
    + '<h2 id="repair-queue-heading" tabindex="-1">我的错题</h2>'
    + (queue.length ? '<label for="repair-jump">选择一道错题</label><select id="repair-jump"><option value="">选择错题</option>'
      + queue.map(({question, status})=>'<option value="' + esc(question.id) + '"' + (selected.id===question.id?' selected':'') + '>'
        + esc(getSubject(question.subject).title+' · '+titleOf(question)+' · '+labels[status]) + '</option>').join('') + '</select>'
      + '<nav aria-label="最近错题">' + queue.slice(0,10).map(({question,status})=>'<a href="#/repair/'+esc(question.id)+'"'
        + (selected.id===question.id?' aria-current="page"':'') + '><strong>'+esc(titleOf(question))+'</strong><span>'+labels[status]+'</span></a>').join('')
      + '</nav>' : '<p>答错的练习会出现在这里。先选一科体验核对流程。</p><nav aria-label="错题修复示例">'
        + subjectList.map(subject=>link('#/repair/'+sample.get(subject.id).id,esc(subject.title)+'示例','text-link')).join('')+'</nav>')
    + link('#/practice','打开练习中心 '+icon('arrow'),'text-link') + '</aside>';
}

function sourceStage(question,record,resources) {
  const chapter = link(learnHref(question.courseId,question.chapterId),'打开本节课程 '+icon('arrow'),'text-link');
  const concept = resources.target?link('#/map/node/'+resources.target.id,esc(resources.target.label)+' '+icon('arrow'),'text-link'):'';
  return '<section class="repair-stage"><h3 id="repair-stage-heading" tabindex="-1">回看原题</h3>'
    + questionFigure(question)
    + (record.sourceChoice!==null ? '<p><strong>上次选项</strong> '+esc(question.choices[record.sourceChoice])+'</p>' : '')
    + '<details class="repair-explanation"><summary>查看原题解析</summary><p><strong>参考答案</strong> '+esc(question.choices[question.answer])+'</p><p>'
    + esc(question.explanation)+'</p></details><div class="repair-context">'+chapter+concept+'</div>'
    + '<button type="button" class="button primary" data-repair-step="1">查看先修 '+icon('arrow')+'</button></section>';
}

function resourceStage(question,resources) {
  return '<section class="repair-stage"><h3 id="repair-stage-heading" tabindex="-1">补前置</h3>'
    + '<p>沿课程的先修顺序回看。已有错题记录的前置会排在前面。</p>'
    + '<ul class="repair-resource-list">'
    + resources.prerequisites.map(({node,misses,distance})=>'<li>'+link(learnHref(node.courseId,node.chapterId),esc(node.label)+' '+icon('arrow'))
      +'<span>'+(misses?'该概念有 '+misses+' 道未答对的练习':distance===1?'直接先修':'上游先修')+'</span></li>').join('')
    + '<li>'+link(learnHref(question.courseId,question.chapterId),'本题对应章节 '+icon('arrow'))+'</li></ul>'
    + (!resources.prerequisites.length?'<p>这题没有记录所需的其他前置。可以从本节课程开始。</p>':'')
    + '<button type="button" class="button primary" data-repair-step="2">进入核对 '+icon('arrow')+'</button></section>';
}

function questionCheck(question,label,choice) {
  const choices = question.choices.map((text,i)=>'<label><input name="repair-choice" type="radio" value="'+i+'" required'
    + (choice===i?' checked':'') + (choice===null?'':' disabled') + '><span>'+esc(text)+'</span></label>').join('');
  return '<form class="repair-question" data-repair-form><h4>'+esc(label)+'</h4><fieldset>'
    + '<legend>'+esc(question.prompt)+'</legend>'+questionFigure(question)+choices+'</fieldset>'
    + (choice===null?'<button class="button primary" type="submit">核对答案</button>'
      : '<div class="repair-feedback" tabindex="-1" role="status"><strong>'+(choice===question.answer?'本题答对':'这题需要再练')
      + '</strong><p>参考答案 '+esc(question.choices[question.answer])+'</p><p>'+esc(question.explanation)+'</p></div>')+'</form>';
}

function checkStage(question,record) {
  const follow = repairQuestions.get(record.variantId);
  const next = record.first!==null && follow;
  const done = record.first!==null && (!follow || record.second!==null);
  const result = repairStatus(question,record);
  return '<section class="repair-stage"><h3 id="repair-stage-heading" tabindex="-1">换题核对</h3>'
    + '<p>先独立重做原题，再用另一道同概念题核对。</p>'
    + questionCheck(question,'原题重做',record.first)
    + (next ? questionCheck(follow,'同概念题',record.second) : '')
    + (done ? '<section class="repair-summary"><h4>'+esc(labels[result])+'</h4>'
      + (result==='checked'?'<p>原题和同概念题均答对。两次结果记录在此页，便于日后回看。</p>'
        : !follow?'<p>本节暂未找到另一道不同题干的同概念题。</p>':'<p>可以先回看课程，再开启下一轮。</p>')
      + '<div class="repair-context"><button type="button" class="button secondary" data-repair-restart>再做一轮</button>'
      + '<button type="button" class="button secondary" data-action="review-add" data-key="'+esc(question.courseId+'/'+question.chapterId)+'">加入复习</button></div></section>' : '')
    + '</section>';
}

export function repairPage(id) {
  const queue = repairQueue(state);
  const question = id ? repairQuestions.get(id) : queue[0]?.question || sample.get('math');
  if (!question) return missing('#/repair','返回错题修复');
  const saved = repairRecordFor(question,state);
  const record = saved.step===2 ? beginRepairCheck(question,saved,state.answers) : saved;
  const resources = repairResources(question,state.answers);
  const content = record.step===0?sourceStage(question,record,resources):record.step===1?resourceStage(question,resources):checkStage(question,record);
  const {visual} = getSubject(question.subject);
  return '<div class="page repair-page" data-repair-id="'+esc(question.id)+'" style="--repair-accent:'+visual.accent+';--repair-soft:'+visual.soft+'">'
    + '<header class="repair-hero"><div><h1>错题修复</h1><p>找到卡住的概念，补完再试。</p>'
    + '<button type="button" class="button primary" data-repair-queue>选择错题</button></div>'
    + '<img src="assets/repair-apparatus.jpg" width="972" height="457" alt=""></header>'
    + '<div class="repair-workspace">' + listPanel(queue,question) + '<article class="repair-content">'
    + '<h2>这题卡在哪里</h2><p class="repair-stem">' + esc(question.prompt) + '</p>'
    + stageNavigation(record) + content + '<p class="repair-save" role="status"></p></article></div></div>';
}

function contextOf(element) {
  const root = element.closest?.('[data-repair-id]');
  const question = repairQuestions.get(root?.dataset.repairId);
  return question && {root,question,record:repairRecordFor(question,state)};
}

function saveRepair(question, record, render, focusSelector) {
  state.repairRecords ||= {};
  state.repairRecords[question.id] = record;
  const saved = saveState(state);
  render();
  const visible = document.querySelector('.repair-save');
  if (!saved && visible) visible.textContent = '本次核对未保存到浏览器。刷新前可查看当前结果。';
  const target = document.querySelector(focusSelector);
  target?.focus({preventScroll:true});
  target?.scrollIntoView({block:'nearest'});
}

export function handleRepairClick(event,render) {
  const control = event.target.closest?.('[data-repair-step],[data-repair-restart],[data-repair-queue]');
  if (!control) return false;
  if (control.hasAttribute('data-repair-queue')) {
    const target = document.getElementById('repair-jump') || document.getElementById('repair-queue-heading');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'center'});
    return true;
  }
  const context = contextOf(control);
  if (!context) return false;
  const {question,record} = context;
  const restart = control.hasAttribute('data-repair-restart');
  const step = restart ? 2 : Number(control.dataset.repairStep);
  if (![0,1,2].includes(step)) return true;
  const next = step===2 ? beginRepairCheck(question,record,state.answers,{restart}) : { ...record,step };
  saveRepair(question,next,render,'#repair-stage-heading');
  return true;
}

export function handleRepairSubmit(event,render) {
  const form = event.target.closest?.('[data-repair-form]');
  if (!form) return false;
  event.preventDefault();
  const context = contextOf(form);
  if (!context || context.record.step!==2) return true;
  const {question} = context;
  const record = beginRepairCheck(question,context.record,state.answers);
  const second = record.first!==null;
  const item = second ? repairQuestions.get(record.variantId) : question;
  const selection = form.querySelector('input[name="repair-choice"]:checked');
  const choice = Number(selection?.value);
  if (!item || (second && record.second!==null) || selection?.disabled || !Number.isInteger(choice) || !item.choices[choice]) return true;
  const previouslyChecked = form.querySelector('.repair-feedback');
  if (previouslyChecked) return true;
  const selector = second ? '.repair-question:nth-of-type(2) .repair-feedback' : '.repair-question:first-of-type .repair-feedback';
  saveRepair(question,{...record,[second?'second':'first']:choice},render,selector);
  return true;
}

export function handleRepairChange(event) {
  if (event.target.id!=='repair-jump') return false;
  if (repairQuestions.has(event.target.value)) location.hash='/repair/'+event.target.value;
  return true;
}
