import { esc, icon, link, missing } from '../components/ui.js';
import { algorithmTraces, readTraceInput, readTraceLink, traceLink, traceModes, traceNodes } from '../tools/algorithm-workbench.js';
import { knapsackCodingHref, pathCodingHref, stableSortCodingHref, storeSearchCodingCase } from '../tools/coding-lab-bridge.js';
import { bindPlayback } from '../labs/playback.js';
import { visualSeriesReturnLink } from '../components/visual-series-return.js';
import { astarWorkbenchPage, mountAstarWorkbench } from '../components/astar-workbench.js';
import { comparisonHero, comparisonLessons, mountComparisonTeaching, teachingPrompt } from '../components/algorithm-comparison.js';

const sessionKey = Symbol.for('shiji.algorithm-workbench');
const memories = globalThis[sessionKey] ??= new Map();
const checkpoints=[
  {id:'first',label:'开始'},
  {id:'left',label:'左侧完成'},
  {id:'right',label:'右侧完成'},
  {id:'final',label:'全部完成'},
];
const notes={
  search:'下标从 0 开始。二分区间 [左, 右) 包含左界、不含右界。有序数组可留空，观察未命中时的边界。',
  sort:'原位置从 1 开始，带入编程练习后，第 1 项就是工单 T1。写入次数包括数组与临时区。',
  path:'起点 A、终点 E。边是双向的。两侧按各自的目标选择路径。',
  knapsack:'每件物品最多取一次。两侧计数分别描述枚举和表格更新。',
};
const coords={A:[42,98],B:[155,36],C:[128,160],D:[277,160],E:[367,98]};
const labelPosition={AE:.4,BC:.28,BD:.3,CE:.61};
const panelLabels={path:['边数最少','权重最低']};
const searchCodingHref='#/code/first-sensor-reading/trace';
const codingLinks={sort:stableSortCodingHref,path:pathCodingHref,knapsack:knapsackCodingHref};

function graph(frame) {
  const lines=[];
  const weights=[];
  for(const {a,b,weight} of frame.edges){
    const [x,y]=coords[a],[toX,toY]=coords[b];
    const isCurrent=frame.edge?.a===a&&frame.edge?.b===b;
    const route=frame.path.some((node,i)=>i&&((node===a&&frame.path[i-1]===b)||(node===b&&frame.path[i-1]===a)));
    const style=route?'is-route':isCurrent?'is-current':'';
    const place=labelPosition[a+b]??.5;
    lines.push('<line x1="'+x+'" y1="'+y+'" x2="'+toX+'" y2="'+toY+'" class="'+style+'"/>');
    weights.push('<g class="trace-weight '+style+'" transform="translate('+(x+(toX-x)*place)+' '+(y+(toY-y)*place)+')">'
      +'<rect x="-14" y="-11" width="28" height="22" rx="5"/><text y="6">'+weight+'</text></g>');
  }
  const points=traceNodes.map(node=>{
    const [x,y]=coords[node];
    const group=node===frame.active?'is-active':frame.frontier.includes(node)?'is-frontier':frame.settled.includes(node)?'is-settled':'';
    return '<g class="trace-point '+group+(frame.path.includes(node)?' is-route-node':'')+'" transform="translate('+x+' '+y+')">'
      +'<circle r="20"/><text y="7">'+node+'</text></g>';
  }).join('');
  const label=frame.edges.map(({a,b,weight})=>a+' 到 '+b+' 权重 '+weight).join('，');
  const check=frame.edgeCheck;
  const calculation=check?'<p class="trace-calculation"><strong>'+frame.active+' → '+check.next+'</strong> '
    +check.base+' + '+check.stepCost+' = <strong>'+check.candidate+'</strong><span>原值 '+(check.oldDistance??'未发现')
    +' · '+(check.improved?'更新':'保留')+'</span></p>':'';
  return '<svg class="trace-graph" viewBox="0 0 410 190" role="img" aria-label="'+esc('无向图。'+label)+'">'
    +lines.join('')+weights.join('')+points+'</svg>'
    +'<dl class="trace-distances" aria-label="到各点的已知'+frame.unit+'">'
    +traceNodes.map(node=>'<div'+(node===frame.active?' class="is-active"':'')+'><dt>'+node+'</dt><dd>'
      +(frame.distances[node]??'<span aria-label="未发现">—</span>')+'</dd></div>').join('')+'</dl>'
    +'<p class="trace-state-line"><strong>待展开</strong> '+(frame.frontier.join('、')||'无')
    +' · <strong>已展开</strong> '+(frame.settled.join('、')||'无')+'</p>'+calculation;
}

function array(frame) {
  if (!frame.values.length) {
    return '<p class="trace-state-line">数组为空</p><p class="trace-state-line"><strong>候选区间</strong> [0, 0)</p>';
  }
  const entries=frame.values.map((item,index)=>{
    const value=typeof item==='number'?item:item.value;
    const tag=typeof item==='number'?'':'<small title="原来的位置">'+(item.index+1)+'</small>';
    const active=frame.focus.includes(index);
    const outside=frame.low!==undefined&&(index<frame.low||index>=frame.high);
    return '<li class="'+(active?'is-active':outside?'is-outside':'')+'">'+value+tag+'</li>';
  }).join('');
  return '<ol class="trace-tiles" aria-label="当前数组">'+entries+'</ol>'
    +(frame.low!==undefined?'<div class="trace-window"><p class="trace-state-line"><strong>候选区间</strong> ['+frame.low+', '+frame.high+')</p><span class="trace-window-line" aria-hidden="true"><i style="--from:'+(100*frame.low/frame.values.length)+'%;--width:'+(100*(frame.high-frame.low)/frame.values.length)+'%"></i></span></div>':'')
    +(frame.buffer?.length?'<p class="trace-state-line"><strong>临时区</strong> '+frame.buffer.map(item=>item.value+'·'+(item.index+1)).join('、')+'</p>':'');
}

function panel(frame) {
  const scene=frame.kind==='array'?array(frame):graph(frame);
  return scene+'<p class="trace-explanation">'+esc(frame.message)+'</p><dl class="trace-counts">'
    +frame.counts.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>'
    +(frame.result?'<p class="trace-result">'+esc(frame.result)+'</p>':'');
}

function comparisonControls() {
  return '<div class="lab-timeline" role="group" aria-label="算法播放控制">'
    +'<button type="button" data-playback="previous">上一步</button>'
    +'<button type="button" data-playback="play" class="primary" aria-pressed="false">▶ 播放</button>'
    +'<button type="button" data-playback="next">下一步</button>'
    +'<label class="lab-timeline-track" for="trace-timeline"><span>进度 <output data-playback-position>0</output></span>'
    +'<input id="trace-timeline" data-playback-range type="range" min="0" max="100" value="0" step="1"></label>'
    +'<select aria-label="关键帧" data-trace-jump><option value="">关键帧</option>'
    +checkpoints.map(({id,label})=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></div>';
}

export function algorithmWorkbenchPage(mode='search',token) {
  if(!Object.hasOwn(traceModes,mode))return missing('#/algorithm-workbench','返回算法工作台');
  const spec=traceModes[mode];
  const record=token?readTraceLink(mode,token):memories.get(mode);
  if(token&&!record)return missing('#/algorithm-workbench/'+mode,'返回示例输入');
  const input=record?.input||readTraceInput(mode,...spec.example);
  if(mode==='astar')return astarWorkbenchPage(input,record?.step??0,token);
  const teaching=Object.hasOwn(comparisonLessons,mode);
  const selectedSide=mode==='path'||mode==='knapsack'?1:0;
  const shortNames=panelLabels[mode]??spec.names;
  return '<div class="page trace-page'+(teaching?' trace-teaching':'')+'" data-trace-mode="'+mode+'" data-trace-side="'+selectedSide+'"'
    +(token?' data-trace-token="'+esc(token)+'"':'')+'>'
    +(teaching?comparisonHero(mode):'<header class="trace-hero"><div><h1>算法工作台</h1><p>同一组输入，逐步对照两种算法。</p>'
    +visualSeriesReturnLink('#/algorithm-workbench/'+mode)+'</div><img src="assets/algorithm-workbench-apparatus.webp" alt="" width="943" height="241"></header>')
    +'<nav class="trace-modes" aria-label="选择算法案例">'+Object.entries(traceModes).map(([id,m])=>'<a href="#/algorithm-workbench/'+id+'"'+(id===mode?' aria-current="page"':'')+'>'+m.title+'</a>').join('')+'</nav>'
    +'<form class="trace-inputs"><label>'+spec.label+'<input name="trace-input" value="'+esc(input.input)+'" maxlength="170"'+(mode==='search'?'':' required')+'></label>'
    +(spec.extraLabel?'<label>'+spec.extraLabel+'<input name="trace-extra" type="text"'+(mode==='search'?'':' inputmode="numeric"')+' value="'+esc(input.extra)+'" maxlength="3" required></label>':'')
    +'<button class="button primary" type="submit">更新输入</button>'
    +'<button class="button secondary" type="submit" name="trace-code">用这组数据写代码 '+icon('arrow')+'</button>'
    +'<p class="trace-error" role="alert"></p></form>'
    +'<div class="trace-stage"><div class="trace-controls">'+(teaching?teachingPrompt(mode):'<p class="trace-rule">'+notes[mode]+'</p>')+comparisonControls()
    +'<div class="trace-panel-switch" role="group" aria-label="选择要观察的算法">'
    +shortNames.map((name,i)=>'<button type="button" data-trace-pick="'+i+'" aria-controls="trace-panel-'+i+'" aria-pressed="'
      +(i===selectedSide)+'">'+name+'</button>').join('')+'</div></div>'
    +(teaching?'<div class="trace-teaching-summary" data-trace-summary aria-label="两种算法当前进度"></div>':'')
    +'<div class="trace-comparison">'+spec.names.map((name,i)=>'<section id="trace-panel-'+i+'" aria-labelledby="trace-name-'+i+'">'
      +'<h2 id="trace-name-'+i+'">'+(teaching?icon(mode==='sort'?(i===0?'refresh':'graph'):(i===0?'cube':'table')):'')+name+'</h2><div data-trace-panel="'+i+'"></div></section>').join('')+'</div></div>'
    +(teaching?'<p class="trace-rule">'+notes[mode]+'</p>':'')
    +'<div class="trace-actions"><button type="button" class="button secondary" data-playback="reset">重播</button>'
    +'<label>速度<select data-playback-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option>'
      +'<option value="2">2×</option></select></label>'
    +link(spec.href||'#/learn/'+spec.course+'/'+spec.chapter,'配套课程 '+icon('arrow'),'text-link')
    +(teaching?visualSeriesReturnLink('#/algorithm-workbench/'+mode):'')
    +'<button type="button" class="button secondary" data-trace-share>复制当前帧链接</button><input class="trace-share-url" aria-label="当前帧链接" hidden readonly><p class="trace-copy-status" role="status"></p></div></div>';
}

export function mountAlgorithmWorkbench(root) {
  const mode=root.dataset.traceMode,spec=traceModes[mode],token=root.dataset.traceToken;
  const prior=token?readTraceLink(mode,token):memories.get(mode);
  let input=prior?.input||readTraceInput(mode,...spec.example);
  if(mode==='astar')return mountAstarWorkbench(root,input,prior?.step??0,(step,nextInput)=>{
    memories.set(mode,{input:nextInput,step});
  });
  let pair=algorithmTraces(mode,input);
  const last=()=>Math.max(pair[0].length,pair[1].length)-1;
  const form=root.querySelector('form'), error=root.querySelector('.trace-error');
  const boxes=[...root.querySelectorAll('[data-trace-panel]')];
  const listener=new AbortController(), options={signal:listener.signal};
  const teaching=Object.hasOwn(comparisonLessons,mode)?mountComparisonTeaching(root,mode,prior?.inspectedCapacity,options,()=>playback.seek(playback.state().step)):null;
  const playback=bindPlayback(root,{
    getMax:last,initialStep:prior?.step||0,interval:510,
    onFrame(step){
      const frames=pair.map(series=>series[Math.min(step,series.length-1)]);
      if(teaching)teaching.render(input,frames);
      else frames.forEach((frame,index)=>{boxes[index].innerHTML=panel(frame);});
      memories.set(mode,{input,step,inspectedCapacity:teaching?.inspectedCapacity()});
    },
  });
  const panelButtons=[...root.querySelectorAll('[data-trace-pick]')];
  for(const button of panelButtons)button.addEventListener('click',()=>{
    root.dataset.traceSide=button.dataset.tracePick;
    for(const item of panelButtons)item.setAttribute('aria-pressed',String(item===button));
    teaching?.revealCapacity();
  },options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const values=new FormData(form);
    try{
      input=readTraceInput(mode,values.get('trace-input'),values.get('trace-extra')||'');
      error.textContent='';
      form.elements['trace-input'].value=input.input;
      pair=algorithmTraces(mode,input);
      playback.reset();
      if(mode==='search'&&event.submitter?.name==='trace-code'){
        storeSearchCodingCase(input);
        location.hash=searchCodingHref;
      }else if(event.submitter?.name==='trace-code'){
        location.hash=codingLinks[mode](input);
      }else if(token)location.hash='/algorithm-workbench/'+mode;
    }catch(problem){
      playback.pause();
      error.textContent=problem.message;
    }
  },options);
  root.querySelector('[data-trace-jump]').addEventListener('change',event=>{
    const next={first:0,left:pair[0].length-1,right:pair[1].length-1,final:last()};
    if(Object.hasOwn(next,event.target.value))playback.seek(next[event.target.value]);
    event.target.value='';
  },options);
  root.querySelector('[data-trace-share]').addEventListener('click',async ()=>{
    const url=new URL(traceLink(mode,input,playback.state().step,teaching?.inspectedCapacity()),location.href).href;
    const field=root.querySelector('.trace-share-url'), status=root.querySelector('.trace-copy-status');
    try{
      await navigator.clipboard.writeText(url);
      field.hidden=true;
      status.textContent='已复制当前帧链接。';
    }catch{
      field.hidden=false;
      field.value=url;
      field.select();
      status.textContent='可复制已选中的链接。';
    }
  },options);
  return ()=>{listener.abort();playback.dispose();};
}
