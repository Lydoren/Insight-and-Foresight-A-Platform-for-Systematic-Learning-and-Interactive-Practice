import { esc,icon,link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { bindPlayback } from './playback.js';
import {
  comparePacketRoutes,formatPacketEditor,isDocumentPacketAddress,packetEdgeKey,packetLinks,packetPreset,packetPresets,
  packetRouteCodingHref,packetRouteEvidence,packetRouteReplayHref,packetRouters,parsePacketEditor,tracePacketRoute,validatePacketConfig,
} from './packet-route.js';

export const packetRouteDefinition={
  label:'报文逐跳追踪',subject:'cs',
  intro:'在离线合成拓扑上核对每台路由器的最长前缀、实际出口和 TTL。',
};
const names={ready:'待追踪',forward:'发往下一跳',delivered:'直连到达', 'link-down':'链路断开','no-route':'无匹配路由','ttl-expired':'TTL 耗尽'};
const positions={R1:[65,129],R2:[218,58],R4:[218,202],R3:[384,129],host:[523,129]};
const project='#/computer-studio/project/topology';

export function packetRoutePage(back='',related='') {
  const series=back.includes('data-series-return')?'':link('#/computer-visual/series/systems',icon('cube')+'系统实验','text-link');
  return '<article class="page pr-page" data-lab="packetRoute"><header class="pr-hero"><div class="pr-hero-copy">'
    + '<h1>报文逐跳追踪</h1><p>沿路由表追踪报文，核对出口与 TTL。</p></div>'
    + '<picture><source media="(max-width:760px)" srcset="assets/packet-route-shiji-mobile.webp">'
    + '<img src="assets/packet-route-shiji.webp" width="821" height="221" alt="" fetchpriority="high"></picture></header>'
    + '<nav class="pr-breadcrumb" aria-label="实验位置">'+series+back+'</nav><div id="simulation-host"></div>'+related+'</article>';
}

export function packetRouteThumbnail() {
  return '<img src="assets/packet-route-shiji-mobile.webp" width="130" height="54" alt="" loading="lazy">';
}

function workbench() {
  return '<div class="pr-workbench"><section class="pr-setup" aria-label="离线拓扑与报文">'
    + '<div class="pr-presets" role="group" aria-label="路径场景">'
    + packetPresets.map(({id,label})=>'<button type="button" data-packet-preset="'+id+'" aria-pressed="false">'+label+'</button>').join('')
    + '</div><dl class="pr-packet"><div><dt>目的地址</dt><dd data-packet-destination></dd></div>'
    + '<div><dt>当前 TTL</dt><dd data-packet-ttl></dd></div></dl>'
    + '<details class="pr-editor"><summary>'+icon('settings')+'编辑拓扑</summary><form data-packet-editor>'
    + '<div class="pr-fields"><label>起点<select name="start">'+packetRouters.map(id=>'<option>'+id+'</option>').join('')+'</select></label>'
    + '<label>目的地址<input name="destination" type="text" inputmode="decimal" maxlength="15" autocomplete="off" spellcheck="false" required></label>'
    + '<label>初始 TTL<input name="ttl" type="number" min="1" max="32" step="1" inputmode="numeric" required></label></div>'
    + '<p>目的地址须在 192.0.2.0/24、198.51.100.0/24 或 203.0.113.0/24 内。实验在页面中模拟转发。</p>'
    + '<fieldset><legend>启用链路</legend>'
    + packetLinks.map(([a,b])=>'<label><input type="checkbox" name="link" value="'+packetEdgeKey(a,b)+'"> '+a+' ↔ '+b+'</label>').join('')
    + '</fieldset><label for="pr-routes">各台路由器的有序转发表</label>'
    + '<textarea id="pr-routes" name="routes" rows="6" spellcheck="false" maxlength="1350" aria-describedby="pr-routes-help"></textarea>'
    + '<p id="pr-routes-help">例如 <code>R1 198.51.100.0/25 R2</code>。用 <code>direct</code> 指向所连网段中的目标。</p>'
    + '<p data-packet-error role="status"></p><button type="submit" class="pr-primary">应用拓扑</button></form></details></section>'
    + '<div class="pr-layout"><section class="pr-topology" aria-labelledby="pr-topology-title">'
    + '<header><h2 id="pr-topology-title">'+icon('layers')+'合成拓扑</h2>'
    + '<div class="pr-legend"><span data-pr-legend="active">已选或已走</span><span data-pr-legend="idle">其他链路</span><span data-pr-legend="down">不可用</span></div></header>'
    + '<div class="pr-map" data-packet-map></div><p data-packet-current></p></section>'
    + '<div class="pr-transport" role="group" aria-label="逐跳播放">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="next">下一步</button>'
    + '<button type="button" class="pr-primary" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<label for="pr-progress"><span>步骤 <output data-playback-position></output></span>'
    + '<input id="pr-progress" data-playback-range type="range" min="0" value="0"></label></div>'
    + '<section class="pr-routes" aria-labelledby="pr-routes-title"><header><h2 id="pr-routes-title">'+icon('file')+'本跳路由表</h2>'
    + '<strong data-packet-router></strong></header><p data-packet-selection></p>'
    + '<table><thead><tr><th scope="col">目的前缀</th><th scope="col">下一跳</th><th scope="col">匹配</th></tr></thead><tbody data-packet-routes></tbody></table>'
    + '<p>同长前缀按表中次序选第一项。</p></section></div>'
    + '<section class="pr-trace" aria-labelledby="pr-trace-title"><header><h2 id="pr-trace-title">逐跳记录</h2>'
    + '<strong data-packet-status></strong><button type="button" data-packet-final>查看最终结果</button></header>'
    + '<p>经过 <strong data-packet-path></strong></p><ol data-packet-history aria-label="已观察的路由器"></ol></section>'
    + '<nav class="pr-links" aria-label="复现与编程练习"><a class="pr-primary" data-packet-code>'+icon('code')+'用代码核对拓扑</a>'
    + '<a data-packet-replay>打开当前帧</a><button type="button" data-packet-export>'+icon('download')+'导出逐跳记录</button>'
    + link(project,'打开拓扑实作','text-link')+'</nav><p data-packet-export-status role="status"></p></div>';
}

function viaLabel(next) { return next==='direct'?'目标主机':next??'—'; }

function currentText(frame) {
  const {router,via,status,ttlBefore,ttlAfter}=frame;
  if(status==='ready') return '报文在 '+router+' 等待。本表先比较候选，下一步执行转发判断。';
  if(status==='no-route') return router+' 的路由表没有匹配项，TTL 保持 '+ttlBefore+'。';
  if(status==='link-down') return router+' 选中 '+via+'，该链路不可用，TTL 保持 '+ttlBefore+'。';
  if(status==='ttl-expired') return router+' 找到可用出口，TTL 减到 0，报文在本跳停止。';
  return router+(status==='forward'?' 发往 '+via:' 直连转发到目标主机')+'，TTL '+ttlBefore+' → '+ttlAfter+'。';
}

function edgeLine([a,b],tone,enabled) {
  const [x1,y1]=positions[a], [x2,y2]=positions[b];
  const centerX=(x1+x2)/2,centerY=(y1+y2)/2;
  return '<g data-packet-edge="'+esc(packetEdgeKey(a,b))+'" data-packet-edge-tone="'+tone+'">'
    + '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>'
    + (enabled?'':'<path d="M'+(centerX-6)+' '+(centerY-6)+'l12 12m0 -12l-12 12"/>')+'</g>';
}

function mapMarkup(config,frame,motion) {
  const available=new Set(config.links.map(link=>packetEdgeKey(...link)));
  const used=new Set(frame.path.slice(1).map((router,i)=>packetEdgeKey(frame.path[i],router)));
  const planned=frame.via==='direct'?'host':frame.via;
  const activeEdge=planned&&positions[planned]?packetEdgeKey(frame.router,planned):null;
  const directRouters=packetRouters.filter(router=>comparePacketRoutes(config.routes[router],config.destination).winner?.next==='direct');
  const physical=[...packetLinks,...directRouters.map(id=>[id,'host'])];
  const existing=new Set(physical.map(link=>packetEdgeKey(...link)));
  if(activeEdge&&!existing.has(activeEdge)) physical.push([frame.router,planned]);
  const wires=physical.map(([a,b])=>{
    const key=packetEdgeKey(a,b);
    const enabled=b==='host'||available.has(key);
    const tone=!enabled?'down':activeEdge===key&&['forward','delivered'].includes(frame.status)?'active':used.has(key)?'done':'idle';
    return edgeLine([a,b],tone,enabled);
  }).join('');
  const devices=packetRouters.map(id=>{
    const [x,y]=positions[id],current=id===frame.router;
    return '<g data-packet-device="'+id+'"'+(current?' data-packet-current-node':'')+' transform="translate('+x+' '+y+')">'
      + '<path class="pr-device-body" d="M-27 -9v17a27 12 0 0 0 54 0V-9z"/><ellipse cx="0" cy="-9" rx="27" ry="12"/>'
      + '<path class="pr-device-arrows" d="M-15 -9h10m-7 -3 3 3-3 3m18 -3h10m-3 -3-3 3 3 3M-4 -14h8m-2 -2 2 2-2 2m-4 5h8m-6 -2-2 2 2 2"/>'
      + '<text y="43">'+id+'</text></g>';
  }).join('');
  const [hx,hy]=positions.host;
  const host='<g class="pr-host"'+(frame.status==='delivered'?' data-packet-arrived':'')+' transform="translate('+hx+' '+hy+')">'
    + '<rect x="-24" y="-22" width="48" height="41" rx="8"/><path d="M-17 -9H16M-17 1H16M-17 10H16"/><text y="44">目标</text></g>';
  const exit=activeEdge&&['forward','delivered'].includes(frame.status)?positions[planned]:null;
  const source=positions[frame.router];
  const packet=exit?'<circle class="pr-envelope" data-packet-pulse cx="'+(motion?source[0]:(source[0]+exit[0])/2)
    + '" cy="'+(motion?source[1]:(source[1]+exit[1])/2)+'" r="6"/>':'';
  const markup='<svg viewBox="0 0 580 255" role="img" aria-label="触及 '+frame.path.join('、')+'，当前 '+frame.router
    +'，TTL '+frame.ttlAfter+'，'+names[frame.status]+'">'+wires+devices+host+packet+'</svg>';
  return {markup,offset:exit?[exit[0]-source[0],exit[1]-source[1]]:null};
}

function routeRows(frame) {
  if(!frame.candidates.length) return '<tr><td colspan="3">当前路由器没有配置表项。</td></tr>';
  return frame.candidates.map(row=>{
    const kind=frame.winner?.index===row.index?'winner':row.match?'matched':'outside';
    return '<tr data-packet-candidate="'+kind+'"><th scope="row"><code>'+esc(row.prefix)+'</code></th><td>'+esc(viaLabel(row.next))
      +'</td><td>'+(kind==='winner'?'入选 /'+row.bits:kind==='matched'?'命中':'不覆盖')+'</td></tr>';
  }).join('');
}

export function mountPacketRoute(host,{session,onSuspend}={}) {
  const restored=validatePacketConfig(session?.parameters?.config);
  let config=restored??packetPreset('normal'),trace=tracePacketRoute(config);
  let chosenPreset=restored?'':'normal',current=trace.frames[0];
  host.innerHTML=workbench();
  const root=host.firstElementChild;
  const q=selector=>root.querySelector(selector);
  const map=q('[data-packet-map]'),editor=q('[data-packet-editor]');
  const error=q('[data-packet-error]');
  const view=root.ownerDocument.defaultView;
  const signals=new AbortController(),options={signal:signals.signal};

  function prepareEditor() {
    editor.elements.start.value=config.start;
    editor.elements.destination.value=config.destination;
    editor.elements.ttl.value=String(config.ttl);
    editor.elements.routes.value=formatPacketEditor(config.routes);
    const edges=new Set(config.links.map(link=>packetEdgeKey(...link)));
    for(const input of editor.querySelectorAll('input[name="link"]')) input.checked=edges.has(input.value);
    for(const button of root.querySelectorAll('[data-packet-preset]')) button.setAttribute('aria-pressed',String(button.dataset.packetPreset===chosenPreset));
    error.textContent='';
  }

  function paint(step) {
    const previous=current;
    current=trace.frames[step];
    const {ttlAfter,router,winner,status,path}=current;
    const motion=Math.abs(previous.step-step)===1&&!view.matchMedia('(prefers-reduced-motion: reduce)').matches
      &&!root.ownerDocument.body.classList.contains('reduce-motion');
    const {markup,offset}=mapMarkup(config,current,motion);
    map.innerHTML=markup;
    const dot=map.querySelector('[data-packet-pulse]');
    if(motion&&dot&&offset) dot.animate(
      [{transform:'translate(0px,0px)'},{transform:'translate('+offset[0]+'px,'+offset[1]+'px)'}],
      {duration:650,easing:'cubic-bezier(.2,.68,.26,1)',fill:'forwards'});
    root.dataset.packetStep=String(step);
    q('[data-packet-destination]').textContent=config.destination;
    q('[data-packet-ttl]').textContent=String(ttlAfter);
    q('[data-packet-router]').textContent=router;
    q('[data-packet-current]').textContent=currentText(current);
    q('[data-packet-routes]').innerHTML=routeRows(current);
    q('[data-packet-selection]').textContent=winner?'匹配前缀 '+winner.prefix+'，出口 '+viaLabel(winner.next)+'。'
      :'目的地址未命中任何前缀。';
    q('[data-packet-path]').textContent=path.join(' → ');
    const badge=q('[data-packet-status]');
    badge.dataset.packetStatus=status;
    badge.textContent=names[status];
    q('[data-packet-history]').innerHTML=trace.frames.slice(1,step+1).map(frame=>
      '<li><button type="button" data-packet-hop="'+frame.step+'" aria-current="'+(frame.step===step?'step':'false')+'"><strong>'
      +'第 '+frame.step+' 跳 '+frame.router+'</strong><span>TTL '+frame.ttlBefore+' → '+frame.ttlAfter+'</span><span>'
      +esc(frame.winner?.prefix??'无前缀')+' · '+names[frame.status]+'</span></button></li>').join('');
    q('[data-packet-final]').disabled=step===trace.frames.length-1;
    q('[data-packet-replay]').href=packetRouteReplayHref(config,step);
    q('[data-packet-code]').href=packetRouteCodingHref(config,step);
    q('[data-packet-export-status]').textContent='';
  }

  prepareEditor();
  const playback=bindPlayback(root,{getMax:()=>trace.frames.length-1,initialStep:restored?session.step??0:0,interval:1100,onFrame:paint});

  function apply(next,preset) {
    config=next;
    trace=tracePacketRoute(config);
    current=trace.frames[0];
    chosenPreset=preset;
    prepareEditor();
    playback.seek(0);
  }

  editor.addEventListener('submit',event=>{
    event.preventDefault();
    const fields=editor.elements;
    if(!isDocumentPacketAddress(fields.destination.value.trim())) {
      error.textContent='请输入三个文档网段之一的目的地址。';
      fields.destination.focus();
      return;
    }
    const parsed=parsePacketEditor(fields.routes.value);
    if(parsed.error) {
      error.textContent=parsed.error;
      fields.routes.focus();
      return;
    }
    const edges=new Set([...editor.querySelectorAll('input[name="link"]:checked')].map(input=>input.value));
    const next=validatePacketConfig({start:fields.start.value,destination:fields.destination.value.trim(),
      ttl:fields.ttl.valueAsNumber,routes:parsed.routes,links:packetLinks.filter(link=>edges.has(packetEdgeKey(...link)))});
    if(next) apply(next,'');
    else error.textContent='请检查起点、TTL 与合成链路。';
  },options);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    if(button.dataset.packetPreset) apply(packetPreset(button.dataset.packetPreset),button.dataset.packetPreset);
    else if(button.dataset.packetHop!==undefined) {
      const target=button.dataset.packetHop, focused=view.document.activeElement===button;
      playback.seek(Number(target));
      if(focused) q('[data-packet-hop="'+target+'"]').focus({preventScroll:true});
    } else if(button.hasAttribute('data-packet-final')) playback.seek(trace.frames.length-1);
    else if(button.hasAttribute('data-packet-export')) {
      const evidence=packetRouteEvidence(config,current.step);
      const ok=downloadText('报文逐跳记录.json',JSON.stringify(evidence,null,2)+'\n','application/json');
      q('[data-packet-export-status]').textContent=ok?'已导出合成拓扑、逐跳读数和回放链接。':'下载未完成，请重试。';
    }
  },options);
  return ()=>{
    onSuspend?.({parameters:{config},step:playback.state().step});
    playback.dispose();
    signals.abort();
    root.remove();
  };
}
