import {
  checkedPredictionOptions,evaluatePrediction,fitPrediction,predictionCounts,predictionMaxBytes,predictionRounds,
  predictionSplitNames,predictionSplits,readPredictionData,runPrediction,samplePredictionCSV,
} from './model.mjs';

const labels={input:'导入数据',train:'训练轨迹',holdout:'留出评估',export:'离线复现'};
const colors=['#f0c471','#68e1c7','#83b0ff'];
const font=new Intl.NumberFormat('zh-CN',{maximumFractionDigits:4,useGrouping:false});
const fmt=value=>value===null||value===undefined?'—':font.format(value);
const heading=id=>'<h2 id="prediction-'+id+'-title" tabindex="-1">'+labels[id]+'</h2>';

export function predictionWorkspace({deliverable=true}={}) {
  return '<div class="prediction-workspace"><div class="prediction-grid">'
    + '<section class="prediction-card prediction-input" data-prediction-section="input" aria-labelledby="prediction-input-title">'+heading('input')
    + '<form data-prediction-data novalidate><label>CSV / TSV 源数据<textarea name="source" rows="10" spellcheck="false"></textarea></label>'
    + '<p>列名为 <code>split,items,minutes</code>。任务项数和耗时可为 0，缺失留空。</p>'
    + '<input type="file" data-prediction-file accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" hidden>'
    + '<div class="prediction-actions"><button type="button" data-prediction-choose>选择 CSV/TSV</button>'
    + '<button class="prediction-primary" type="submit">应用并训练</button><button type="button" data-prediction-example>载入样例</button></div></form>'
    + '<p class="prediction-status" data-prediction-input-status role="status"></p><div class="prediction-counts" data-prediction-counts></div></section>'
    + '<section class="prediction-card prediction-trace" data-prediction-section="train" aria-labelledby="prediction-train-title">'+heading('train')
    + '<div class="prediction-chart" aria-label="学习率对比图"><canvas data-prediction-chart role="img" aria-label="三档学习率在训练集上的半均方损失"></canvas>'
    + '<div class="prediction-legend" data-prediction-legend></div></div>'
    + '<div class="prediction-steps"><label>回放轮次 <input type="range" min="0" max="'+predictionRounds+'" step="1" value="'+predictionRounds+'" data-prediction-step></label>'
    + '<output data-prediction-step-value>'+predictionRounds+' / '+predictionRounds+'</output></div>'
    + '<div data-prediction-training></div></section>'
    + '<section class="prediction-card prediction-holdout" data-prediction-section="holdout" aria-labelledby="prediction-holdout-title">'+heading('holdout')
    + '<div class="prediction-actions prediction-holdout-controls"><label>异常提示（绝对残差超过几分钟）<input data-prediction-anomaly type="number" min="0" max="1000000" step="any" value="8"></label>'
    + '<button type="button" class="prediction-primary" data-prediction-inspect>查看独立留出</button></div>'
    + '<div data-prediction-holdout aria-live="polite"></div></section></div>'
    + '<section class="prediction-release" data-prediction-section="export" aria-labelledby="prediction-export-title">'+heading('export')
    + '<form data-prediction-proof-form novalidate><label>自定拟合 MAE 上限（分钟，可留空）<input type="number" min="0" max="1000000" step="any" name="limit"></label>'
    + '<button type="submit">运行验收</button>'
    + (deliverable?'<button class="prediction-primary" type="button" data-prediction-download>下载可运行 ZIP</button>':'')+'</form>'
    + '<p class="prediction-status" data-prediction-proof role="status"></p>'
    + (deliverable?'<p>解压后运行 <code>npm run view</code> 打开本机工作区，<code>npm start</code> 复算，<code>npm test</code> 验收。</p>':'')
    + '</section></div>';
}

function drawLoss(canvas,trials,step) {
  const bounds=canvas.getBoundingClientRect();
  if(!bounds.width||!bounds.height) return;
  const scale=Math.min(2,globalThis.devicePixelRatio||1);
  const width=bounds.width,height=bounds.height;
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const left=47,right=Math.max(left+30,width-15),top=25,bottom=Math.max(top+30,height-43);
  const maxLoss=Math.max(.05,...trials.flatMap(trial=>trial.steps.map(item=>item.loss)));
  const X=index=>left+(right-left)*index/predictionRounds;
  const Y=value=>bottom-value/maxLoss*(bottom-top);
  ctx.font='13px system-ui,sans-serif';
  ctx.fillStyle='#ece9dc';
  ctx.fillText('半均方损失',5,15);
  ctx.fillText('轮次',right-23,height-3);
  ctx.strokeStyle='#36545c';
  for(let index=0;index<=4;index+=1){
    const value=maxLoss*index/4;
    const y=Y(value);
    ctx.beginPath();
    ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
    ctx.fillText(fmt(value),4,y+4);
  }
  for(let index=0;index<=predictionRounds;index+=6){
    const x=X(index);
    ctx.beginPath();
    ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
    ctx.fillText(String(index),x-4,bottom+18);
  }
  if(!trials.length){
    ctx.fillText('没有可绘制的训练轨迹',left+10,top+22);
    return;
  }
  ctx.strokeStyle='#edf9ef';
  ctx.setLineDash([4,4]);
  ctx.beginPath();ctx.moveTo(X(step),top);ctx.lineTo(X(step),bottom);ctx.stroke();
  ctx.setLineDash([]);
  trials.forEach((trial,index)=>{
    ctx.strokeStyle=ctx.fillStyle=colors[index];
    ctx.lineWidth=2.5;
    ctx.beginPath();
    trial.steps.forEach((item,position)=>{
      if(position===0)ctx.moveTo(X(item.step),Y(item.loss));
      else ctx.lineTo(X(item.step),Y(item.loss));
    });
    ctx.stroke();
    ctx.beginPath();ctx.arc(X(step),Y(trial.steps[step].loss),3.5,0,Math.PI*2);ctx.fill();
  });
}

function trainingHtml(fit) {
  const stats=fit.stats;
  const scaling=stats?'<p class="prediction-scales">训练换算（总体标准差） · 项数均值 '+fmt(stats.x.center)+' / 尺度 '+fmt(stats.x.scale)
    +' · 耗时均值 '+fmt(stats.y.center)+' / 尺度 '+fmt(stats.y.scale)+' 分钟</p>':'';
  return '<p class="prediction-selected" data-prediction-selected>'
    +(fit.selected?'验证段选定学习率 <strong>'+fit.selected.rate+'</strong>，验证 MAE '+fmt(fit.selected.validationMAE)+' 分钟。':fit.issue)+'</p>'
    +scaling
    +(fit.trials.length?'<div class="prediction-table"><table><thead><tr><th scope="col">候选学习率</th><th scope="col">最终训练损失</th>'
      +'<th scope="col">验证 MAE（分钟）</th></tr></thead><tbody>'+fit.trials.map(trial=>'<tr><th scope="row">'+trial.rate+'</th><td>'+fmt(trial.params.loss)
        +'</td><td>'+fmt(trial.validationMAE)+'</td></tr>').join('')+'</tbody></table></div>':'');
}

function holdoutHtml(result,fit) {
  const reason=!result.valid?'留出段没有有效配对，两种 MAE 均不可估。'
    :!fit.selected?'未选定模型。可以核对均值基线，拟合 MAE 不可估。'
      :'选定模型保持原样。留出数据仅在这里参与检查。';
  return '<p class="prediction-note">'+reason+'</p><dl class="prediction-errors"><div><dt>均值基线 MAE</dt><dd data-prediction-baseline>'
    +fmt(result.baselineMAE)+'</dd></div><div><dt>线性拟合 MAE</dt><dd data-prediction-mae>'
    +fmt(result.modelMAE)+'</dd></div><div><dt>有效配对 / 缺失</dt><dd data-prediction-pairs>'+result.valid+' / '+result.missing+'</dd></div></dl>'
    +(result.records.length?'<div class="prediction-table prediction-holdout-table" tabindex="0" role="region" aria-label="留出误差表">'
      +'<table><caption>残差 = 预测耗时 − 真实耗时（分钟）</caption><thead><tr><th scope="col">记录</th><th scope="col">项数</th>'
      +'<th scope="col">真实</th><th scope="col">预测</th><th scope="col">残差</th><th scope="col">核对</th></tr></thead><tbody>'
      +result.records.map(row=>{
        const status=row.items===null||row.minutes===null?'缺失':[
          row.flagged?'残差较大':'',row.outside?'训练范围外':'',row.prediction===null?'拟合不可估':'',
        ].filter(Boolean).join(' · ')||'—';
        return '<tr'+(row.flagged?' data-prediction-flagged':'')+'><th scope="row">'+row.record+'</th><td>'+fmt(row.items)
          +'</td><td>'+fmt(row.minutes)+'</td><td>'+fmt(row.prediction)+'</td><td>'+fmt(row.residual)+'</td><td>'+status+'</td></tr>';
      }).join('')+'</tbody></table></div>':'');
}

export function mountPredictionWorkspace(root,{source,options,revealed=false,signal,save,deliver}={}) {
  const by=selector=>root.querySelector(selector);
  const form=by('[data-prediction-data]'), editor=form.elements.namedItem('source'), file=by('[data-prediction-file]');
  const inputStatus=by('[data-prediction-input-status]'), proof=by('[data-prediction-proof]');
  const proofForm=by('[data-prediction-proof-form]'), maeInput=proofForm.elements.namedItem('limit'), anomaly=by('[data-prediction-anomaly]');
  const canvas=by('[data-prediction-chart]'), slider=by('[data-prediction-step]'), download=by('[data-prediction-download]');
  let currentSource=source??samplePredictionCSV;
  let currentOptions=checkedPredictionOptions(options);
  let groups=readPredictionData(currentSource),fit=fitPrediction(groups),seen=revealed;
  let staged=null,version=0,dirty=false;

  function remember(){save?.({source:currentSource,options:currentOptions,revealed:seen});}
  function readOptions() {
    const value=maeInput.value.trim();
    return checkedPredictionOptions({anomalyLimit:anomaly.valueAsNumber,maeLimit:value===''?null:maeInput.valueAsNumber});
  }
  function renderPlot() {
    const step=Number(slider.value);
    drawLoss(canvas,fit.trials,step);
    by('[data-prediction-step-value]').textContent=step+' / '+predictionRounds;
    by('[data-prediction-legend]').innerHTML=fit.trials.map((trial,index)=>
      '<p><span style="--prediction-mark:'+colors[index]+'"></span>学习率 '+trial.rate+' · 损失 '+fmt(trial.steps[step].loss)+'</p>').join('');
  }
  function renderHoldout() {
    by('[data-prediction-holdout]').innerHTML=seen?holdoutHtml(evaluatePrediction(fit,groups.holdout,currentOptions.anomalyLimit),fit)
      :'<p class="prediction-note">'+(fit.selected?'训练与选参已完成。打开留出视图核对原单位误差。':'当前未选定模型。可以打开留出核对基线和有效配对。')+'</p>';
  }
  function render() {
    const counts=predictionCounts(groups);
    by('[data-prediction-counts]').innerHTML=predictionSplits.map(key=>
      '<div><strong>'+predictionSplitNames[key]+' '+counts[key].valid+'/'+counts[key].total+'</strong>'
      +(counts[key].missing?' <span>缺失 '+counts[key].missing+'</span>':'')+'</div>').join('');
    by('[data-prediction-training]').innerHTML=trainingHtml(fit);
    slider.disabled=fit.trials.length===0;
    renderPlot();
    renderHoldout();
  }
  editor.value=currentSource;
  anomaly.value=currentOptions.anomalyLimit;
  maeInput.value=currentOptions.maeLimit??'';
  render();
  const observer=new ResizeObserver(renderPlot);
  observer.observe(canvas);
  signal?.addEventListener('abort',()=>observer.disconnect(),{once:true});
  slider.addEventListener('input',renderPlot,{signal});
  editor.addEventListener('input',()=>{
    version+=1;staged=null;dirty=true;
    inputStatus.textContent='编辑内容尚未应用。工作区继续显示上一次训练。';
  },{signal});
  by('[data-prediction-example]').addEventListener('click',()=>{
    editor.value=samplePredictionCSV;
    editor.dispatchEvent(new Event('input',{bubbles:true}));
    editor.focus();
  },{signal});
  by('[data-prediction-choose]').addEventListener('click',()=>file.click(),{signal});
  file.addEventListener('change',async()=>{
    const request=++version;
    const sourceFile=file.files[0];
    file.value='';
    if(!sourceFile)return;
    try {
      if(sourceFile.size>predictionMaxBytes)throw new Error('文件超过 128 KiB，请缩小样例。');
      const buffer=await sourceFile.arrayBuffer();
      if(request!==version||signal?.aborted)return;
      let raw;
      try{raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffer);}
      catch{throw new Error('请选择有效的 UTF-8 文本文件。');}
      editor.value=raw;
      staged={raw,value:editor.value};
      dirty=true;
      inputStatus.textContent='已读取 '+sourceFile.name+'。应用后开始训练。';
    } catch(error) {if(request===version&&!signal?.aborted)inputStatus.textContent=error.message;}
  },{signal});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    try {
      const next=staged?.value===editor.value?staged.raw:editor.value;
      groups=readPredictionData(next);
      currentSource=next;
      fit=fitPrediction(groups);
      seen=false;dirty=false;
      slider.value=predictionRounds;
      inputStatus.textContent='已应用数据。' + (fit.issue||'已完成候选训练与验证选参。');
      proof.textContent='';
      render();
      remember();
    } catch(error){inputStatus.textContent=error.message+' 工作区仍显示上一次训练。';}
  },{signal});
  by('[data-prediction-inspect]').addEventListener('click',()=>{
    try {
      if(dirty)throw new Error('请先应用正在编辑的数据。');
      currentOptions=checkedPredictionOptions({...currentOptions,anomalyLimit:anomaly.valueAsNumber});
      seen=true;
      renderHoldout();
      remember();
    } catch(error){by('[data-prediction-holdout]').textContent=error.message;}
  },{signal});
  proofForm.addEventListener('submit',event=>{
    event.preventDefault();
    try {
      if(dirty)throw new Error('请先应用正在编辑的数据。');
      currentOptions=readOptions();
      const fixed=runPrediction(samplePredictionCSV);
      const test=runPrediction(currentSource,currentOptions);
      const intact=fixed.fit.selected?.rate===.2&&Math.abs(fixed.evaluation.modelMAE-.7636797894)<1e-8;
      seen=true;
      renderHoldout();
      remember();
      proof.textContent=intact?'固定样例复算一致。':'固定样例发现差异。';
      if(test.assertion)proof.textContent+=test.assertion.passed?' 自定验收通过。'
        :' 自定验收未通过：拟合 MAE '+(test.assertion.actual===null?'不可估':fmt(test.assertion.actual)+' 分钟')
        +'，上限 '+fmt(test.assertion.expectedMax)+' 分钟。';
    }catch(error){proof.textContent=error.message;}
  },{signal});
  download?.addEventListener('click',async()=>{
    try {
      if(dirty)throw new Error('请先应用正在编辑的数据。');
      currentOptions=readOptions();
      remember();
      download.disabled=true;
      proof.textContent='正在生成离线项目…';
      await deliver(currentSource,currentOptions);
      if(!signal?.aborted)proof.textContent='项目已交给浏览器下载。';
    }catch(error){if(!signal?.aborted)proof.textContent=error.message;}
    finally{if(!signal?.aborted)download.disabled=false;}
  },{signal});
}
