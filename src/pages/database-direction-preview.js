import { esc, icon, link } from '../components/ui.js';
import { batchDefaultInput, batchSavepointCodingHref, batchSavepointReplayHref, traceBatchSavepoint } from '../labs/batch-savepoint.js';
import { bindPlayback, playbackMarkup } from '../labs/playback.js';
import { batchStudyLinks } from '../tools/batch-study-links.js';

const modes=[
  {id:'guard',label:'校验约束',title:'同一个回执编号只能写一次',check:'检查重复编号',lesson:batchStudyLinks.guard,phases:['receipt','rollback-item']},
  {id:'deduct',label:'条件扣减',title:'库存足够才执行扣减',check:'核对受影响行数',lesson:batchStudyLinks.guard,phases:['update','rollback-item']},
  {id:'savepoint',label:'保存点',title:'失败的领用从暂存中撤回',check:'保存点与回执',lesson:batchStudyLinks.savepoint,phases:['rollback-item','release-item']},
  {id:'audit',label:'提交核对',title:'对照同一批输入的两种策略',check:'核对外层提交边界',lesson:batchStudyLinks.proof,phases:[]},
];
const defaultInput={initial:batchDefaultInput.initial,policy:batchDefaultInput.policy,repeated:true};

const policies=[
  ['continue','保留通过项'],['all-or-nothing','全批成功才提交'],
];
const policyName=Object.fromEntries(policies);
const resultName=status=>status==='committed'?'已提交':'全批撤回';
const labels={
  begin:'开始外层事务',savepoint:'记录本笔的保存点',update:'执行带库存条件的扣减',
  receipt:'插入回执', 'rollback-item':'撤回本笔改动','release-item':'释放本笔保存点',
  commit:'提交整批','rollback-batch':'回滚外层事务',
};

function batchInput({initial,policy,repeated}) {
  const requests=batchDefaultInput.requests.map((row,index)=>index===1&&!repeated?{...row,id:'B'}:row);
  return {initial,policy,requests};
}

function selectOption(id,label,options,value) {
  return '<label>'+label+'<select data-database-setting="'+id+'">'
    +options.map(([key,name])=>'<option value="'+key+'"'+(key===value?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}

export function databaseDirectionPreview() {
  return '<section class="database-preview" data-database-preview aria-label="数据库事务工作台">'
    +'<nav class="database-modes" aria-label="选择事务过程">'+modes.map(({id,label})=>
      '<button type="button" data-database-mode="'+id+'" aria-controls="database-instrument" aria-pressed="'+(id==='savepoint')+'">'
      +'<img src="assets/database-direction-'+id+'.webp" alt="" width="228" height="179"><span>'+label+'</span></button>').join('')
    +'</nav><div class="database-bench" id="database-instrument"><div class="database-visual">'
    +'<h2 data-database-title></h2><div class="database-diagram" data-database-diagram></div>'
    +playbackMarkup('database-direction',{extraSettings:''})+'</div>'
    +'<section class="database-inspector" aria-labelledby="database-check"><h2 id="database-check"></h2>'
    +'<div class="database-options">'
    +selectOption('initial','初始库存',Array.from({length:9},(_,i)=>[i,i+' 件']),defaultInput.initial)
    +selectOption('policy','通过策略',policies,defaultInput.policy)
    +'<label class="database-repeat"><input type="checkbox" data-database-setting="repeated" checked>重复第二个编号</label></div>'
    +'<dl class="database-measures" data-database-measures aria-live="polite"></dl>'
    +'<div class="database-actions" data-database-actions></div></section></div>'
    +'<nav class="database-follow" aria-label="数据库课程与实作">'
    +link(batchStudyLinks.route,icon('route')+' 学习路径')
    +link(batchStudyLinks.code,icon('code')+' 同批次编程练习','database-code')
    +link(batchStudyLinks.project,icon('cube')+' 批次验收实作')+'</nav></section>';
}

const receiptText=receipts=>receipts.length?receipts.map(({id,quantity})=>id+' × '+quantity).join('、'):'无回执';

function stockLane(title,remaining,receipts,attr) {
  return '<div class="database-ledger" '+attr+'><strong>'+title+'</strong>'
    +'<span class="database-receipts">'+esc(receiptText(receipts))+'</span><span class="database-count">库存 '+remaining+'</span></div>';
}

function requests(trace,frame) {
  const visible=trace.frames.slice(0,frame.step+1);
  return '<ol class="database-requests" aria-label="三笔器材领用">'+trace.input.requests.map(({id,quantity},index)=>{
    const processed=visible.filter(step=>step.index===index);
    const failed=processed.some(step=>step.phase==='rollback-item');
    const completed=processed.some(step=>step.phase==='release-item');
    const current=index===frame.index;
    const collision=current&&frame.outcome==='duplicate';
    const shortage=current&&frame.outcome==='insufficient';
    const processedLabel=frame.phase==='rollback-batch'?'随整批撤回':frame.phase==='commit'?'已提交':'已接受';
    const detail=failed?'已撤回':collision?'回执冲突':shortage?'库存不足':completed?processedLabel:current?'处理中':'待处理';
    return '<li data-current="'+current+'" data-result="'+(failed||collision||shortage?'failed':'normal')+'">'
      +'<strong>'+esc(id)+' · '+quantity+' 件</strong><span>'+detail+'</span></li>';
  }).join('')+'</ol>';
}

function explain(trace,frame) {
  const previous=trace.frames[frame.step-1];
  if (frame.phase==='update' && previous) return frame.changedRows===0?'库存不足，更新了 0 行。'
    : '更新了 1 行，暂存库存 '+previous.remaining+' → '+frame.remaining+'。';
  if (frame.outcome==='duplicate') {
    return '回执 '+frame.request.id+' 重复，这次插入失败。刚才的扣减仍在暂存。';
  }
  if (frame.phase==='rollback-item' && previous) return '撤回本笔改动，暂存库存 '+previous.remaining+' → '+frame.remaining+'。';
  if (frame.phase==='release-item') return '释放本笔保存点，外层事务还在进行。';
  return labels[frame.phase];
}

function comparisons(input) {
  return '<div class="database-outcomes" aria-label="两种策略的最终结果">'+policies.map(([policy,name])=>{
    const {result}=traceBatchSavepoint({...input,policy});
    return '<div data-chosen="'+(input.policy===policy)+'"><strong>'+name+'</strong><p>'+resultName(result.status)
      +'</p><p>剩 '+result.remaining+' 件 · '+esc(receiptText(result.receipts))+'</p></div>';
  }).join('')+'</div>';
}

function firstStep(mode,trace) {
  if (mode.id==='audit') return trace.frames.length-1;
  const match=mode.phases.map(phase=>trace.frames.find(frame=>frame.index===1&&frame.phase===phase)).find(Boolean);
  if (match) return match.step;
  return trace.frames.find(frame=>frame.phase===mode.phases[0])?.step??0;
}

function measures(frame,settings) {
  const facts=[
    ['通过策略',policyName[settings.policy]], ['本笔操作',labels[frame.phase]], ['暂存库存',frame.remaining+' 件'],
    ['已提交库存',frame.committedRemaining+' 件'],
  ];
  return facts.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('');
}

export function mountDatabaseDirectionPreview(root,options) {
  const preview=root.querySelector('[data-database-preview]');
  if (!preview) return;
  const find=selector=>preview.querySelector(selector);
  const chart=find('[data-database-diagram]');
  const readout=find('[data-database-measures]');
  const settings={...defaultInput};
  let mode=modes[2];
  let trace=traceBatchSavepoint(batchInput(settings));

  function paint(step) {
    const frame=trace.frames[step];
    const compare=mode.id==='audit'&&step===trace.frames.length-1;
    chart.innerHTML=(compare?comparisons(trace.input):requests(trace,frame))
      +'<div class="database-ledgers">'
      +stockLane('暂存',frame.remaining,frame.receipts,'data-database-working')
      +stockLane('已提交',frame.committedRemaining,frame.committedReceipts,'data-database-committed')
      +'</div><p class="database-operation'+(frame.phase.startsWith('rollback')?' database-mark':'')+'">'
      +esc(explain(trace,frame))+'</p>';
    readout.innerHTML=measures(frame,settings);
    find('.database-primary')?.setAttribute('href',batchSavepointReplayHref(trace.input,step)||batchStudyLinks.lab);
    find('.database-code').setAttribute('href',batchSavepointCodingHref(trace.input,step)||batchStudyLinks.code);
  }

  const playback=bindPlayback(preview,{getMax:()=>trace.frames.length-1,onFrame:paint,interval:900,initialStep:firstStep(mode,trace)});

  function show(current) {
    mode=current;
    for (const tab of preview.querySelectorAll('[data-database-mode]')) {
      tab.setAttribute('aria-pressed',String(tab.dataset.databaseMode===mode.id));
    }
    find('[data-database-title]').textContent=mode.title;
    find('#database-check').textContent=mode.check;
    find('[data-database-actions]').innerHTML=link(mode.lesson,icon('book')+' 学原理')
      +link(batchStudyLinks.lab,icon('flask')+' 做实验','database-primary');
    playback.seek(firstStep(mode,trace));
  }

  preview.addEventListener('click',event=>{
    const id=event.target.closest('[data-database-mode]')?.dataset.databaseMode;
    const current=modes.find(item=>item.id===id);
    if (current) show(current);
  },options);
  preview.addEventListener('change',event=>{
    const field=event.target.dataset.databaseSetting;
    if (!Object.hasOwn(settings,field)) return;
    if (field==='initial') settings.initial=Number(event.target.value);
    else if (field==='repeated') settings.repeated=event.target.checked;
    else settings.policy=event.target.value;
    trace=traceBatchSavepoint(batchInput(settings));
    playback.seek(firstStep(mode,trace));
  },options);
  options.signal.addEventListener('abort',()=>playback.dispose(),{once:true});
  show(mode);
}
