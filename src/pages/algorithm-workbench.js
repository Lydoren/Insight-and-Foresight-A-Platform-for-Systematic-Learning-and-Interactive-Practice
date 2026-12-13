import { esc, icon, missing } from '../components/ui.js';
import { algorithmTraces, readTraceInput, readTraceLink, traceLink, traceModes, traceNodes } from '../tools/algorithm-workbench.js';
import { knapsackCodingHref, pathCodingHref, stableSortCodingHref, searchCodingHref } from '../tools/coding-lab-bridge.js';
import { bindPlayback } from '../labs/playback.js';
import { traceHeader, traceLinks } from '../components/trace-navigation.js';
import { predictionBox, mountPrediction } from '../components/trace-prediction.js';
import { astarWorkbenchPage, mountAstarWorkbench } from '../components/astar-workbench.js';
import { comparisonLessons, mountComparisonTeaching, teachingPrompt } from '../components/algorithm-comparison.js';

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
const codingLinks={search:searchCodingHref,sort:stableSortCodingHref,path:pathCodingHref,knapsack:knapsackCodingHref};

function graph(frame) {
  const lines=[];
  const weights=[];
  for(const {a,b,weight} of frame.edges){
    const [x,y]=coords[a],[toX,toY]=coords[b];
    const isCurrent=frame.edge?.a===a&&frame.edge?.b===b;
    const route=frame.path.some((node,i)=>i&&((node===a&&frame.path[i-1]===b)||(node===b&&frame.path[i-1]===a)));
    const style=route?'is-route':isCurrent?'is-current':'';
    const place=labelPosition[a+b]??.5;
    const reverse=isCurrent&&frame.active===b;
    lines.push('<line x1="'+(reverse?toX:x)+'" y1="'+(reverse?toY:y)+'" x2="'+(reverse?x:toX)+'" y2="'+(reverse?y:toY)+'" class="'+style+'"/>');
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
    +'<p class="trace-state-line"><strong>待展开</strong> '+(frame.frontier.map(node=>'<b>'+node+'</b>').join(' ')||'无')
    +' · <strong>已展开</strong> '+(frame.settled.join('、')||'无')+'</p>'+calculation;
}

function array(frame) {
  const { values, low, high, read, before, candidate, excluded } = frame;
  if (!values.length) return '<p class="trace-state-line">空数组 · 待查区间 [0, 0)</p>';
  const entries = values.map((value, i) => {
    const states = [];
    if (excluded.some(([left, right]) => left <= i && i < right)) states.push('is-outside');
    if (candidate === i) states.push('is-candidate');
    if (frame.focus.includes(i)) states.push('is-active');
    return `<li class="${states.join(' ')}"><span aria-label="下标 ${i}">${i}</span><strong>${value}</strong></li>`;
  }).join('');
  const mid = frame.strategy === 'binary' && frame.phase === 'read'
    ? `<span>中点 ⌊(${before.low} + ${before.high}) / 2⌋ = ${read.index}</span>` : '';
  const percent = n => (100 * n / values.length) + '%';
  const interval = `<div class="trace-window-line" aria-hidden="true"><i style="--old:${percent(before.low)};--size:${percent(before.high-before.low)};left:${percent(low)};width:${percent(high-low)}"></i></div>`;
  return `<ol class="trace-array" aria-label="上排下标，下排数组元素" style="--items:${values.length};--columns:${Math.min(6,values.length)}">${entries}</ol>
    ${interval}<div class="trace-window">${mid}<span>待查 [${low}, ${high})</span>
    ${candidate !== null ? '<strong>命中下标 ' + candidate + '</strong>' : ''}</div>`;
}

function panel(frame) {
  const scene = frame.kind === 'array' ? array(frame) : graph(frame);
  return scene + '<p class="trace-explanation">' + esc(frame.message) + '</p>'
    + (frame.result ? '<p class="trace-result">' + esc(frame.result) + '</p>' : '');
}

const samples = {
  search: [['重复值'], ['未命中', '1, 3, 3, 5, 8, 9', '4'], ['空数组', '', '3']],
  sort: [['相同工单'], ['已排序', '1, 2, 3, 4, 5'], ['逆序', '5, 4, 3, 2, 1']],
  path: [['两条路线'], ['零权边', 'A-B:0, B-E:1, A-E:5'], ['断路', 'A-B:1, B-C:2, D-E:3']],
  knapsack: [['四件物品'], ['容量为零', '2:3, 3:4', '0'], ['同值方案', '1:2, 2:4, 3:6', '3']],
};

function inputLabel(mode, input) {
  if (mode === 'path') return 'A → E · ' + input.edges.length + ' 条边';
  if (mode === 'knapsack') return input.items.length + ' 件物品 · 容量 ' + input.extra;
  if (mode === 'search') return '找 ' + input.extra + ' · ' + input.values.length + ' 项';
  return input.input;
}

function experimentForm(mode, input, spec) {
  return `<form class="trace-inputs">
    <button type="button" data-trace-edit aria-expanded="false" aria-controls="trace-fields"><span>${esc(inputLabel(mode, input))}</span><b>修改</b></button>
    <div id="trace-fields">
      <label>${spec.label}<input name="trace-input" value="${esc(input.input)}" maxlength="170"${mode==='search'?'':' required'}></label>
      ${spec.extraLabel ? `<label>${spec.extraLabel}<input name="trace-extra" type="text"${mode==='search'?'':' inputmode="numeric"'} value="${esc(input.extra)}" maxlength="3" required></label>` : ''}
      <button class="button primary" type="submit">更新输入</button>
      <select aria-label="载入示例" data-trace-sample><option value="">换示例</option>
        ${samples[mode].map(([label], index) => `<option value="${index}">${label}</option>`).join('')}
      </select>
    </div>
    <button class="button trace-code" type="submit" name="trace-code" title="用这组数据写代码">${icon('code')}写代码</button>
    <p class="trace-error" role="alert"></p>
  </form>`;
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
  const teaching=comparisonLessons.has(mode);
  const selectedSide=mode==='sort'?0:1;
  const shortNames=panelLabels[mode]??spec.names;
  const switcher='<div class="trace-panel-switch" role="group" aria-label="选择要观察的算法">'
    +shortNames.map((name,i)=>'<button type="button" data-trace-pick="'+i+'" aria-controls="trace-panel-'+i+'" aria-pressed="'
      +(i===selectedSide)+'">'+name+'</button>').join('')+'</div>';
  return '<div class="page trace-page'+(teaching?' trace-teaching':'')+'" data-trace-mode="'+mode+'" data-trace-side="'+selectedSide+'"'
    +(token?' data-trace-token="'+esc(token)+'"':'')+'>'
    +traceHeader(mode)+experimentForm(mode,input,spec)
    +'<div class="trace-stage"><div class="trace-controls">'+comparisonControls()
    +(mode==='search'?'':switcher)+'</div>'
    +(teaching?'<div class="trace-teaching-summary" data-trace-summary aria-label="两种算法当前进度"></div>':'')
    +'<div class="trace-comparison">'+spec.names.map((name,i)=>'<section id="trace-panel-'+i+'" aria-labelledby="trace-name-'+i+'">'
      +'<h2 id="trace-name-'+i+'">'+icon(teaching?(mode==='sort'?(i===0?'refresh':'graph'):(i===0?'cube':'table')):(mode==='search'?'search':'graph'))+name+(teaching?'':'<span data-strategy-stat></span>')+'</h2><div data-trace-panel="'+i+'"></div></section>').join('')+'</div></div>'
    +(mode==='search'?'<div class="trace-choose"><strong>预测哪一边？</strong>'+switcher+'</div>':'')
    +(teaching?teachingPrompt(mode):predictionBox())
    +'<p class="trace-rule">'+notes[mode]+'</p>'
    +'<div class="trace-actions"><button type="button" class="button secondary" data-playback="reset">重播</button>'
    +'<label>速度<select data-playback-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option>'
      +'<option value="2">2×</option></select></label>'
    +traceLinks(mode)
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
  const teaching=comparisonLessons.has(mode)?mountComparisonTeaching(root,mode,prior?.inspectedCapacity,options,()=>playback.seek(playback.state().step)):null;
  const prediction=teaching?null:mountPrediction(root,spec.names,options,()=>playback);
  const stats=root.querySelectorAll('[data-strategy-stat]');
  const playback=bindPlayback(root,{
    getMax:last,initialStep:prior?.step||0,interval:900,
    onFrame(step){
      const frames=pair.map(series=>series[Math.min(step,series.length-1)]);
      if(teaching)teaching.render(input,frames);
      else {
        frames.forEach((frame,index)=>{
          boxes[index].innerHTML=panel(frame);
          stats[index].textContent=mode==='search'?'比较 '+frame.reads+' 次':frame.unit+' '+(frame.distances.E??'—');
        });
        prediction(pair,step);
      }
      memories.set(mode,{input,step,inspectedCapacity:teaching?.inspectedCapacity()});
    },
  });
  const panelButtons=[...root.querySelectorAll('[data-trace-pick]')];
  for(const button of panelButtons)button.addEventListener('click',()=>{
    root.dataset.traceSide=button.dataset.tracePick;
    for(const item of panelButtons)item.setAttribute('aria-pressed',String(item===button));
    playback.pause();
    prediction?.(pair,playback.state().step);
    teaching?.revealCapacity();
  },options);
  const edit=form.querySelector('[data-trace-edit]');
  const summary=edit.querySelector('span');
  function expand(value) {
    edit.setAttribute('aria-expanded',String(value));
    edit.querySelector('b').textContent=value?'收起':'修改';
  }
  edit.addEventListener('click',()=>expand(edit.getAttribute('aria-expanded')!=='true'),options);
  form.addEventListener('input',()=>{
    summary.textContent='输入已改动 · 待更新';
    playback.pause();
  },options);
  form.addEventListener('invalid',()=>expand(true),{...options,capture:true});
  form.querySelector('[data-trace-sample]').addEventListener('change',event=>{
    if(event.target.value==='')return;
    const [,source=spec.example[0],extra=spec.example[1]]=samples[mode][Number(event.target.value)];
    form.elements['trace-input'].value=source;
    if(spec.extraLabel)form.elements['trace-extra'].value=extra;
    event.target.value='';
    form.requestSubmit();
  },options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const values=new FormData(form);
    try{
      const next=readTraceInput(mode,values.get('trace-input'),values.get('trace-extra')||'');
      const same=next.input===input.input&&next.extra===input.extra;
      const code=event.submitter?.name==='trace-code';
      error.textContent='';
      input=next;
      form.elements['trace-input'].value=input.input;
      if(spec.extraLabel)form.elements['trace-extra'].value=input.extra;
      summary.textContent=inputLabel(mode,input);
      expand(false);
      if(!code||!same){
        pair=algorithmTraces(mode,input);
        playback.reset();
      }
      if(code){
        playback.pause();
        location.hash=codingLinks[mode](input,playback.state().step);
      }else if(token)location.hash='/algorithm-workbench/'+mode;
    }catch(problem){
      expand(true);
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
