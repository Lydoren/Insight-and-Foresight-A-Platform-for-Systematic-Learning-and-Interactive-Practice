import { icon,link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { bindPlayback } from './playback.js';
import {
  gradientBacktrackCodingHref,gradientBacktrackConfig,gradientBacktrackEvidence,gradientBacktrackReplayHref,
  gradientLoss,gradientPresets,traceGradientBacktrack,
} from './gradient-backtrack.js';
import {
  drawGradientContours,drawGradientTerrain,gradientChartHeight,gradientChartWidth,gradientPointAt,initialTerrainView,
} from './gradient-backtrack-views.js';

export const gradientBacktrackDefinition={
  label:'步长回溯实验台',subject:'math',
  intro:'从同一个起点比较固定步长与回溯，在等高线和三维地形中核对充分下降。',
};
const chapter='#/learn/math-gradient-methods/math-gradient-methods-backtracking';
const trends={ready:'等待第一轮',stationary:'已到驻点',same:'损失相同',decrease:'损失下降',increase:'损失上升'};
const print=value=>{
  if (Math.abs(value)>=1e4||(Math.abs(value)>0&&Math.abs(value)<1e-6)) return value.toExponential(3);
  return String(Number(value.toFixed(6)));
};
const pair=point=>'('+point.map(print).join(', ')+')';

export function gradientBacktrackPage(back='',related='') {
  const series=back.includes('data-series-return')?'':link('#/computer-visual/catalogue/math',icon('curve')+'数学实验','text-link');
  return '<article class="page gb-page" data-lab="gradientBacktrack"><header class="gb-hero"><div class="gb-hero-copy">'
    + '<h1>步长回溯实验台</h1><p>同一个起点，比较固定步长与回溯。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/gradient-backtrack-shiji-mobile.webp">'
    + '<img src="assets/gradient-backtrack-shiji.webp" width="793" height="191" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="gb-breadcrumb" aria-label="实验位置">'+series+back+'</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function gradientBacktrackThumbnail() {
  return '<img src="assets/gradient-backtrack-shiji-mobile.webp" width="130" height="62" alt="" loading="lazy">';
}

function workbench() {
  const canvasAttrs=' width="'+gradientChartWidth+'" height="'+gradientChartHeight+'" aria-hidden="true"';
  return '<div class="gb-workbench"><section class="gb-setup" aria-label="起点与步长设置">'
    + '<div class="gb-presets" role="group" aria-label="梯度预设">'
    +gradientPresets.map(({id,label})=>'<button type="button" data-gb-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><div class="gb-ranges"><label for="gb-kappa"><span>曲率 κ</span><input type="range" id="gb-kappa" min="1" max="12" step="1" data-gb-kappa>'
    + '<output for="gb-kappa" data-gb-kappa-value></output></label><label for="gb-initial"><span>初始步长 t</span>'
    + '<input type="range" id="gb-initial" min="0.0625" max="2" step="0.0625" data-gb-initial><output for="gb-initial" data-gb-initial-value></output></label></div>'
    + '<form data-gb-origin><label>起点 x<input name="x" type="number" min="-2" max="2" step="0.25" inputmode="decimal" required></label>'
    + '<label>起点 y<input name="y" type="number" min="-2" max="2" step="0.25" inputmode="decimal" required></label>'
    + '<button type="submit">设置起点</button></form><p data-gb-input-status role="status"></p></section>'
    + '<div class="gb-tabs" role="group" aria-label="图形视图">'
    + '<button type="button" data-gb-view="contour" aria-pressed="true">二维等高线</button>'
    + '<button type="button" data-gb-view="terrain" aria-pressed="false">三维地形</button></div>'
    + '<div class="gb-charts" data-gb-active-view="contour"><section class="gb-contour" aria-labelledby="gb-contour-title"><header>'
    + '<h2 id="gb-contour-title">'+icon('graph')+'二维等高线</h2><p data-gb-formula></p></header>'
    + '<div class="gb-chart-area"><canvas data-gb-contour'+canvasAttrs+'></canvas>'
    + '<button type="button" data-gb-select aria-label="选择起点，方向键微调坐标" aria-describedby="gb-contour-help"></button></div>'
    + '<div class="gb-legend"><span data-gb-legend="fixed">固定步长</span><span data-gb-legend="adaptive">回溯已接受</span>'
    + '<span data-gb-legend="trial">被拒试探</span></div><p id="gb-contour-help">点选等高线设置起点，也可聚焦画面后按方向键。</p></section>'
    + '<section class="gb-terrain" aria-labelledby="gb-terrain-title"><header>'
    + '<h2 id="gb-terrain-title">'+icon('layers')+'三维地形</h2><span data-gb-angle></span></header>'
    + '<div class="gb-chart-area"><canvas data-gb-terrain'+canvasAttrs+'></canvas>'
    + '<button type="button" data-gb-orbit aria-label="拖动或按方向键旋转三维地形"></button></div>'
    + '<div class="gb-orbit-controls" role="group" aria-label="旋转地形视角">'
    + '<button type="button" data-gb-rotate="left">向左</button><button type="button" data-gb-rotate="right">向右</button>'
    + '<button type="button" data-gb-rotate="tilt">俯仰</button><button type="button" data-gb-rotate="reset">复位</button></div></section></div>'
    + '<div class="gb-transport" role="group" aria-label="实验播放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" data-playback="play" class="gb-primary" aria-pressed="false">▶ 播放</button>'
    + '<label for="gb-position"><span>步骤 <output data-playback-position></output></span>'
    + '<input type="range" id="gb-position" min="0" value="0" data-playback-range></label></div>'
    + '<div class="gb-evidence"><section class="gb-trial" aria-labelledby="gb-trial-title"><header><h2 id="gb-trial-title">本次试探</h2>'
    + '<strong data-gb-decision></strong></header><p data-gb-iteration></p><dl data-gb-trial-data></dl>'
    + '<p data-gb-next></p><ol aria-label="本轮试探记录" data-gb-history></ol></section>'
    + '<section class="gb-comparison" aria-labelledby="gb-compare-title"><h2 id="gb-compare-title">同一轮的对照</h2>'
    + '<div data-gb-compare></div><p>Armijo 充分下降 <code>f(p − t∇f) ≤ f(p) − c·t·‖∇f‖²</code></p>'
    + '<p>取 c = 0.25。拒绝后将步长减半。</p></section></div>'
    + '<nav class="gb-links" aria-label="导出与编程练习"><a class="gb-primary" data-gb-code>'+icon('code')+'用代码复算本轮</a>'
    + '<a data-gb-replay>打开当前帧</a><button type="button" data-gb-download>'+icon('download')+'导出试探记录</button>'
    + link(chapter,'回溯条件课程','gb-lesson-link')+'</nav><p data-gb-download-status role="status"></p></div>';
}

function rows(items) {
  return items.map(([title,value,marker])=>'<div><dt>'+title+'</dt><dd'+(marker?' data-gb-'+marker:'')+'>'+value+'</dd></div>').join('');
}

function trialCopy(frame) {
  if (frame.round===0 && frame.run.normSquared===0) return {decision:'已到驻点',kind:'accepted',next:'起点梯度为零，无需试探。'};
  if (frame.round===0) return {decision:'待试探',kind:'ready',next:'按“下一步”比较初始步长对应的候选损失与接受阈值。'};
  if (!frame.trial) return {decision:'已到驻点',kind:'accepted',next:'回溯梯度为零。仍可继续观察固定步长的轨迹。'};
  if (frame.trial.accepted) return {decision:'接受',kind:'accepted',next:frame.trial.loss===0
    ? '候选损失满足阈值。已到零损失的驻点，回溯停止。'
    : '候选损失小于或等于阈值。下一轮从 '+pair(frame.trial.next)+' 开始。'};
  const last=frame.trialNumber===frame.run.trials.length;
  return {decision:'拒绝',kind:'rejected',next:last?'已达到试探次数上限，保留本轮起点。'
    :'候选损失高于阈值。下一次试探步长 t/2 = '+print(frame.trial.step*frame.input.shrink)+'。'};
}

export function mountGradientBacktrack(host,{session,onSuspend}={}) {
  const saved=session?.parameters;
  const restored=gradientBacktrackConfig(saved?.point,saved?.kappa,saved?.initialStep);
  let config=restored??gradientPresets[0];
  let frames=traceGradientBacktrack(config);
  let current=frames[0], terrain={...initialTerrainView}, drag=null;
  host.innerHTML=workbench();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const view=root.ownerDocument.defaultView;
  const abort=new AbortController(),options={signal:abort.signal};
  const contour=q('[data-gb-contour]'), terrainCanvas=q('[data-gb-terrain]');
  const kappa=q('[data-gb-kappa]'), initial=q('[data-gb-initial]');
  const setup=q('[data-gb-origin]'), status=q('[data-gb-input-status]');
  const orbit=q('[data-gb-orbit]'), trialPanel=q('.gb-trial');

  function drawTerrain() {
    drawGradientTerrain(terrainCanvas,config.kappa,current,terrain);
    q('[data-gb-angle]').textContent='方位 '+Math.round(terrain.yaw*180/Math.PI)+'° · 俯仰 '+Math.round(terrain.pitch*180/Math.PI)+'°';
  }

  function updateControls() {
    kappa.value=String(config.kappa);
    initial.value=String(config.initialStep);
    q('[data-gb-kappa-value]').value=print(config.kappa);
    q('[data-gb-initial-value]').value=print(config.initialStep);
    setup.elements.x.value=print(config.point[0]);
    setup.elements.y.value=print(config.point[1]);
    for (const button of root.querySelectorAll('[data-gb-preset]')) {
      const preset=gradientPresets.find(({id})=>id===button.dataset.gbPreset);
      const selected=config.kappa===preset.kappa && config.initialStep===preset.initialStep
        && config.point.every((value,i)=>value===preset.point[i]);
      button.setAttribute('aria-pressed',String(selected));
    }
    q('[data-gb-formula]').textContent='f(x,y) = (x² + '+config.kappa+'y²) / 2';
  }

  function paint(step) {
    const previous=current;
    current=frames[step];
    const {round,trial,trialNumber,run,input,fixed,fixedPath,adaptivePath}=current;
    const copy=trialCopy(current);
    root.dataset.gbStep=String(step);
    const decision=q('[data-gb-decision]');
    decision.textContent=copy.decision;
    decision.dataset.gbDecision=copy.kind;
    q('[data-gb-iteration]').textContent=round===0?'共同起点 '+pair(input.point)
      :'第 '+round+' 轮'+(trial?' · 试探 '+trialNumber:'')+' · 回溯起点 '+pair(input.point);
    q('[data-gb-trial-data]').innerHTML=rows([
      ['当前损失',print(run.loss)],['梯度',pair(run.gradient)],
      ['试探步长',trial?print(trial.step):'—','trial-step'],['候选点',trial?pair(trial.next):'—'],
      ['候选损失',trial?print(trial.loss):'—','loss'],['接受阈值',trial?print(trial.threshold):'—','threshold'],
    ]);
    q('[data-gb-next]').textContent=copy.next;
    q('[data-gb-history]').innerHTML=run.trials.slice(0,trialNumber).map((item,index)=>{
      const target=step-trialNumber+1+index;
      return '<li><button type="button" data-gb-trial-frame="'+target+'" data-gb-outcome="'+(item.accepted?'accepted':'rejected')
        +'" aria-current="'+(target===step?'step':'false')+'">'+print(item.step)+' '+(item.accepted?'接受':'拒绝')+'</button></li>';
    }).join('');
    const adaptive=adaptivePath.at(-1);
    q('[data-gb-compare]').innerHTML='<div data-gb-comparison="fixed"><strong>固定步长 '+print(config.initialStep)
      +'</strong><p data-gb-fixed-loss>损失 '+print(fixed.loss)+' · '+trends[fixed.trend]+'</p><p>'+pair(fixedPath.at(-1))+'</p></div>'
      +'<div data-gb-comparison="adaptive"><strong>回溯已接受的位置</strong><p data-gb-adaptive-loss>损失 '
      +print(gradientLoss(adaptive,config.kappa))+'</p><p>'+pair(adaptive)+'</p></div>';
    if (previous.step!==step && !view.matchMedia('(prefers-reduced-motion: reduce)').matches
        && !root.ownerDocument.body.classList.contains('reduce-motion')) {
      trialPanel.animate([{opacity:.57,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:250,easing:'ease-out'});
    }
    drawGradientContours(contour,config.kappa,current);
    drawTerrain();
    q('[data-gb-select]').setAttribute('aria-label','从等高线上选择起点。当前 '+pair(config.point)+'，方向键可微调。');
    q('[data-gb-replay]').href=gradientBacktrackReplayHref(config,step);
    q('[data-gb-code]').href=gradientBacktrackCodingHref(config,step);
    q('[data-gb-download-status]').textContent='';
  }

  updateControls();
  const playback=bindPlayback(root,{getMax:()=>frames.length-1,initialStep:restored?session.step??0:0,interval:1200,onFrame:paint});

  function apply(point,curvature,step) {
    const next=gradientBacktrackConfig(point,curvature,step);
    if(!next) {
      status.textContent='起点坐标须在 −2 到 2 之间，按 0.25 的间隔输入。';
      return;
    }
    status.textContent='';
    config=next;
    frames=traceGradientBacktrack(config);
    updateControls();
    playback.seek(0);
  }

  function rotate(yaw,pitch) {
    terrain={yaw:((((yaw+Math.PI)%(2*Math.PI))+2*Math.PI)%(2*Math.PI))-Math.PI,pitch:Math.min(1.03,Math.max(.25,pitch))};
    drawTerrain();
  }

  setup.addEventListener('submit',event=>{
    event.preventDefault();
    apply([setup.elements.x.valueAsNumber,setup.elements.y.valueAsNumber],config.kappa,config.initialStep);
  },options);
  root.addEventListener('input',event=>{
    if(event.target===kappa) apply(config.point,Number(kappa.value),config.initialStep);
    if(event.target===initial) apply(config.point,config.kappa,Number(initial.value));
  },options);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    const preset=gradientPresets.find(({id})=>id===button.dataset.gbPreset);
    if(preset) apply(preset.point,preset.kappa,preset.initialStep);
    else if(button.dataset.gbTrialFrame!==undefined) playback.seek(Number(button.dataset.gbTrialFrame));
    else if(button.dataset.gbView) {
      q('.gb-charts').dataset.gbActiveView=button.dataset.gbView;
      for(const tab of root.querySelectorAll('[data-gb-view]')) tab.setAttribute('aria-pressed',String(tab===button));
    } else if(button.dataset.gbRotate==='reset') rotate(initialTerrainView.yaw,initialTerrainView.pitch);
    else if(button.dataset.gbRotate==='left') rotate(terrain.yaw-.18,terrain.pitch);
    else if(button.dataset.gbRotate==='right') rotate(terrain.yaw+.18,terrain.pitch);
    else if(button.dataset.gbRotate==='tilt') rotate(terrain.yaw,terrain.pitch>=1?.25:terrain.pitch+.16);
    else if(button.hasAttribute('data-gb-select')&&event.detail>0) {
      const box=button.getBoundingClientRect();
      const point=gradientPointAt([(event.clientX-box.left)*gradientChartWidth/box.width,(event.clientY-box.top)*gradientChartHeight/box.height]);
      if(point) apply(point,config.kappa,config.initialStep);
      else status.textContent='请选择横纵坐标均在 −2 到 2 之间的起点。';
    } else if(button.hasAttribute('data-gb-download')) {
      const record=gradientBacktrackEvidence(config,playback.state().step);
      const downloaded=downloadText('梯度回溯试探记录.json',JSON.stringify(record,null,2)+'\n','application/json');
      q('[data-gb-download-status]').textContent=downloaded?'已导出当前轮和试探结果。':'下载未完成，请重试。';
    }
  },options);

  const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]};
  root.addEventListener('keydown',event=>{
    const delta=direction[event.key];
    if (!delta) return;
    if(event.target===orbit) {
      event.preventDefault();
      rotate(terrain.yaw+delta[0]*.14,terrain.pitch+delta[1]*.1);
    } else if(event.target.hasAttribute('data-gb-select')) {
      event.preventDefault();
      const point=config.point.map((value,index)=>Math.min(2,Math.max(-2,value+delta[index]*.25)));
      apply(point,config.kappa,config.initialStep);
    }
  },options);
  orbit.addEventListener('pointerdown',event=>{
    if(event.button!==0) return;
    orbit.setPointerCapture(event.pointerId);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:terrain.yaw,pitch:terrain.pitch};
  },options);
  orbit.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId) return;
    rotate(drag.yaw+(event.clientX-drag.x)*.015,drag.pitch-(event.clientY-drag.y)*.011);
  },options);
  orbit.addEventListener('lostpointercapture',()=>{drag=null;},options);
  return ()=>{
    onSuspend?.({parameters:gradientBacktrackConfig(config.point,config.kappa,config.initialStep),step:playback.state().step});
    playback.dispose();
    abort.abort();
    root.remove();
  };
}
