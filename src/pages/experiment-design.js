import { esc, icon, link, learnHref, missing, state, subjectList, saveState, downloadText } from '../core/context.js';
import { classifyCell, designNumber, designStatus, experimentDesigns, experimentDesignCSV, experimentDesignHref, experimentDesignRecord, experimentMatrix } from '../tools/experiment-design.js';
import { experimentDesignPlot } from '../components/experiment-design-plot.js';

const inks={math:'#315b43',cs:'#2b5c83',physics:'#814d2b',data:'#245f5b'};
const unit = item => (item.unit?'（'+item.unit+'）':'');
const metricText=(value,field)=>designNumber(value,6)+(value!==null&&field.unit?' '+field.unit:'');
const operator = metric=>metric.edge==='min'?'≥':'≤';
const stateFor=design=>experimentDesignRecord(design,state.experimentDesigns?.[design.id]);

function matrixTable(design, table, record) {
  const values=table.flat().map(cell=>cell.readings[0]).filter(Number.isFinite);
  const low=Math.min(...values), high=Math.max(...values);
  const tint = value=>value===null?0:Math.round(8+35*(value-low)/(high-low||1));
  return '<section class="design-matrix"><h3>参数矩阵</h3><p>格内为'+esc(design.metrics[0].label+unit(design.metrics[0]))+'。勾选表示两项均达标。</p>'
    +'<div class="design-grid-scroll" role="region" aria-label="参数矩阵，可以横向滚动" tabindex="0"><table>'
    +'<thead><tr><th rowspan="2" scope="col">'+esc(design.y.label+unit(design.y))+'</th><th scope="colgroup" colspan="'+design.x.values.length+'">'+esc(design.x.label+unit(design.x))+'</th></tr>'
    +'<tr>'+design.x.values.map(value=>'<th scope="col">'+value+'</th>').join('')+'</tr></thead><tbody>'
    +table.map((row,index)=>'<tr><th scope="row">'+design.y.values[index]+'</th>'+row.map(cell=>{
      const current=cell.row===record.row&&cell.column===record.column;
      const label=design.y.label+' '+design.y.values[cell.row]+'，'+design.x.label+' '+design.x.values[cell.column]+'，'+designStatus[cell.status]+'，'+metricText(cell.readings[0],design.metrics[0]);
      return '<td><button type="button" data-design-cell="'+cell.row+'-'+cell.column+'" tabindex="'+(current?0:-1)+'" aria-pressed="'+current+'" aria-label="'+esc(label)
        +'" style="--cell-strength:'+tint(cell.readings[0])+'%" class="design-cell is-'+cell.status+'">'
        +'<span>'+esc(designNumber(cell.readings[0]))+'</span><span aria-hidden="true">'+({pass:'✓',fail:'×',missing:'–'}[cell.status])+'</span></button></td>';
    }).join('')+'</tr>').join('')
    +'</tbody></table></div></section>';
}

function thresholdForm(design, record) {
  return '<form class="design-targets" data-design-targets><p>结果目标</p>'
    +design.metrics.map((metric,index)=>'<label for="design-limit-'+index+'">'+esc(metric.label+' '+operator(metric))+'<input id="design-limit-'+index+'" name="limit'+index+'" type="number" inputmode="decimal" required min="0" max="'+metric.max+'" step="'+metric.step+'" value="'+record.limits[index]+'">'+esc(metric.unit)+'</label>').join('')
    +'<button class="button secondary" type="submit">应用目标</button></form>';
}

function selection(design, cell, thresholds) {
  return '<aside class="design-selection"><h3>所选参数</h3><dl>'
    +[design.x,design.y].map(item=>'<div><dt>'+esc(item.label)+'</dt><dd>'+esc(metricText(cell.parameters[item.key],item))+'</dd></div>').join('')
    +design.metrics.map((item,index)=>{
      const current=cell.readings[index];
      const status=current===null?'无读数':classifyCell({metrics:[item]},[current],[thresholds[index]])==='pass'?'达标':'超出目标';
      return '<div><dt>'+esc(item.label)+'</dt><dd>'+esc(metricText(current,item))+'<span>'+status+'</span></dd></div>';
    }).join('')+'</dl><a class="button primary" href="'+experimentDesignHref(design,cell)+'">打开这组实验 '+icon('arrow')+'</a></aside>';
}

export function experimentDesignPage(id='math') {
  const design=Object.hasOwn(experimentDesigns,id)?experimentDesigns[id]:null;
  if(!design) return missing('#/experiment-design','返回实验设计');
  const subject=subjectList.find(subject=>subject.id===design.id);
  const record=stateFor(design), report=experimentMatrix(design,record.limits);
  const chosen=report.matrix[record.row][record.column];
  const robust=report.columns.filter(col=>col.pass===col.all);
  const image=id==='math'?'experiment-design-apparatus.webp':'series-core-'+id+'.jpg';
  const coverage=robust.length
    ? '以下'+design.x.label+'在此矩阵的所有'+design.y.label+'下均达标：'+robust.map(col=>metricText(col.value,design.x)).join('、')+'。'
    : '当前取样和目标下，没有一个'+design.x.label+'适用于每一种'+design.y.label+'。';
  return '<div class="page design-page" data-design-id="'+id+'" style="--design-ink:'+inks[id]+';--design-soft:'+subject.visual.soft+'">'
    +'<header class="design-heading"><div><h1>实验设计</h1><p>先看哪些参数组合满足目标，再打开对应实验。</p></div><img class="'+(id==='math'?'design-main-art':'design-series-art')+'" src="assets/'+image+'" alt=""></header>'
    +'<div class="design-layout"><aside class="design-tools"><h2>实验工具</h2><nav aria-label="相关实验工具">'
    +link('#/experiments','实验中心 '+icon('arrow'))+link('#/model-check/'+id,'模型检验 '+icon('arrow'))+link('#/reproduce','实验复现 '+icon('arrow'))+'</nav></aside>'
    +'<article class="design-workbench"><nav class="design-subjects" aria-label="选择学科">'+subjectList.map(({id:sub,title})=>'<a href="#/experiment-design/'+sub+'"'+(sub===id?' aria-current="page"':'')+'>'+esc(title)+'</a>').join('')+'</nav>'
    +'<div class="design-case-head"><div><h2>'+esc(design.title)+'</h2><p>'+esc(design.intro)+'</p></div>'+thresholdForm(design,record)+'</div>'
    +'<div class="design-analysis">'+matrixTable(design,report.matrix,record)+experimentDesignPlot(design,chosen)+selection(design,chosen,record.limits)+'</div>'
    +'<section class="design-coverage"><h3>对照全部条件</h3><p>'+esc(coverage)+'</p><p>'+esc(design.note)+'</p></section>'
    +'<div class="design-actions"><button type="button" class="button secondary" data-design-export>'+icon('download')+'导出参数矩阵</button>'
    +link(learnHref(design.courseId,design.chapterId),'进入课程 '+icon('arrow'),'button secondary')
    +'<p class="design-status" role="status"></p></div></article></div></div>';
}

function currentDesign(control) {
  const id=control.closest?.('[data-design-id]')?.dataset.designId;
  return Object.hasOwn(experimentDesigns,id)?experimentDesigns[id]:null;
}

function update(design, record, render, selector) {
  state.experimentDesigns ||= {};
  state.experimentDesigns[design.id]=record;
  const ok=saveState(state);
  render();
  const control=document.querySelector(selector);
  control?.focus({preventScroll:true});
  control?.scrollIntoView({block:'nearest',inline:'nearest'});
  if (!ok) document.querySelector('.design-status').textContent='当前无法自动保存。可导出本次参数矩阵。';
}

export function handleDesignClick(event,render) {
  const control=event.target.closest?.('[data-design-cell], [data-design-export]');
  const design=control&&currentDesign(control);
  if(!design) return false;
  const record=stateFor(design);
  if(control.hasAttribute('data-design-export')) {
    const csv=experimentDesignCSV(design,record.limits,experimentMatrix(design,record.limits).matrix);
    const ok=downloadText(design.title+'-参数矩阵.csv',csv,'text/csv');
    document.querySelector('.design-status').textContent=ok?'已导出参数矩阵。':'无法导出，请重试。';
  } else {
    const [row,column]=control.dataset.designCell.split('-').map(Number);
    update(design,{...record,row,column},render,'[data-design-cell="'+row+'-'+column+'"]');
  }
  return true;
}

export function handleDesignKey(event,render) {
  const control=event.target.closest?.('[data-design-cell]');
  const movements={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
  if(!control||!Object.hasOwn(movements,event.key)||event.altKey||event.metaKey||event.ctrlKey) return false;
  const design=currentDesign(control), record=stateFor(design);
  const [y,x]=movements[event.key];
  const row=Math.max(0,Math.min(design.y.values.length-1,record.row+y));
  const column=Math.max(0,Math.min(design.x.values.length-1,record.column+x));
  event.preventDefault();
  if(row!==record.row||column!==record.column) update(design,{...record,row,column},render,'[data-design-cell="'+row+'-'+column+'"]');
  return true;
}

export function handleDesignSubmit(event,render) {
  const form=event.target.closest?.('[data-design-targets]');
  const design=form&&currentDesign(form);
  if(!design) return false;
  event.preventDefault();
  if(!form.reportValidity()) return true;
  const data=new FormData(form);
  const old=stateFor(design);
  const limits=design.metrics.map((_,i)=>Number(data.get('limit'+i)));
  update(design,{...old,limits},render,'[data-design-cell="'+old.row+'-'+old.column+'"]');
  return true;
}
