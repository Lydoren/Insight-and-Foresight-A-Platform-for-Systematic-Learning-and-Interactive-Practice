import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { dnsCacheCodingHref } from '../tools/coding-lab-bridge.js';
import { dnsCacheCases, dnsCacheDomain, dnsCachePlan, encodeDnsCacheConfig } from '../tools/dns-cache.js';
import { bindPlayback } from './playback.js';

export const dnsCacheDefinition = {
  label:'DNS 缓存回放台',
  subject:'cs',
  intro:'观察权威地址切换和两份独立缓存，对照同一域名在不同时间返回的新旧地址。',
};

const sources = {cache:'缓存命中',authority:'权威查询'};
const fields = [
  ['oldTtl','旧 TTL',0,600],
  ['cutoverAt','切换时刻',121,900],
  ['newTtl','新 TTL',0,600],
];

export function dnsCachePage(back, related) {
  return '<div class="page dns-page" data-lab="dnsCache">'
    + '<header class="dns-hero"><div><nav aria-label="实验位置">'
    + link('#/computer-visual/catalogue/systems','‹ 系统与硬件','text-link') + back
    + '</nav><h1><span>DNS</span> 缓存回放台</h1><p>同一域名，为什么会返回新旧两个地址？</p></div>'
    + '<img src="assets/dns-cache-observatory.webp" width="411" height="271" alt="" decoding="async"></header>'
    + '<section aria-label="DNS 缓存实验"><div id="simulation-host"></div></section>'
    + related + '</div>';
}

export function dnsCacheThumbnail() {
  return '<div class="dns-thumbnail" role="img" aria-label="权威记录与两份独立缓存">'
    + '<span></span><span></span><span></span></div>';
}

function fibreMap() {
  return '<svg class="dns-fibres" viewBox="0 0 390 78" preserveAspectRatio="none" aria-hidden="true">'
    + '<path class="dns-fibre-a" d="M170 0V15C170 53 95 34 95 78"/>'
    + '<path class="dns-fibre-b" d="M220 0V15C220 53 295 34 295 78"/>'
    + '</svg>';
}

function graph() {
  const labels='<code data-dns-address></code><span class="dns-ttl-line"><span data-dns-version></span><span data-dns-ttl></span></span>';
  return '<div class="dns-diagram" data-dns-graph><div class="dns-authority" data-dns-authority>'
    + '<strong>'+icon('data')+'权威记录</strong>'+labels+'</div>'
    + fibreMap() + '<div class="dns-resolvers">'
    + ['A','B'].map(id=>'<article class="dns-resolver" data-dns-resolver="'+id+'">'
      + '<strong>'+icon('layers')+'解析器 '+id+'</strong>'+labels+'</article>').join('')
    + '</div></div>';
}

function playback() {
  return '<div class="dns-player" role="group" aria-label="缓存回放控制">'
    + '<button type="button" data-playback="previous">上一步</button><button type="button" data-playback="play" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next">下一步</button><output data-playback-position></output>'
    + '<label><span class="sr-only">回放进度</span><input type="range" data-playback-range min="0" value="0" step="1"></label></div>';
}

function workspace() {
  return '<div class="dns-workspace" data-dns-workspace>'
    + '<div class="dns-settings"><div class="dns-cases" role="group" aria-label="缓存情境">'
    + Object.entries(dnsCacheCases).map(([id,{label}])=>'<button type="button" data-dns-case="'+id+'" aria-pressed="false">'+esc(label)+'</button>').join('')
    + '</div><form data-dns-form novalidate>'
    + fields.map(([name,label,min,max])=>'<label><span>'+label+'</span><span class="dns-input">'
      + '<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="1"><span>秒</span></span></label>').join('')
    + '<button type="submit">'+icon('settings')+'应用参数</button>'
    + '<p data-dns-error role="alert" hidden></p></form></div>'
    + '<div class="dns-panels">'
    + '<section class="dns-panel dns-map"><header><h2>'+icon('graph')+'双缓存图</h2><span data-dns-time></span></header>'
    + graph()+playback()+'<div class="dns-reading"><p data-dns-observation role="status"></p><p data-dns-window></p>'
    + '<nav data-dns-jumps aria-label="关键事件"><button type="button" data-dns-jump="cutover">权威切换</button>'
    + '<button type="button" data-dns-jump="A">A 首次取新</button><button type="button" data-dns-jump="B">B 首次取新</button>'
    + '<a data-dns-replay>当前帧链接</a></nav></div></section>'
    + '<section class="dns-panel dns-log"><header><h2>'+icon('notes')+'查询记录</h2><code>'+dnsCacheDomain+'</code></header>'
    + '<div class="dns-log-scroll" data-dns-log-scroll><table><caption class="sr-only">已回放的 DNS 查询</caption>'
    + '<thead><tr><th scope="col">时间</th><th scope="col">解析器</th><th scope="col">返回地址</th>'
    + '<th scope="col">来源</th></tr></thead><tbody data-dns-answers></tbody></table></div>'
    + '<div class="dns-actions"><a data-dns-code>'+icon('code')+'写代码核对</a>'
    + '<button type="button" data-dns-download>'+icon('download')+'下载查询记录</button></div>'
    + '<p data-dns-download-status role="status"></p></section></div>'
    + '<p class="dns-note">此实验回放一个可用权威服务发布的 A 记录。两份缓存独立，页面只计算预设事件。</p></div>';
}

function sourceText(frame, cutoverAt) {
  if(!frame.event)return '权威记录已就绪，两台解析器还没有缓存。';
  if(!frame.answer)return frame.at===cutoverAt
    ? '权威改发新地址。解析器仍按原到期时间使用已有缓存。'
    : '权威仍发布旧地址，把后续应答的 TTL 设为 '+frame.authority.ttl+' 秒。已取得记录的到期时间保持原值。';
  const {resolver,address,source,ttl}=frame.answer;
  if(source==='cache')return '解析器 '+resolver+' 命中 '+address+'，剩余 '+ttl+' 秒。命中不会续期。';
  if(ttl===0)return '解析器 '+resolver+' 向权威取得 '+address+'。TTL 为零，只用于这次查询。';
  return '解析器 '+resolver+(frame.expired?' 的缓存到期，':' 没有可用缓存，')+'向权威取得 '+address+'，TTL 为 '+ttl+' 秒。';
}

function updateNode(node, address, ttl, state) {
  node.dataset.dnsState=state;
  node.querySelector('[data-dns-address]').textContent=address;
  node.querySelector('[data-dns-ttl]').textContent=ttl;
  node.querySelector('[data-dns-version]').textContent=state==='old'?'旧地址':state==='new'?'新地址':'';
}

function answerRows(answers, focused, oldAddress) {
  if(!answers.length)return '<tr><td colspan="4" class="dns-empty">播放或前进一步查看首次查询。</td></tr>';
  return answers.map(({at,resolver,address,source,ttl},index)=>'<tr'+(focused&&index===answers.length-1?' aria-current="step"':'')+'>'
    + '<td>'+at+' 秒</td><td>'+resolver+'</td><td><code class="'+(address===oldAddress?'dns-old':'dns-new')+'">'+esc(address)+'</code></td>'
    + '<td><span class="dns-source" data-dns-source="'+source+'" aria-label="'+sources[source]+'，剩余 TTL '+ttl+' 秒">'
    + sources[source]+'</span></td></tr>').join('');
}

export function mountDnsCache(host, {chapterId,session,onSuspend} = {}) {
  host.innerHTML=workspace();
  const query = selector=>host.querySelector(selector);
  const form=query('[data-dns-form]');
  const buttons=Array.from(host.querySelectorAll('[data-dns-case]'));
  const error=query('[data-dns-error]');
  const diagram=query('[data-dns-graph]');
  const authority=query('[data-dns-authority]');
  const resolvers={A:query('[data-dns-resolver="A"]'),B:query('[data-dns-resolver="B"]')};
  const time=query('[data-dns-time]');
  const rows=query('[data-dns-answers]');
  const log=query('[data-dns-log-scroll]');
  const position=query('[data-playback-position]');
  const code=query('[data-dns-code]');
  const download=query('[data-dns-download]');
  const downloadStatus=query('[data-dns-download-status]');
  const observation=query('[data-dns-observation]');
  const windowMessage=query('[data-dns-window]');
  const replay=query('[data-dns-replay]');
  const jumps=Array.from(host.querySelectorAll('[data-dns-jump]'));
  const firstCase=chapterId==='network-dns-cutover'?'early':'late';
  let plan=dnsCachePlan(session?.parameters)??dnsCachePlan(dnsCacheCases[firstCase].config);
  let step=0;
  let observed=[];
  let markers=getMarkers(plan);

  function getMarkers(current) {
    const newAddress=current.input.events.findLast(event=>event.kind==='publish').address;
    return {
      cutover:current.frames.findIndex(frame=>frame.event?.kind==='publish'&&frame.authority.address===newAddress),
      A:current.frames.findIndex(frame=>frame.answer?.resolver==='A'&&frame.answer.address===newAddress),
      B:current.frames.findIndex(frame=>frame.answer?.resolver==='B'&&frame.answer.address===newAddress),
    };
  }

  function render(frameIndex) {
    step=frameIndex;
    const frame=plan.frames[step];
    const {at,caches,answer}=frame;
    const oldAddress=plan.input.initial.address;
    const title=frame.authority.address;
    time.textContent='t = '+at+' 秒';
    diagram.dataset.dnsActive=answer?.source==='authority'?answer.resolver:'';
    updateNode(authority,title,'TTL '+frame.authority.ttl+' 秒',title===oldAddress?'old':'new');
    for(const [id,node] of Object.entries(resolvers)) {
      const entry=caches[id];
      const expired=entry!==null&&entry.expiresAt<=at;
      const state=!entry?'empty':expired?'expired':entry.address===oldAddress?'old':'new';
      const emptyMessage=answer?.resolver===id?'TTL 为 0':'等待查询';
      updateNode(node,entry?.address??'无缓存',!entry?emptyMessage:expired?'已到期'
        :'TTL '+(entry.expiresAt-at)+' 秒',state);
      node.dataset.dnsAnswer=String(answer?.resolver===id);
      diagram.dataset['dnsLane'+id]=answer?.resolver===id && answer.source==='authority'
        ? (answer.address===oldAddress?'old':'new') : state;
    }
    observed=plan.frames.slice(0,step+1).flatMap(item=>item.answer?[item.answer]:[]);
    rows.innerHTML=answerRows(observed,Boolean(answer),oldAddress);
    log.scrollTop=log.scrollHeight;
    download.disabled=observed.length===0;
    downloadStatus.textContent='';
    observation.textContent=sourceText(frame,plan.config.cutoverAt);
    windowMessage.textContent=step<markers.cutover?'先比较两台解析器分别在哪一秒取得旧地址。'
      :'本次模拟里，切换时已有的旧缓存最晚在第 '+plan.overlapUntil+' 秒到期。';
    replay.href='#/experiments/dnsCache/replay/'+encodeDnsCacheConfig(plan.config)+'/'+step;
    for(const jump of jumps)jump.disabled=markers[jump.dataset.dnsJump]<0;
  }

  function updateControls() {
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.dnsCase===plan.config.scenario));
    for(const [name] of fields) {
      const input=form.elements.namedItem(name);
      input.value=plan.config[name];
      input.removeAttribute('aria-invalid');
    }
    error.hidden=true;
    code.href=dnsCacheCodingHref(plan.config);
  }

  const player=bindPlayback(query('.dns-map'),{
    getMax:()=>plan.frames.length-1,onFrame:render,interval:900,initialStep:session?.step,
    onState:state=>{position.textContent='第 '+(state.step+1)+' / '+plan.frames.length+' 帧';},
  });
  updateControls();

  function apply(next) {
    plan=next;
    markers=getMarkers(next);
    updateControls();
    player.seek(0);
  }

  function applyFields(event) {
    event.preventDefault();
    const config={scenario:plan.config.scenario};
    for(const [name] of fields)form.elements.namedItem(name).removeAttribute('aria-invalid');
    for(const [name,label,min,max] of fields) {
      const field=form.elements.namedItem(name);
      const value=field.valueAsNumber;
      if(!Number.isInteger(value)||value<min||value>max) {
        error.textContent=label+'需为 '+min+' 到 '+max+' 秒的整数。';
        error.hidden=false;
        field.setAttribute('aria-invalid','true');
        field.focus();
        return;
      }
      config[name]=value;
    }
    apply(dnsCachePlan(config));
  }

  function handleClick(event) {
    const scenario=event.target.closest('[data-dns-case]')?.dataset.dnsCase;
    if(scenario)apply(dnsCachePlan(dnsCacheCases[scenario].config));
    const jump=event.target.closest('[data-dns-jump]')?.dataset.dnsJump;
    if(jump&&markers[jump]>=0)player.seek(markers[jump]);
    if(event.target.closest('[data-dns-download]')&&observed.length) {
      const lines=observed.map(({at,resolver,address,source,ttl})=>[at,resolver,address,source,ttl].join(','));
      const contents='time_s,resolver,address,source,remaining_ttl_s\n'+lines.join('\n')+'\n';
      const saved=downloadText('dns-'+encodeDnsCacheConfig(plan.config)+'.csv',contents,'text/csv;charset=utf-8');
      downloadStatus.textContent=saved?'已下载 '+observed.length+' 条查询记录。':'下载未完成，请重试。';
    }
  }

  host.addEventListener('click',handleClick);
  form.addEventListener('submit',applyFields);
  return ()=>{
    onSuspend?.({parameters:plan.config,step});
    host.removeEventListener('click',handleClick);
    form.removeEventListener('submit',applyFields);
    player.dispose();
  };
}
