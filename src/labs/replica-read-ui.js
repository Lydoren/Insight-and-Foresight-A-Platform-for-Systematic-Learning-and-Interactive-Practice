import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { replicaReadCodingHref } from '../tools/coding-lab-bridge.js';
import { encodeReplicaReadConfig, replicaReadCases, replicaReadFloor, replicaReadPlan, replicaReadPolicies, replicaReadTrace } from '../tools/replica-read.js';
import { bindPlayback } from './playback.js';

export const replicaReadDefinition = {
  label:'副本读取回放台',
  subject:'cs',
  intro:'沿同一条日志比较副本滞后、换节点和离线时的读取结果。',
};

const statuses={read:'已返回',wait:'等待追赶',unavailable:'不可用'};
const counters=[['stale','陈旧读'],['regression','低于已读'],['wait','等待'],['unavailable','不可用']];
const version = value => value===null ? '—' : 'v'+value;
const configFor = plan => ({scenario:plan.scenario,...plan.input});

export function replicaReadPage(back, related) {
  return '<div class="page rr-page" data-lab="replicaRead">'
    + '<header class="rr-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/research','‹ 科研复现','text-link')+back
    + '</nav><h1>副本读取回放台</h1><p>沿同一条日志，比较读保证怎样改变结果。</p></div>'
    + '<img src="assets/shiji-stickers/compare-replica-logs.webp" width="540" height="360" alt="" decoding="async"></header>'
    + '<section aria-label="副本读取实验"><div id="simulation-host"></div></section>'+related+'</div>';
}

export function replicaReadThumbnail() {
  return '<div class="rr-map rr-thumbnail" role="img" aria-label="同一提交对应进度不同的两份副本">'
    + '<b>已提交 v33</b><span>副本 X v32</span><span>副本 Y v33</span></div>';
}

function controls() {
  const caseLabels={lag:'写后读',switch:'切换副本',offline:'副本离线'};
  const group=(attribute,name,entries)=>'<div class="rr-options rr-'+attribute+'-options" role="group" aria-label="'+name+'">'
    + entries.map(([id,label])=>'<button type="button" data-rr-'+attribute+'="'+id+'" aria-pressed="false">'+esc(label)+'</button>').join('')
    + '</div>';
  return '<div class="rr-toolbar">'
    + group('case','实验情境',Object.keys(replicaReadCases).map(id=>[id,caseLabels[id]]))
    + group('policy','读保证策略',Object.entries(replicaReadPolicies))
    + '<details class="rr-edit" data-rr-edit><summary>'+icon('notes')+'编辑事件</summary>'
    + '<form data-rr-form novalidate><p>同一秒按数组顺序处理。提交依次递增，副本只能应用已提交的版本。</p>'
    + '<label for="rr-input">初始状态与事件 JSON</label><textarea id="rr-input" data-rr-input rows="10" maxlength="12000" spellcheck="false"></textarea>'
    + '<button type="submit">应用自定义日志</button><p data-rr-error role="alert" hidden></p></form></details></div>';
}

function replicaGraph() {
  return '<div class="rr-diagram" data-rr-graph>'
    + '<div class="rr-commit">'+icon('layers')+'<strong>已提交 <output data-rr-commit></output></strong></div>'
    + '<svg class="rr-lanes" viewBox="0 0 420 68" preserveAspectRatio="none" aria-hidden="true">'
    + '<path class="rr-lane-x" d="M190 0V14C190 51 101 19 101 68"/>'
    + '<path class="rr-lane-y" d="M230 0V14C230 51 319 19 319 68"/></svg>'
    + '<div class="rr-replicas">'+['X','Y'].map(id=>'<article data-rr-replica="'+id+'">'
      + '<strong>'+icon('data')+'副本 '+id+'</strong><span data-rr-state></span><output data-rr-applied></output></article>').join('')
    + '</div></div>';
}

function playback() {
  return '<div class="rr-player" role="group" aria-label="副本回放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button><output data-playback-position></output>'
    + '<label><span class="sr-only">回放进度</span><input type="range" data-playback-range min="0" step="1" value="0"></label></div>';
}

function workspace() {
  return '<div class="rr-workspace" data-rr-workspace>'+controls()+'<div class="rr-panels">'
    + '<section class="rr-map rr-panel"><header><h2>'+icon('layers')+'副本状态</h2><div class="rr-trace-pills"><span data-rr-time></span>'
    + '<span>读取下限 <strong data-rr-floor></strong></span></div></header>'+replicaGraph()
    + '<div class="rr-session"><span>最近己写 <strong data-rr-last-write></strong></span>'
    + '<span>已读最高版本 <strong data-rr-last-read></strong></span></div>'+playback()
    + '<nav class="rr-jumps" aria-label="关键读取"><button type="button" data-rr-jump="first">首次读取</button>'
    + '<button type="button" data-rr-jump="switch">切换后读取</button>'
    + '<button type="button" data-rr-jump="offline">离线后读取</button><a data-rr-replay>当前帧链接</a></nav></section>'
    + '<section class="rr-panel rr-log"><header><h2>'+icon('notes')+'读取记录</h2></header>'
    + '<div class="rr-scroll"><table><thead><tr><th scope="col">时刻</th><th scope="col">首选 → 实际</th><th scope="col">结果</th></tr></thead>'
    + '<tbody data-rr-rows></tbody></table></div><p class="rr-observation" data-rr-observation role="status"></p>'
    + '<div class="rr-actions"><a data-rr-code>'+icon('code')+'写代码核对</a>'
    + '<button type="button" data-rr-download>'+icon('download')+'导出记录</button></div>'
    + '<p class="rr-download-status" data-rr-download-status role="status"></p></section></div>'
    + '<section class="rr-panel rr-comparison"><header><h2>'+icon('chart')+'同轨迹策略对照</h2><span data-rr-comp-scope></span></header>'
    + '<table><thead><tr><th scope="col">策略</th>'+counters.map(([,label])=>'<th scope="col">'+label+'</th>').join('')
    + '</tr></thead><tbody data-rr-comp></tbody></table>'
    + '<p>陈旧读低于该时刻的已提交版本。「低于已读」指返回值低于本会话此前见过的版本。</p></section>'
    + '<p class="rr-note">实验只比较一个分区的已提交前缀。等待时未返回版本，下一次读取可在副本追上后重试。</p></div>';
}

function explain(frame) {
  const {event,read,committed}=frame;
  if(!event)return '两台副本处于初始状态，等待第一条事件。';
  if(event.kind==='commit')return (event.own?'本会话':'其他会话')+'的 '+version(committed)+' 已提交。副本的应用位置由后续事件推进。';
  if(event.kind==='apply')return '副本 '+event.replica+' 已应用 '+version(event.version)+'，下一次读取可以使用这份状态。';
  if(event.kind==='online')return '副本 '+event.replica+(event.online?' 恢复在线。可读版本仍取决于它的应用进度。':' 已离线，读取将跳过这台副本。');
  if(read.status==='wait')return '在线副本还未达到 '+version(read.required)+'，本次等待追赶。';
  if(read.status==='unavailable')return '两台副本均离线，本次无可用副本。';
  let message='从首选 '+read.replica+' 返回 '+version(read.version)+'。';
  if(read.replica!==read.preferred) {
    const preferred=frame.replicas[read.preferred];
    const reason=preferred.online ? read.preferred+' 仅应用到 '+version(preferred.applied)
      +'，低于本次读取下限 '+version(read.required) : read.preferred+' 已离线';
    message=reason+'。改读 '+read.replica+'，返回 '+version(read.version)+'。';
  }
  if(read.version<frame.lastRead)return message+'这个版本低于此前读到的 '+version(frame.lastRead)+'。';
  return message+(read.version<committed?'已提交 '+version(committed)+'，这次返回的是旧版本。':'');
}

function logRows(visible,highlight) {
  if(!visible.length)return '<tr><td colspan="3" class="rr-empty">播放或跳到首次读取，查看读取结果。</td></tr>';
  return visible.toReversed().map((row,index)=>{
    const pick=row.replica&&row.replica!==row.preferred?row.preferred+' → '+row.replica:row.preferred;
    return '<tr'+(index===0&&highlight?' aria-current="step"':'')+'>'
      + '<td><span>t = '+row.at+'</span></td><td>'+pick+'</td><td><strong data-rr-result="'+row.status+'">'
      + (row.status==='read'?version(row.version):statuses[row.status])+'</strong></td></tr>';
  }).join('');
}

export function mountReplicaRead(host,{chapterId,session,onSuspend}={}) {
  host.innerHTML=workspace();
  const query=selector=>host.querySelector(selector);
  const policyButtons=Array.from(host.querySelectorAll('[data-rr-policy]'));
  const caseButtons=Array.from(host.querySelectorAll('[data-rr-case]'));
  const form=query('[data-rr-form]');
  const input=query('[data-rr-input]');
  const error=query('[data-rr-error]');
  const edit=query('[data-rr-edit]');
  const graph=query('[data-rr-graph]');
  const commit=query('[data-rr-commit]');
  const time=query('[data-rr-time]');
  const floor=query('[data-rr-floor]');
  const lastWrite=query('[data-rr-last-write]');
  const lastRead=query('[data-rr-last-read]');
  const nodes={X:query('[data-rr-replica=X]'),Y:query('[data-rr-replica=Y]')};
  const rows=query('[data-rr-rows]');
  const observation=query('[data-rr-observation]');
  const compare=query('[data-rr-comp]');
  const compareScope=query('[data-rr-comp-scope]');
  const jumpButtons=Array.from(host.querySelectorAll('[data-rr-jump]'));
  const position=query('[data-playback-position]');
  const replay=query('[data-rr-replay]');
  const code=query('[data-rr-code]');
  const download=query('[data-rr-download]');
  const downloadStatus=query('[data-rr-download-status]');
  const defaultCase=chapterId==='cs-distributed-failure-replay'?'offline':'switch';
  let plan=replicaReadPlan(session?.parameters)??replicaReadPlan({scenario:defaultCase,policy:'session'});
  let comparison, checkpoints, visible=[];
  let step=0;

  function prepare(resetEditor) {
    comparison=Object.keys(replicaReadPolicies).map(policy=>[policy,policy===plan.input.policy
      ? plan : replicaReadTrace({...plan.input,policy})]);
    const first=plan.frames.findIndex(frame=>frame.read);
    const off=plan.frames.findIndex(frame=>frame.event?.kind==='online'&&!frame.event.online);
    const after=plan.frames.findIndex((frame,index)=>off>=0&&index>off&&frame.read);
    const changed=plan.frames.findIndex((frame,index)=>index>first&&frame.read&&frame.read.preferred!==plan.frames[first]?.read.preferred);
    const switched=plan.frames.findIndex((frame,index)=>changed>=0&&index>changed&&frame.read?.preferred===plan.frames[first]?.read.preferred);
    checkpoints={first,switch:switched,offline:after};
    for(const button of caseButtons)button.setAttribute('aria-pressed',String(button.dataset.rrCase===plan.scenario));
    for(const button of policyButtons)button.setAttribute('aria-pressed',String(button.dataset.rrPolicy===plan.input.policy));
    for(const button of jumpButtons)button.hidden=checkpoints[button.dataset.rrJump]<0;
    if(resetEditor) {
      input.value=JSON.stringify({initial:plan.input.initial,events:plan.input.events},null,2);
      error.hidden=true;
      input.removeAttribute('aria-invalid');
    }
    code.href=replicaReadCodingHref(configFor(plan));
  }

  function render(frameIndex) {
    step=frameIndex;
    const frame=plan.frames[step];
    time.textContent='t = '+frame.at;
    const min=frame.read ? frame.read.required : replicaReadFloor(plan.input.policy,frame.lastWrite,frame.lastRead);
    floor.textContent=min===null?'无':version(min);
    lastWrite.textContent=version(frame.lastWrite);
    lastRead.textContent=version(frame.lastRead);
    commit.textContent=version(frame.committed);
    graph.dataset.rrActive=frame.read?.replica??(frame.event?.kind==='apply'?frame.event.replica:'');
    for(const [id,element] of Object.entries(nodes)) {
      const current=frame.replicas[id];
      const state=!current.online?'offline':current.applied<frame.committed?'behind':'caught-up';
      graph.dataset['rrLane'+id]=state;
      element.dataset.rrState=state;
      element.querySelector('[data-rr-state]').textContent=current.online?'已应用':'离线 · 已应用';
      element.querySelector('[data-rr-applied]').textContent=version(current.applied);
    }
    visible=plan.frames.slice(0,step+1).flatMap(entry=>entry.read?[entry.read]:[]);
    rows.innerHTML=logRows(visible,Boolean(frame.read));
    observation.textContent=explain(frame);
    observation.dataset.rrStatus=frame.read?.status??'event';
    observation.dataset.rrRegression=String(frame.read?.status==='read'&&frame.read.version<frame.lastRead);
    replay.href='#/experiments/replicaRead/replay/'+encodeReplicaReadConfig(configFor(plan))+'/'+step;
    compareScope.textContent='截至第 '+(step+1)+' 帧';
    compare.innerHTML=comparison.map(([policy,trace])=>'<tr data-rr-compare="'+policy+'"'+(policy===plan.input.policy?' aria-current="true"':'')+'>'
      + '<th scope="row">'+esc(replicaReadPolicies[policy])+'</th>'
      + counters.map(([key])=>'<td data-rr-metric="'+key+'">'+trace.frames[step].summary[key]+'</td>').join('')
      + '</tr>').join('');
    download.disabled=visible.length===0;
    downloadStatus.textContent='';
  }

  prepare(true);
  const player=bindPlayback(query('.rr-map'),{
    getMax:()=>plan.frames.length-1, interval:900, initialStep:session?.step, onFrame:render,
    onState:state=>{position.textContent='第 '+(state.step+1)+' / '+plan.frames.length+' 帧';},
  });
  function change(next,nextStep,resetEditor) {
    plan=next;
    prepare(resetEditor);
    player.seek(nextStep);
  }

  function applyInput(event) {
    event.preventDefault();
    let raw;
    try {
      raw=JSON.parse(input.value);
    } catch {
      raw=null;
    }
    const spec={scenario:'custom',policy:plan.input.policy,initial:raw?.initial,events:raw?.events};
    const next=replicaReadPlan(spec);
    if(!next) {
      error.textContent='未应用日志。请核对 JSON、事件的时间顺序、在线状态和已提交版本。最多输入 24 条事件。';
      error.hidden=false;
      input.setAttribute('aria-invalid','true');
      input.focus();
      return;
    }
    change(next,0,true);
    edit.open=false;
    edit.querySelector('summary').focus();
  }

  function handleClick(event) {
    const scenario=event.target.closest('[data-rr-case]')?.dataset.rrCase;
    if(scenario)change(replicaReadPlan({scenario,policy:plan.input.policy}),0,true);
    const policy=event.target.closest('[data-rr-policy]')?.dataset.rrPolicy;
    if(policy&&policy!==plan.input.policy)change(replicaReadPlan({...configFor(plan),policy}),step,false);
    const jump=event.target.closest('[data-rr-jump]')?.dataset.rrJump;
    if(jump&&checkpoints[jump]>=0)player.seek(checkpoints[jump]);
    if(event.target.closest('[data-rr-download]')&&visible.length) {
      const lines=visible.map(row=>[row.at,row.preferred,row.status,row.replica??'',row.version??'',row.required??''].join(','));
      const csv='time,preferred,status,replica,version,required\n'+lines.join('\n')+'\n';
      const saved=downloadText('replica-reads-'+plan.input.policy+'.csv',csv,'text/csv;charset=utf-8');
      downloadStatus.textContent=saved?'已导出 '+visible.length+' 次读取。':'下载未完成，请重试。';
    }
  }
  form.addEventListener('submit',applyInput);
  host.addEventListener('click',handleClick);
  return ()=>{
    onSuspend?.({parameters:configFor(plan),step});
    form.removeEventListener('submit',applyInput);
    host.removeEventListener('click',handleClick);
    player.dispose();
  };
}
