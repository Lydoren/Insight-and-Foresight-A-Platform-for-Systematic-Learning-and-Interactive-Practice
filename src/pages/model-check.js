import { modelCases } from '../content/model-cases.js';
import { modelEvaluation, modelFit, modelKey, modelRecord, modelReport } from '../tools/model-check.js';
import { modelChart } from '../components/model-check-chart.js';
import { crumb, downloadText, esc, icon, learnHref, link, missing, saveState, state, subjectList } from '../core/context.js';

const labels=['拟合观测','选择模型','检验预测'];
const accents={math:'#215840',cs:'#29577d',physics:'#7f4c2a',data:'#1f6462'};
const hrefFor=(entry,index)=>'#/model-check/'+entry.id+(index?'/'+index:'');
const number=value=>String(Number(value.toPrecision(5)));
const nameOfX=(entry,x)=>entry.categories?.[x] ?? String(x);

function fitSummary(model) {
  const params=model.parameters;
  if ('slope' in params) return 'a = '+number(params.slope)+'，b = '+number(params.intercept);
  if ('coefficient' in params) return (['coolingLine','newton'].includes(model.id)?'k':'a')+' = '+number(params.coefficient);
  if ('totalMean' in params) return '均值 '+number(params.totalMean);
  return 'A 窗口 '+number(params.a)+'，B 窗口 '+number(params.b);
}

function action(label,action,disabled=false,primary=false) {
  return '<button type="button" class="button '+(primary?'primary':'secondary')+'" data-model-action="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
}

function modelOptions(models,record,evaluation,unit) {
  return models.map((model,index)=>{
    const checked=record.selected===model.id;
    const result=evaluation?.models[index];
    return '<label class="model-option'+(checked?' selected':'')+'"><input type="radio" name="model-choice" value="'+model.id+'"'
      +(checked?' checked':'')+(evaluation?' disabled':'')+'><span class="model-option-ink" aria-hidden="true"></span>'
      +'<span><strong>'+esc(model.name)+'</strong><span class="model-formula">'+esc(model.formula)+'</span>'
      +'<span>'+esc(fitSummary(model)+(result?' · 平均绝对误差 '+number(result.mae)+' '+unit:''))+'</span></span></label>';
  }).join('');
}

function rowTable(entry,round,models,evaluation) {
  const rows=evaluation ? round.holdout : round.fit;
  const heading=evaluation ? '逐项核对' : '拟合用观测';
  const modelHeaders=evaluation ? models.map(model=>'<th scope="col">'+esc(model.name)+'预测</th><th scope="col">残差</th>').join('') : '';
  const xLabel=esc(entry.xLabel), yLabel=esc(entry.yLabel);
  return '<section class="model-observations"><h2>'+heading+'</h2>'
    +(evaluation?'<p>残差 = 留出观测 − 预测。正值表示预测偏低。</p>':'<p>检验观测会在选定模型后公开。案例使用教学数据。</p>')
    +'<div class="model-table-scroll" role="region" tabindex="0" aria-label="'+heading+'"><table><thead><tr><th scope="col">记录</th><th scope="col">'+xLabel+'</th><th scope="col">'+yLabel+'</th>'+modelHeaders+'</tr></thead><tbody>'
    +rows.map((row,i)=>'<tr><th scope="row">'+(i+1)+'</th><td>'+esc(nameOfX(entry,row.x))+'</td><td'+(evaluation?' data-model-observed':'')+'>'+number(row.y)+'</td>'
      +(evaluation?evaluation.models.map(result=>'<td>'+number(result.predictions[i].predicted)+'</td><td class="model-residual">'+number(result.predictions[i].residual)+'</td>').join(''):'')+'</tr>').join('')
    +'</tbody></table></div></section>';
}

export function modelCheckPage(subject='math',indexToken) {
  const entry=Object.hasOwn(modelCases,subject)?modelCases[subject]:null;
  const index=indexToken===undefined?0:/^[01]$/.test(indexToken)?Number(indexToken):-1;
  const round=entry?.rounds[index];
  if (!round) return missing('#/model-check','返回模型检验');
  const key=modelKey(entry,index);
  const record=modelRecord(entry,state.modelChecks?.[key]);
  const models=record.step?modelFit(entry,round):[];
  const evaluation=record.step===2?modelEvaluation(models,round.holdout):null;
  const other=subjectList.find(s=>s.id===entry.id);
  const scene=entry.id==='math'?'assets/model-check-apparatus.webp':'assets/series-core-'+entry.id+'.jpg';
  const panelTitle=evaluation?'检验结果':record.step?'拟合结果':'待拟合';
  const winner=evaluation&&models.find(model=>model.id===evaluation.winning);
  return '<div class="page model-page" style="--model-ink:'+accents[entry.id]+';--model-soft:'+other.visual.soft+'" data-model-case="'+entry.id+'" data-model-round="'+index+'">'
    +'<header class="model-hero"><div>'+crumb([['首页','#/home'],['模型检验']])
    +'<h1>模型检验</h1><p>先用已知观测拟合，再用留出观测检验。</p></div>'
    +'<img src="'+scene+'" '+(entry.id==='math'?'class="model-primary-art" width="730" height="265"':'class="model-discipline-art"')+' alt=""></header>'
    +'<nav class="model-subjects" aria-label="选择学科">'+subjectList.map(s=>'<a href="'+hrefFor(modelCases[s.id],0)+'"'+(s.id===entry.id?' aria-current="page"':'')+'>'+esc(s.title)+'</a>').join('')+'</nav>'
    +'<section class="model-context"><div><h2>'+esc(entry.title)+'</h2><p>'+esc(entry.description)+'</p>'
    +(entry.id==='physics'?'<p>初温 '+round.constants.initial+' °C，室温 '+round.constants.ambient+' °C。</p>':'')+'</div>'
    +'<nav class="model-rounds" aria-label="选择数据条件">'+entry.rounds.map((r,i)=>'<a href="'+hrefFor(entry,i)+'"'+(i===index?' aria-current="page"':'')+'>'+esc(r.label)+'</a>').join('')+'</nav></section>'
    +'<ol class="model-steps" aria-label="检验步骤">'+labels.map((label,i)=>'<li'+(i===record.step?' aria-current="step"':'')+'><span>'+(i+1)+'</span>'+label+'</li>').join('')+'</ol>'
    +'<div class="model-workspace"><figure class="model-figure"><figcaption>'+ (record.step?'预测曲线':'拟合观测')+'</figcaption>'
    +'<div class="model-plot-scroll" tabindex="0" role="region" aria-label="预测图">' + modelChart(entry,round,models,evaluation) + '</div>'
    +'<p class="model-legend"><span>● 拟合观测</span>'+(evaluation?'<span class="model-test-dot">● 留出观测</span>':'')+'</p></figure>'
    +'<aside class="model-side"><h2 id="model-step-heading" tabindex="-1">'+panelTitle+'</h2>'
    +(record.step
      ? '<fieldset class="model-options"><legend class="sr-only">公开观测前选一个模型</legend>'+modelOptions(models,record,evaluation,entry.unit)+'</fieldset>'
      : '<p>用当前 '+round.fit.length+' 条已知观测估计参数，得到两条待检验的预测。</p>')
    +'<div class="model-actions">'+(!record.step?action('拟合两个模型','fit',false,true):!evaluation?action('公开留出观测','reveal',!record.selected,true):action('导出核对报告','export',false,true)+action('从头演示','reset'))+'</div>'
    +(evaluation?'<p class="model-comparison">'+(winner?'留出数据中，'+esc(winner.name)+'的平均绝对误差较小。':'两种模型在这批留出数据上的平均绝对误差相同。')+'</p>':'')
    +'<p class="model-feedback" role="status"></p></aside></div>'
    +rowTable(entry,round,models,evaluation)
    +(evaluation?'<section class="model-interpretation"><h2>如何解释结果</h2><p>'+esc(round.interpretation)+'</p><p>'+esc(entry.boundary)+'</p></section>':'')
    +'<nav class="model-links" aria-label="关联学习">'
    +link(learnHref(entry.courseId,entry.chapterId),'回到课程 '+icon('arrow'),'text-link')
    +link('#/map/node/'+entry.conceptId,'查看图谱 '+icon('arrow'),'text-link')
    +link('#/experiments/'+entry.labId,'打开关联实验 '+icon('arrow'),'text-link')+'</nav></div>';
}

function modelContext(element) {
  const root=element.closest?.('[data-model-case]');
  const subject=root?.dataset.modelCase;
  if (!Object.hasOwn(modelCases,subject)) return null;
  const entry=modelCases[subject],index=Number(root.dataset.modelRound),round=entry.rounds[index];
  if (!round) return null;
  const key=modelKey(entry,index), record=modelRecord(entry,state.modelChecks?.[key]);
  return {entry,round,key,record};
}

function update(key,record,render,focus) {
  state.modelChecks ||= {};
  if (record.step) state.modelChecks[key]=record;
  else delete state.modelChecks[key];
  const ok=saveState(state);
  render();
  if (!ok) document.querySelector('.model-feedback').textContent='当前无法自动保存。本轮进度仍在页面中。';
  const next=document.querySelector(focus);
  next?.focus({preventScroll:true});
  next?.scrollIntoView({block:'nearest'});
}

export function handleModelAction(event,render) {
  const button=event.target.closest?.('[data-model-action]');
  if (!button) return false;
  const current=modelContext(button);
  if (!current) return true;
  const {key,record,entry,round}=current;
  switch (button.dataset.modelAction) {
    case 'fit':
      if (!record.step) update(key,{step:1,selected:null},render,'#model-step-heading');
      break;
    case 'reveal':
      if (record.step===1 && record.selected) update(key,{...record,step:2},render,'#model-step-heading');
      break;
    case 'reset':
      update(key,{step:0,selected:null},render,'#model-step-heading');
      break;
    case 'export': {
      const report=modelReport(entry,round,record);
      const ok=report&&downloadText(entry.title+'-'+round.label+'.md',report,'text/markdown');
      document.querySelector('.model-feedback').textContent=ok?'核对报告已导出。':'导出失败，请重试。';
      break;
    }
  }
  return true;
}

export function handleModelChoice(event,render) {
  const option=event.target;
  if (!option.matches?.('input[name="model-choice"]')) return false;
  const current=modelContext(option);
  if (current?.record.step===1&&current.entry.models.includes(option.value)) {
    update(current.key,{step:1,selected:option.value},render,'input[name="model-choice"]:checked');
  }
  return true;
}
