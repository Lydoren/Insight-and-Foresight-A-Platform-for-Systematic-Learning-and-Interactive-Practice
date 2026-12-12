import { transferCatalogMarkup, transferExerciseEntry, handleTransferFilter } from '../components/transfer-catalog.js';
import {state,esc,link,icon,button,crumb,getSubject,courseBy,nodeBy,learnHref,saveState,downloadText,notify,missing,labNames} from '../core/context.js';
import {transferTasks} from '../content/transfer.js';
import {evaluateTransfer,exportTransferText} from '../tools/transfer.js';
import {transferFigure} from '../components/transfer-figures.js';
import {arrayAddressReplayHref} from '../labs/array-address-model.js';

const style=id=>{const s=getSubject(id);return '--tr-accent:'+s.visual.accent+';--tr-soft:'+s.visual.soft;};
export function transferCatalog() {
  return transferCatalogMarkup(state.transfers);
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
  const entry = transferExerciseEntry(task.id);
  const code = entry?.code;
  return transferLabs(task).map(([href, label])=>link(href, icon('flask') + '<span><small>相关实验</small><strong>'
    + esc(label) + '</strong></span>' + icon('arrow'),'tr-resource')).join('')
    + (code ? link('#/code/' + code, icon('code') + '<span><small>动手编程</small><strong>'
      + esc(entry.title) + '</strong></span>' + icon('arrow'),'tr-resource') : '');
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
 if(handleTransferFilter(action,el,render))return true;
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
