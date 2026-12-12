import {trainingArt, trainingNavigation} from '../components/training-navigation.js';
import {state,view,esc,link,icon,button,pills,crumb,getSubject,courseBy,nodeBy,learnHref,saveState,downloadText,notify,missing,labNames} from '../core/context.js';
import {transferTasks} from '../content/transfer.js';
import {evaluateTransfer,transferStatus,exportTransferText} from '../tools/transfer.js';
import {transferFigure} from '../components/transfer-figures.js';
import {arrayAddressReplayHref} from '../labs/array-address-model.js';
// Only the catalogue is scoped. Existing saved work and direct links remain valid.
const groups = [
  { id:'programming', title:'编程与边界', icon:'code', tasks:[
    ['validation-context', 'inspect-console', '输入校验', 'valid-study-records'],
    ['pagination-context', 'read-code', '分页与取整'],
    ['transfer-nov-5', 'inspect-cube', '数组寻址', 'array-byte-address'],
  ] },
  { id:'algorithms', title:'数据结构与算法', icon:'graph', tasks:[
    ['interval-context', 'think', '二分查找与求根', 'first-sensor-reading'],
    ['transfer-nov-6', 'retry', '环形队列'],
    ['transfer-nov-7', 'dispatch-queue', '优先队列', 'stable-dispatch-queue'],
    ['transfer-nov-8', 'map-open', '带权最短路径', 'campus-route-costs'],
  ] },
  { id:'systems', title:'计算机系统', icon:'chip', tasks:[
    ['transfer-nov-9', 'timing', '执行时间与速率', 'audit-cpu-pipeline'],
    ['transfer-nov-11', 'surprised-branch', '表达式与语法树', 'expression-stack-machine'],
    ['queue-context', 'dock', '排队与等待时间', 'service-queue'],
    ['transfer-nov-10', 'match', '页表与地址映射'],
    ['cache-context', 'retest', '缓存与访问顺序'],
    ['retry-context', 'compare-notes', '请求重试与去重', 'study-service-retry'],
  ] },
];
const byId = new Map(transferTasks.map(task=>[task.id, task]));
const style=id=>{const s=getSubject(id);return '--tr-accent:'+s.visual.accent+';--tr-soft:'+s.visual.soft;};
const statusLabels={new:'开始训练',progress:'继续训练',done:'回看记录'};

function transferCard([id, pose, title], filter) {
  const task = byId.get(id);
  const status = transferStatus(task, state.transfers[id]);
  if (filter !== 'all' && filter !== status) return '';
  const image = '<img class="tr-card-art" loading="lazy" decoding="async" width="360" height="360" alt="" src="assets/shiji-stickers/' + pose + '.webp">';
  return link('#/transfer/' + id,
    '<div class="tr-card-copy"><h3>' + esc(title) + '</h3>'
    + '<p class="tr-contexts">' + task.scenes.map(scene=>esc(scene.title)).join(' → ') + '</p>'
    + '<div class="tr-thumbnail" aria-hidden="true">' + image + '</div>'
    + '<span class="tr-open">' + statusLabels[status] + ' ' + icon('arrow') + '</span></div>', 'tr-task-card');
}

export function transferCatalog() {
  const selected = groups.find(group=>group.id===view.transferSubject);
  const filter = view.transferFilter || 'all';
  const sections = (selected ? [selected] : groups).map(group=>{
    const cards = group.tasks.map(entry=>transferCard(entry, filter)).join('');
    if (!cards) return '';
    const toggle = button('transfer-subject', (selected ? '全部训练' : '只看本组') + ' ' + icon('arrow'), 'secondary',
      'data-value="' + (selected ? 'all' : group.id) + '" aria-label="' + (selected ? '返回全部训练' : '只看' + group.title) + '"');
    return '<section class="tr-group" style="' + style('cs') + '"><header><span class="tr-subject-symbol">'
      + icon(group.icon) + '</span><h2>' + group.title + '</h2>' + toggle + '</header><div class="tr-cards">' + cards + '</div></section>';
  }).join('');
  const empty = '<div class="tr-empty"><h2>' + (selected?.title || '当前范围') + '没有符合条件的训练</h2>'
    + button('transfer-filter','查看全部状态','primary','data-value="all"')
    + (selected ? button('transfer-subject','返回全部训练','secondary','data-value="all"') : '') + '</div>';
  return '<div class="page wide transfer-page tr-catalog">'
    + '<header class="tr-hero"><div><h1>迁移训练</h1><p>换一个场景，同一种算法还能用吗？</p></div>'
    + '<div class="tr-hero-art" aria-hidden="true">' + trainingArt('transfer') + '</div></header>'
    + '<div class="tr-filters">' + trainingNavigation('transfer')
    + pills([['all','全部'],['new','未开始'],['progress','进行中'],['done','已完成']],filter,'transfer-filter') + '</div>'
    + '<div class="tr-groups">' + (sections || empty) + '</div>'
    + '<p class="tr-record-note">数值和关系选择会自动核对。你写下的解释会保存在本机，方便回看。</p></div>';
}

function transferLabs(task) {
  function address(label, base, width, length, indices) {
    return [arrayAddressReplayHref({base, width, length, indices}, 1), label];
  }
  // Use the smallest backing store that contains the given record or pixel.
  if (task.id === 'transfer-nov-5') return [
    address('传感器文件 · 第 3 号记录', 100, 4, 4, [3]),
    address('图像行缓存 · 第 20 号像素', 1000, 3, 21, [20]),
  ];
  // A byte per item makes the address equal to the zero-based item index.
  if (task.id === 'pagination-context') return [
    address('每页 20 条 · 观察各页边界', 0, 1, 53, [0, 19, 20, 39, 40, 52, 53]),
    address('每批 8 张 · 检查最后一批', 0, 1, 53, [47, 48, 52, 53]),
  ];
  const labs = {
    'interval-context': ['binary', 'bisection'],
    'transfer-nov-6': ['boundedBuffer'],
    'transfer-nov-8': ['routingDijkstra'],
    'retry-context': ['eventDeduplication', 'retry'],
  }[task.id] || [task.lab];
  return labs.map(id=>['#/experiments/' + id, labNames[id] || '延伸探索']);
}

function transferResources(task) {
  const entry = groups.flatMap(group=>group.tasks).find(([id])=>id===task.id);
  const code = entry?.[3];
  return transferLabs(task).map(([href, label])=>link(href, icon('flask') + '<span><small>相关实验</small><strong>'
    + esc(label) + '</strong></span>' + icon('arrow'),'tr-resource')).join('')
    + (code ? link('#/code/' + code, icon('code') + '<span><small>动手编程</small><strong>'
      + esc(entry[2]) + '</strong></span>' + icon('arrow'),'tr-resource') : '');
}
export function transferDetail(id){
 const task=transferTasks.find(t=>t.id===id);if(!task)return missing();
 const record=state.transfers[id]||{values:['',''],choice:null,explanation:'',checked:false};const result=evaluateTransfer(task,record);
 const course=courseBy(task.courseId),node=nodeBy(task.concept);
 const sceneHTML=task.scenes.map((scene,index)=>'<section class="tr-scene"><header><span>'+String.fromCharCode(65+index)+'</span><h2>'+esc(scene.title)+'</h2></header><p>'+esc(scene.text)+'</p>'+transferFigure(task,scene,index)+'<label class="tr-answer" for="transfer-value-'+index+'"><strong>'+esc(scene.label)+'</strong>'+(scene.figure==='validation'?'<select id="transfer-value-'+index+'" data-transfer-value="'+index+'"><option value="">请选择</option><option value="1" '+(record.values[index]==='1'?'selected':'')+'>合法</option><option value="0" '+(record.values[index]==='0'?'selected':'')+'>不合法</option></select>':'<input id="transfer-value-'+index+'" data-transfer-value="'+index+'" type="text" inputmode="decimal" autocomplete="off" maxlength="32" placeholder="填写结果" value="'+esc(record.values[index]??'')+'">')+'<span>'+esc(scene.unit)+'</span></label></section>').join('');
 const feedback=record.checked?'<section class="tr-feedback '+(result.verified?'correct':'review')+'" aria-live="polite"><h2>'+icon(result.verified?'check':'help')+(result.verified?'计算与关系选择已通过':'还有内容需要检查')+'</h2><ul>'+result.scenes.map((r,i)=>'<li>场景 '+String.fromCharCode(65+i)+'：'+(r.correct?'结果正确':!r.valid?'请填写有效结果':'请重新检查条件、单位和计算')+'</li>').join('')+'<li>共同关系：'+(result.modelCorrect?'选择正确':'请重新比较两个情境')+'</li></ul><p>'+esc(task.reason)+'</p><p class="small">'+(result.explained?'你的解释已记录，请继续对照条件检查推理。':'再写下你的解释，完成本次训练记录。')+'开放解释不会被系统自动判分。</p></section>':'';
 return '<div class="page wide transfer-page tr-detail subject-'+task.subject+'" style="'+style(task.subject)+'" data-transfer-task="'+task.id+'">'+crumb([['迁移训练','#/transfer'],[task.theme]])+'<header class="tr-heading"><div><h1>'+esc(task.title)+'</h1><p>'+esc(task.summary)+'</p></div></header><div class="tr-workspace"><div class="tr-main"><div class="tr-scenes">'+sceneHTML+'</div><section class="tr-reflection"><fieldset><legend>两个情境中，怎样使用这些知识？</legend><div class="tr-model-options">'+task.choices.map((choice,i)=>'<label><input type="radio" name="transfer-choice" value="'+i+'" '+(record.choice===i?'checked':'')+'><span>'+esc(choice)+'</span></label>').join('')+'</div></fieldset><label for="transfer-explanation" class="tr-explanation-label">'+esc(task.explanation)+'</label><textarea id="transfer-explanation" maxlength="5000" placeholder="写出你比较的条件、推导与结论…">'+esc(record.explanation)+'</textarea><p class="tr-draft-status" role="status">'+(record.updatedAt?'上次保存：'+esc(new Date(record.updatedAt).toLocaleString('zh-CN')):'完成作答后可保存草稿或检查结果。')+'</p><div class="tr-actions">'+button('transfer-check',icon('check')+'检查结果','primary','data-id="'+task.id+'"')+button('transfer-save',icon('save')+'保存草稿','secondary','data-id="'+task.id+'"')+button('transfer-export',icon('download')+'导出记录','secondary','data-id="'+task.id+'"')+'</div></section>'+feedback+'</div><aside class="tr-guide"><section><h2>解题方法</h2><ol class="tr-method"><li>列出每个场景的已知量。</li><li>建立关系，检查单位与条件。</li><li>比较结果，解释哪些方法可以复用。</li></ol></section><section><h2>共用知识</h2>'+link('#/map/node/'+task.concept,'<strong>'+esc(node?.label||task.theme)+'</strong><span>'+icon('arrow')+'</span>','tr-resource')+'</section><section><h2>相关学习</h2>'+link(learnHref(task.courseId,task.chapterId),icon('book')+'<span><small>返回课程</small><strong>'+esc(course?.title||'课程')+'</strong></span>'+icon('arrow'),'tr-resource')+transferResources(task)+link('#/practice/concept/'+task.concept,icon('file')+'<span><small>继续巩固</small><strong>相关练习</strong></span>'+icon('arrow'),'tr-resource')+'</section><section class="tr-focus"><h2>'+icon('help')+'检查时关注</h2><ul>'+task.focus.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul></section></aside></div></div>';
}
function collect(task){const previous=state.transfers[task.id]||{};const choice=document.querySelector('input[name="transfer-choice"]:checked')?.value;return {...previous,values:[0,1].map(i=>document.querySelector('#transfer-value-'+i)?.value||''),choice:choice===undefined?null:Number(choice),explanation:document.querySelector('#transfer-explanation')?.value||''};}
export function handleTransferAction(action,el,render){
 if(action==='transfer-subject'){view.transferSubject=el.dataset.value;render();return true;}
 if(action==='transfer-filter'){view.transferFilter=el.dataset.value;render();return true;}
 if(!['transfer-check','transfer-save','transfer-export'].includes(action))return false;
 const task=transferTasks.find(t=>t.id===el.dataset.id);if(!task)return true;
 const record=collect(task);if(action==='transfer-check')record.checked=true;state.transfers[task.id]=record;
 if(action==='transfer-export'){notify(downloadText('迁移训练-'+task.title+'.txt',exportTransferText(task,record))?'训练记录已导出':'当前浏览器无法导出');return true;}
 record.updatedAt=new Date().toISOString();const saved=saveState(state);render();notify(saved?(action==='transfer-check'?'已核对结果并保存训练记录':'草稿已保存'):'当前浏览器无法保存，请导出记录备份');return true;
}
export function handleTransferInput(event){
 const el=event.target;if(!el.matches?.('[data-transfer-value],#transfer-explanation,input[name="transfer-choice"]'))return;
 const id=document.querySelector('[data-transfer-task]')?.dataset.transferTask;const task=transferTasks.find(t=>t.id===id);if(!task)return;
 state.transfers[id]={...collect(task),checked:false,updatedAt:new Date().toISOString()};document.querySelector('.tr-feedback')?.setAttribute('hidden','');
 const saved=saveState(state);const status=document.querySelector('.tr-draft-status');if(status)status.textContent=saved?'草稿已自动保存；修改后请重新检查结果。':'保存失败，请导出记录备份。';
}
