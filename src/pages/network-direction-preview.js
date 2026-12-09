import { esc, icon, link } from '../components/ui.js';
import { bindPlayback, playbackMarkup } from '../labs/playback.js';
import { switchOutcomeLabels, switchPorts } from '../labs/switch-learning.js';
import { networkDefaultSettings, networkPreviewModel, networkPreviewModes, packetRouteLab, topologyPath, topologyProject } from '../tools/network-direction-preview.js';

const retryLabels={send:'发送',lost:'丢失',retry:'重传',ack:'收到确认'};
const numbers=values=>values.map(value=>[value,value]);
const dataRows=entries=>entries.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('');
const preset=(key,label,choices,value)=>'<label>'+label+'<select data-network-setting="'+key+'">'+choices.map(([id,name])=>
  '<option value="'+id+'"'+(id===value?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';

export function networkDirectionPreview() {
  return '<section class="network-preview" data-network-preview aria-label="计算机网络工作台">'
    +'<nav class="network-modes" aria-label="选择演示过程">'+networkPreviewModes.map(({id,label})=>
      '<button type="button" data-network-mode="'+id+'" aria-controls="network-instrument" aria-pressed="'+(id==='route')+'">'
      +'<img src="assets/network-direction-'+id+'.webp" alt="" width="220" height="137"><span>'+label+'</span></button>').join('')
    +'</nav><div class="network-board" id="network-instrument"><div class="network-visual">'
    +'<h2 data-network-title></h2><div class="network-diagram" data-network-diagram></div>'
    +playbackMarkup('network-direction',{extraSettings:''})+'</div>'
    +'<section class="network-inspector" aria-labelledby="network-inspector-title"><h2 id="network-inspector-title"></h2>'
    +'<div class="network-options" data-network-options></div><dl class="network-measures" data-network-metrics aria-live="polite"></dl>'
    +'<div class="network-actions" data-network-actions></div></section></div>'
    +'<nav class="network-follow" aria-label="逐跳实验与实作">'
    +link(topologyPath,icon('route')+' 学习路径')
    +link(packetRouteLab,icon('flask')+' 报文逐跳实验')
    +link(topologyProject,icon('cube')+' 拓扑验收')
    +'</nav></section>';
}

function networkFlow(label,device,rows) {
  return '<div class="network-flow"><div class="network-origin"><i aria-hidden="true"></i><strong>'+label+'</strong></div>'
    +'<div class="network-device"><i aria-hidden="true">↔</i><strong>'+device+'</strong></div>'+rows+'</div>';
}

function prefixDiagram(model) {
  return networkFlow('192.0.2.'+model.octet,'转发表',
    '<ol class="network-branches" aria-label="候选前缀">'+model.rows.map((entry,index)=>{
      const checked=index<model.checked, chosen=entry===model.match;
      const hit=model.octet>=entry.min&&model.octet<=entry.max;
      return '<li data-prefix-state="'+(chosen?'chosen':checked&&hit?'hit':checked?'miss':'waiting')+'"><code>'+entry.prefix+'</code>'
        +'<span>'+entry.port+(chosen?' ✓':'')+'</span></li>';
    }).join('')+'</ol>');
}

function frameDiagram(model) {
  const label=model.frame ? model.frame.source+' → '+model.frame.destination : '等待入站帧';
  return networkFlow(label,'交换机',
    '<ul class="network-branches" aria-label="交换机端口">'+switchPorts.map(({port,station})=>{
      const incoming=port===model.frame?.ingress;
      const outgoing=model.egress.includes(port);
      return '<li data-prefix-state="'+(outgoing?'chosen':incoming?'hit':'waiting')+'"><strong>端口 '+port+' · '+station+'</strong>'
        +'<span>'+(outgoing?'送出':incoming?'入站':'静默')+'</span></li>';
    }).join('')+'</ul>');
}

function retryDiagram(model) {
  const current=model.shown.at(-1);
  const phase=current?.kind ?? 'waiting';
  return '<div class="network-retry-flow" data-retry-phase="'+phase+'"><strong>发送端</strong>'
    +'<span><i></i>'+(current ? '#'+current.seq+' '+retryLabels[phase] : '等待发送')+'</span><strong>接收端</strong></div>'
    +'<ol class="network-events" aria-label="最近三条传输记录">'+model.shown.slice(-3).map(event=>
      '<li><span>'+event.time+' ms</span><strong>#'+event.seq+' '+retryLabels[event.kind]+'</strong></li>').join('')+'</ol>';
}

function queueDiagram(model) {
  return '<div class="network-queue"><div><strong>轮末队列</strong><span>'+model.queued+' / '+model.capacity+' 包</span></div>'
    +'<ol class="network-slots" aria-label="轮末队列">'+Array.from({length:model.capacity},(_,i)=>
      '<li'+(i<model.queued?' data-filled title="报文 '+model.queue[i]+'"':' aria-hidden="true"')+'></li>').join('')+'</ol></div>'
    +'<ol class="network-rounds" aria-label="最近六轮的尝试发送量">'+model.history.slice(1).slice(-6).map(round=>
      '<li><span style="--network-rate:'+round.attempted+'"'+(round.congested?' data-warning':'')+'></span>'
      +'<strong>'+round.attempted+'</strong><span>第 '+round.round+' 轮</span></li>').join('')+'</ol>';
}

const scenes={
  route:{
    diagram:prefixDiagram,
    measure:model=>[['当前匹配',model.match?.prefix??'等待检查'],[model.step===model.totalSteps?'转发出口':'候选出口',model.port]],
    fields:s=>'<label for="network-octet">目的地址 <output data-network-address>192.0.2.'+s.octet+'</output></label>'
      +'<input id="network-octet" aria-label="目的地址末段" type="range" min="0" max="255" value="'+s.octet+'" data-network-setting="octet">'
      +'<label class="network-toggle"><input type="checkbox" data-network-setting="routes"'+(s.routes==='full'?' checked':'')+'>包含 /26</label>',
  },
  frame:{
    diagram:frameDiagram,
    measure:model=>[['本次动作',switchOutcomeLabels[model.outcome]??'等待入站帧'],
      ['已学地址',model.table.map(entry=>entry.address+' → 端口 '+entry.port).join('；')||'空']],
    fields:s=>preset('traffic','最先发出',[['exchange','A 发给 B'],['reply','B 发给 A']],s.traffic),
  },
  retry:{
    diagram:retryDiagram,
    measure:model=>[['尝试次数',model.attempts],['已确认的序号数',model.received],['累计重传',model.retransmissions]],
    fields:s=>preset('lost','让首发丢失',[[0,'无丢失'],...[1,2,3,4].map(value=>[value,'报文 '+value])],s.lost)
      +preset('timeout','超时阈值（ms）',numbers([200,400,600]),s.timeout),
  },
  queue:{
    diagram:queueDiagram,
    measure:model=>[['轮末队长',model.queued+' 包'],['累计丢弃',model.lostTotal+' 包'],['下轮尝试',model.nextRate+' 包']],
    fields:s=>preset('mode','发送规则',[['feedback','随队列反馈'],['fixed','固定发送量']],s.mode)
      +preset('service','每轮服务（包）',numbers([2,3,4,5,6,7,8]),s.service),
  },
};

export function mountNetworkDirectionPreview(root,options) {
  const preview=root.querySelector('[data-network-preview]');
  if (!preview) return;
  const find=selector=>preview.querySelector(selector);
  const plot=find('[data-network-diagram]');
  const metrics=find('[data-network-metrics]');
  const settings={...networkDefaultSettings};
  let mode=networkPreviewModes[1];
  let model=networkPreviewModel(mode.id,settings);

  function paint(step) {
    const frame=model.at(step);
    const scene=scenes[mode.id];
    plot.innerHTML=scene.diagram(frame);
    metrics.innerHTML=dataRows(scene.measure(frame));
  }

  const playback=bindPlayback(preview,{getMax:()=>model.max,onFrame:paint,interval:950,initialStep:model.initial});

  function show(nextMode) {
    mode=nextMode;
    model=networkPreviewModel(mode.id,settings);
    for (const tab of preview.querySelectorAll('[data-network-mode]')) {
      tab.setAttribute('aria-pressed',String(tab.dataset.networkMode===mode.id));
    }
    find('[data-network-title]').textContent=mode.title;
    find('#network-inspector-title').textContent=mode.check;
    find('[data-network-options]').innerHTML=scenes[mode.id].fields(settings);
    find('[data-network-actions]').innerHTML=link(mode.lesson,icon('book')+' 学原理')
      +link(mode.lab,icon('flask')+' 做实验','network-primary');
    playback.seek(model.initial);
  }

  function update(event) {
    const key=event.target.dataset.networkSetting;
    if (!Object.hasOwn(settings,key)) return;
    const value=typeof settings[key]==='number'?Number(event.target.value):event.target.value;
    settings[key]=key==='routes'?(event.target.checked?'full':'fallback'):value;
    if (key==='octet') find('[data-network-address]').textContent='192.0.2.'+settings.octet;
    const previous=playback.state();
    model=networkPreviewModel(mode.id,settings);
    playback.seek(previous.step===previous.total?model.max:previous.step);
  }

  preview.addEventListener('click',event=>{
    const id=event.target.closest('[data-network-mode]')?.dataset.networkMode;
    const nextMode=networkPreviewModes.find(item=>item.id===id);
    if (nextMode) show(nextMode);
  },options);
  preview.addEventListener('input',update,options);
  options.signal.addEventListener('abort',()=>playback.dispose(),{once:true});
  show(mode);
}
