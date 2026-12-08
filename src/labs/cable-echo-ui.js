import { esc, icon, link } from '../components/ui.js';
import { downloadText } from '../core/download.js';
import { cableEchoCodingHref } from '../tools/coding-lab-bridge.js';
import { cableEchoBounds, cableEchoConstants, cableEchoFrame, cableEchoPlan, cableEchoPresets, encodeCableEchoConfig } from '../tools/cable-echo.js';
import { bindPlayback } from './playback.js';

const route = '#/experiments/cableEcho';
const course = '#/learn/physics-transmission-lines/physics-transmission-lines-sensor-cable-check';
const timingLesson = '#/learn/physics-transmission-lines/physics-transmission-lines-pulse-timing';
const dataProject = '#/computer-studio/project/sensor';
const labels = {resistor:'75 Ω',matched:'50 Ω',open:'开路',short:'短路',weak:'幅值不足'};
const gold = '#ffd077';
const cyan = '#74f6e4';
const number = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:4,useGrouping:false});
const fmt = value => number.format(value === 0 ? 0 : value);
const ns = value => fmt(value)+' ns';
const mv = value => fmt(value)+' mV';
const metres = value => fmt(value/1000)+' m';

export const cableEchoDefinition = {
  label:'电缆回波推演',
  subject:'physics',
  intro:'比较源端回波和远端峰值，按相同激励复测端接。',
};

export function cableEchoPage(back,related) {
  return '<div class="page ce-page" data-lab="cableEcho" data-cable-echo>'
    + '<header class="ce-hero"><div class="ce-hero-copy"><h1>电缆回波推演</h1><p>沿着一段电缆，看脉冲如何返回。</p>'
    + link(course,'‹ 返回传输线课程','ce-return')+'</div>'
    + '<picture class="ce-hero-art"><source media="(max-width: 700px)" srcset="assets/cable-echo-shiji-mobile.webp" width="587" height="263">'
    + '<img src="assets/cable-echo-shiji.webp" width="893" height="268" fetchpriority="high" alt="拾迹拿着同轴电缆插头观察示波器"></picture></header>'
    + '<div id="simulation-host"></div>'+(back?'<nav class="ce-origin" aria-label="原课程">'+back+'</nav>':'')+related+'</div>';
}

export function cableEchoThumbnail() {
  return '<img src="assets/cable-echo-shiji-mobile.webp" width="130" height="59" loading="lazy" alt="">';
}

function field(name,label) {
  const [min,max] = cableEchoBounds[name];
  return '<label>'+label+'<input type="number" name="'+name+'" min="'+min+'" max="'+max+'" step="1" required></label>';
}

function workshop(embedded) {
  const presetButtons = cableEchoPresets.map(({id,label})=>'<button type="button" data-ce-preset="'+id+'" aria-label="'+esc(label)
    +'" aria-pressed="false">'+labels[id]+'</button>').join('');
  return '<section class="ce-bench" aria-label="电缆回波实验台">'
    + '<div class="ce-controls"><h2>端接条件</h2><div class="ce-presets" role="group" aria-label="对照预设">'+presetButtons+'</div>'
    + '<details class="ce-parameters" data-ce-parameters><summary>参数设置</summary><form class="ce-form" novalidate>'
    + '<label>线长（m）<input type="number" name="lengthM" min="3" max="100" step=".001" required></label>'
    + field('speedMmPerNs','线速（mm/ns）')+field('amplitudeMv','入射脉冲（mV）')
    + '<label>端接类型<select name="loadKind"><option value="resistor">电阻</option><option value="open">开路</option><option value="short">短路</option></select></label>'
    + field('loadOhms','端接电阻（Ω）')+field('thresholdMv','远端最低电压（mV）')
    + '<button type="submit" class="ce-action">应用参数</button><p data-ce-error role="alert"></p></form></details></div>'
    + '<div class="ce-board"><section class="ce-wave-panel" aria-labelledby="ce-wave-title"><h2 id="ce-wave-title">源端与远端波形</h2>'
    + '<div class="ce-chart" data-ce-chart><svg role="img" aria-labelledby="ce-chart-label"><title id="ce-chart-label">源端和远端电压共用一个时间轴</title>'
    + '<g data-ce-waveforms></g><g data-ce-cursor></g></svg></div>'
    + '<div class="ce-line" data-ce-line aria-label="电缆中的脉冲位置"><span>源端</span><svg data-ce-motion viewBox="0 0 600 42" preserveAspectRatio="none" aria-hidden="true">'
    + '<path d="M10 21H590" stroke="#fce6b8" stroke-width="2"/><path d="M10 21H590" stroke="#6593a4" stroke-width="8" opacity=".32"/>'
    + '<circle cx="10" cy="21" r="5" fill="#fff4da"/><circle cx="590" cy="21" r="5" fill="#fff4da"/><g data-ce-pulses></g></svg><span>远端</span></div></section>'
    + '<div class="ce-play" role="group" aria-label="回波步进控制"><div class="ce-play-buttons">'
    + '<button type="button" data-playback="previous" aria-label="上一帧"><span class="ce-long">‹ 上一帧</span><span class="ce-short" aria-hidden="true">‹</span></button>'
    + '<button type="button" data-playback="play" class="ce-action" aria-pressed="false">▶ 播放</button>'
    + '<button type="button" data-playback="next" aria-label="下一帧"><span class="ce-long">下一帧 ›</span><span class="ce-short" aria-hidden="true">›</span></button></div>'
    + '<label class="ce-seek"><span>时间 <output data-ce-time></output></span><input type="range" min="0" value="0" step="1" data-playback-range></label>'
    + '<output data-playback-position class="ce-visually-hidden"></output></div>'
    + '<section class="ce-reading" aria-labelledby="ce-reading-title"><h2 id="ce-reading-title">电缆验收</h2>'
    + '<dl class="ce-metrics"><div><dt>源端回波</dt><dd data-ce-echo></dd></div><div><dt>往返时差</dt><dd data-ce-delay></dd></div>'
    + '<div><dt>等效距离</dt><dd data-ce-distance></dd></div></dl><p class="ce-range" data-ce-distance-note></p>'
    + '<dl class="ce-gates"><div data-ce-gate="echo"><dt>回波比例<span>限低于 5%</span></dt><dd data-ce-ratio></dd></div>'
    + '<div data-ce-gate="far"><dt>远端峰值<span data-ce-threshold></span></dt><dd data-ce-far></dd></div></dl>'
    + '<p class="ce-verdict" data-ce-verdict aria-live="polite"></p></section></div>'
    + '<div class="ce-samples"><div class="ce-jumps" role="group" aria-label="定位关键读数">'
    + '<button type="button" data-ce-jump="launch">源端发出</button><button type="button" data-ce-jump="load">远端到达</button>'
    + '<button type="button" data-ce-jump="echo">源端回波</button></div><p data-ce-now></p></div>'
    + '<section class="ce-compare" aria-labelledby="ce-compare-title"><h2 id="ce-compare-title">同一根电缆，改为 50 Ω 端接</h2>'
    + '<p data-ce-config></p><div class="ce-comparison"><article><h3>当前端接</h3><p data-ce-original></p></article>'
    + '<article><h3>匹配端接</h3><p data-ce-matched></p></article></div>'
    + '<div class="ce-followups"><button type="button" class="ce-action" data-ce-match>应用匹配端接</button>'
    + '<a data-ce-code href="#/code/cable-echo-check">写代码核对读数</a>'
    + '<a data-ce-replay href="'+route+'">'+(embedded?'打开完整推演':'复现当前读数')+'</a>'
    + '<button type="button" data-ce-export>导出对照 CSV</button></div><p class="ce-export-status" data-ce-export-status role="status"></p>'
    + '<details class="ce-method"><summary>模型与测量口径</summary><p>本实验用 12 ns 矩形脉冲和 2 ns 采样网格，线路无损，源端匹配。'
    + '在同一次触发下，源端回波走了往返两程。距离范围只计入线速 ±10 mm/ns，仍须考虑采样和实际测量误差。</p>'
    + '<p>本课的近端判据为回波幅值比严格低于 5%。远端须达到设定电压。实际电缆还要核对探头、连接器、衰减和仪器带宽。</p>'
    + '<p><a href="https://www.tek.com/en/documents/primer/tdr-test" target="_blank" rel="noopener noreferrer">Tektronix 时域反射测量资料</a></p></details>'
    + '<nav aria-label="继续学习">'+link(timingLesson,'回到首个回波定位课')+link(dataProject,'继续做传感器记录实作')+'</nav></section></section>';
}

function niceStep(value) {
  const base = 10 ** Math.floor(Math.log10(value));
  return [1,2,5,10].find(factor=>factor*base>=value)*base;
}

function plotGeometry(plan, width, height) {
  const start = 44;
  const finish = width-17;
  const endNs = plan.timing.endNs;
  const x = time=>start+time/endNs*(finish-start);
  const incident = plan.voltages.incidentMv;
  const topMv = niceStep(incident*2);
  const lowMv = -topMv/2;
  const trackHeight = (height-58)/2;
  const bounds = [[23,23+trackHeight],[38+trackHeight,height-20]];
  const y = (value,track)=>{
    const [top,bottom] = bounds[track];
    return bottom-(value-lowMv)/(topMv-lowMv)*(bottom-top);
  };
  let grid = '';
  const timeStep = niceStep(endNs/Math.max(3,Math.floor((finish-start)/58)));
  for (let time=0;time<=endNs;time+=timeStep) {
    const left = x(time);
    grid += '<path class="ce-grid" d="'+bounds.map(([top,bottom])=>'M'+left+' '+top+'V'+bottom).join('')+'"/>'
      + '<text class="ce-axis-label" x="'+left+'" y="'+(height-5)+'" text-anchor="middle">'+fmt(time)+'</text>';
  }
  for (const [track,name] of ['源端','远端'].entries()) {
    const [top,bottom] = bounds[track];
    grid += '<text class="ce-track-title" x="8" y="'+(track===0?16:top+19)+'">'+name+'</text>'
      + '<path class="ce-grid" d="M'+start+' '+top+'H'+finish+'M'+start+' '+bottom+'H'+finish+'"/>';
    for (const value of [topMv,topMv/2,0,lowMv]) {
      const level = y(value,track);
      grid += '<path class="'+(value===0?'ce-axis':'ce-grid')+'" d="M'+start+' '+level+'H'+finish+'"/>'
        + '<text class="ce-axis-label" x="'+(start-5)+'" y="'+(level+4)+'" text-anchor="end">'+fmt(value/1000)+'</text>';
    }
  }
  grid += '<text class="ce-axis-label" x="'+finish+'" y="15" text-anchor="end">电压 / V</text>'
    + '<text class="ce-axis-label" x="'+(width-7)+'" y="'+(height-5)+'" text-anchor="end">ns</text>';
  const pulses = [plan.waveform.source,plan.waveform.load].flatMap((segments,track)=>segments.map((part,index)=>{
    const x0 = x(part.atNs);
    const level = y(part.mv,track);
    const zero = y(0,track);
    const color = track===0 && index>0 ? gold : cyan;
    return '<path class="ce-pulse" stroke="'+color+'" d="M'+x0+' '+zero+'V'+level+'H'+x(part.endNs)+'V'+zero+'"/>';
  })).join('');
  return {x,y,start,finish,grid:grid+pulses};
}

function drawMotion(group,frame,plan) {
  const x = length=>10+580*length/plan.config.lengthMm;
  group.innerHTML = frame.waves.map(({kind,headMm,tailMm,direction})=>{
    const head = x(headMm);
    const tail = x(tailMm);
    const color = kind==='echo'?gold:cyan;
    const level = kind==='echo' && plan.voltages.echoMv<0 ? 31 : 11;
    const rear = direction==='returning'?head+8:head-8;
    return '<path class="ce-motion-pulse" stroke="'+color+'" d="M'+tail+' 21V'+level+'H'+head+'V21"/>'
      + '<path fill="'+color+'" d="M'+head+' 21 '+rear+' 16V26Z"/>';
  }).join('');
}

function sameConfig(first,second) {
  return Object.keys(first).every(key=>first[key]===second[key]);
}

function comparisonLine(plan) {
  const echo = plan.observed.echo ? mv(plan.voltages.echoMv) : '无回波';
  return echo+' · 远端 '+mv(plan.voltages.farMv)+' · '+(plan.acceptance.passed?'两项通过':'需复核');
}

function writeCsv(plan,matched) {
  const rows = [['电缆长度（mm）',plan.config.lengthMm],['线速（mm/ns）',plan.config.speedMmPerNs],
    ['入射峰值（mV）',plan.config.amplitudeMv],['远端阈值（mV）',plan.config.thresholdMv],
    ['当前端接',plan.config.loadKind,plan.config.loadKind==='resistor'?plan.config.loadOhms:''],
    ['对照端接（Ω）',cableEchoConstants.characteristicOhms],[],
    ['时间（ns）','当前源端（mV）','当前远端（mV）','匹配源端（mV）','匹配远端（mV）']];
  plan.samples.source.forEach(({atNs,mv},index)=>{
    rows.push([atNs,mv,plan.samples.load[index].mv,matched.samples.source[index].mv,matched.samples.load[index].mv]);
  });
  return downloadText('电缆回波对照.csv','\uFEFF'+rows.map(row=>row.join(',')).join('\r\n'),'text/csv;charset=utf-8');
}

export function mountCableEcho(host,{session,onSuspend}={}) {
  host.innerHTML = workshop(!host.closest('[data-cable-echo]'));
  const q = selector=>host.querySelector(selector);
  const chart = q('[data-ce-chart] svg');
  const form = q('.ce-form');
  const inputs = form.elements;
  const source = q('[data-ce-waveforms]');
  const cursor = q('[data-ce-cursor]');
  const movement = q('[data-ce-pulses]');
  const buttons = [...host.querySelectorAll('[data-ce-preset]')];
  let plan = cableEchoPlan(session?.parameters) ?? cableEchoPlan();
  let paired;
  let geometry;
  let step = 0;
  let frameHeight;
  let frameWidth;
  const toStep = time=>Math.ceil(time/plan.timing.sampleIntervalNs);
  const currentEchoStep = ()=>toStep(plan.observed.echo?.atNs ?? plan.timing.roundTripNs);

  function drawPlane() {
    frameWidth = Math.max(250,chart.clientWidth);
    frameHeight = Math.max(160,chart.clientHeight);
    chart.setAttribute('viewBox','0 0 '+frameWidth+' '+frameHeight);
    geometry = plotGeometry(plan,frameWidth,frameHeight);
    source.innerHTML = geometry.grid;
  }

  function showFrame(index) {
    const time = plan.samples.source[index].atNs;
    const frame = cableEchoFrame(plan,time);
    const marker = geometry.x(time);
    step = index;
    cursor.innerHTML = '<path class="ce-cursor" d="M'+marker+' 21V'+(frameHeight-22)+'"/>'
      + '<path fill="'+gold+'" d="M'+(marker-5)+' 15h10l-5 6Z"/>'
      + '<circle cx="'+marker+'" cy="'+geometry.y(frame.sourceMv,0)+'" r="4" fill="'+gold+'"/>'
      + '<circle cx="'+marker+'" cy="'+geometry.y(frame.loadMv,1)+'" r="4" fill="'+cyan+'"/>';
    drawMotion(movement,frame,plan);
    q('[data-ce-time]').textContent = ns(time);
    q('[data-ce-now]').textContent = '当前帧 · 源端 '+mv(frame.sourceMv)+'，远端 '+mv(frame.loadMv);
    q('[data-ce-replay]').href = route+'/replay/'+encodeCableEchoConfig(plan.config)+'/'+step;
  }

  function drawReadings() {
    const {config, observed, distance, acceptance, voltages} = plan;
    const echo = observed.echo;
    q('[data-ce-echo]').textContent = echo ? (echo.mv>0?'+':'')+mv(echo.mv) : '无回波';
    q('[data-ce-delay]').textContent = echo ? ns(echo.atNs) : '—';
    q('[data-ce-distance]').textContent = distance ? metres(distance.estimateMm) : '—';
    q('[data-ce-distance-note]').textContent = distance
      ? '线速范围对应 '+fmt(distance.lowerMm/1000)+'–'+metres(distance.upperMm)+'，时差取首次采样。'
      : '当前模型未测到回波，无法从源端时差估算距离。';
    const ratio = fmt(Math.abs(plan.coefficient)*100)+'%';
    q('[data-ce-ratio]').textContent = ratio+' · '+(acceptance.echo?'通过':'超限');
    q('[data-ce-far]').textContent = mv(voltages.farMv)+' · '+(acceptance.far?'通过':'偏低');
    q('[data-ce-threshold]').textContent = '最低 '+mv(config.thresholdMv);
    q('[data-ce-gate="echo"]').dataset.pass = String(acceptance.echo);
    q('[data-ce-gate="far"]').dataset.pass = String(acceptance.far);
    q('[data-ce-verdict]').textContent = acceptance.passed?'近端和远端均通过。':acceptance.echo?'近端通过。远端未达到设定电压。'
      : acceptance.far?'远端通过。近端回波未低于 5%。':'近端回波未低于 5%，远端电压也偏低。';
    q('[data-ce-jump="load"]').textContent = observed.far ? '远端 '+ns(observed.far.atNs) : '远端无脉冲';
    q('[data-ce-jump="echo"]').textContent = echo ? '回波 '+ns(echo.atNs) : '检查源端';
    q('[data-ce-code]').href = cableEchoCodingHref(config);
    q('[data-ce-config]').textContent = metres(config.lengthMm)+' 电缆 · 线速 '+fmt(config.speedMmPerNs)+' mm/ns · 入射 '+mv(config.amplitudeMv);
    q('[data-ce-original]').textContent = comparisonLine(plan);
    paired = cableEchoPlan({...config,loadKind:'resistor',loadOhms:cableEchoConstants.characteristicOhms});
    q('[data-ce-matched]').textContent = comparisonLine(paired);
    q('[data-ce-match]').disabled = sameConfig(paired.config,config);
    for (const button of buttons) {
      const preset = cableEchoPresets.find(({id})=>id===button.dataset.cePreset);
      button.setAttribute('aria-pressed',String(sameConfig(preset.config,config)));
    }
    inputs.lengthM.value = config.lengthMm/1000;
    for (const [name,value] of Object.entries(config)) {
      if (name!=='lengthMm') inputs[name].value = value;
    }
    inputs.loadOhms.disabled = config.loadKind!=='resistor';
    q('[data-ce-error]').textContent = '';
  }

  drawPlane();
  drawReadings();
  const playback = bindPlayback(host,{
    getMax:()=>plan.samples.source.length-1,
    interval:70,
    initialStep:session?.step ?? currentEchoStep(),
    onFrame:showFrame,
  });
  const resize = new ResizeObserver(()=>{
    drawPlane();
    showFrame(step);
  });
  resize.observe(chart);
  const events = new AbortController();
  const options = {signal:events.signal};

  function apply(next) {
    playback.pause();
    plan = next;
    drawPlane();
    drawReadings();
    q('[data-ce-export-status]').textContent = '';
    playback.seek(currentEchoStep());
  }

  host.addEventListener('click',event=>{
    const preset = event.target.closest('[data-ce-preset]');
    if (preset) apply(cableEchoPlan(cableEchoPresets.find(({id})=>id===preset.dataset.cePreset).config));
    if (event.target.closest('[data-ce-match]')) apply(paired);
    const jump = event.target.closest('[data-ce-jump]')?.dataset.ceJump;
    if (jump==='launch') playback.seek(0);
    if (jump==='load') playback.seek(toStep(plan.observed.far?.atNs ?? plan.timing.oneWayNs));
    if (jump==='echo') playback.seek(currentEchoStep());
    if (event.target.closest('[data-ce-export]')) {
      q('[data-ce-export-status]').textContent = writeCsv(plan,paired)?'对照读数已导出。':'下载未启动。';
    }
  },options);
  chart.addEventListener('click',event=>{
    const width = chart.getBoundingClientRect().width;
    if (!width) return;
    const pixel = (event.clientX-chart.getBoundingClientRect().left)*frameWidth/width;
    const time = (pixel-geometry.start)/(geometry.finish-geometry.start)*plan.timing.endNs;
    playback.seek(Math.round(time/plan.timing.sampleIntervalNs));
  },options);
  q('[data-ce-parameters]').addEventListener('toggle',event=>{if(event.target.open)playback.pause();},options);
  inputs.loadKind.addEventListener('change',()=>{inputs.loadOhms.disabled=inputs.loadKind.value!=='resistor';},options);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const next = cableEchoPlan({
      lengthMm:Math.round(inputs.lengthM.valueAsNumber*1000),
      speedMmPerNs:inputs.speedMmPerNs.valueAsNumber,
      amplitudeMv:inputs.amplitudeMv.valueAsNumber,
      loadKind:inputs.loadKind.value,
      loadOhms:inputs.loadOhms.disabled?plan.config.loadOhms:inputs.loadOhms.valueAsNumber,
      thresholdMv:inputs.thresholdMv.valueAsNumber,
    });
    if (!next || !form.checkValidity()) {
      q('[data-ce-error]').textContent = '请按每个参数的最小值、最大值和步长填写。';
      form.querySelector(':invalid')?.focus();
      return;
    }
    apply(next);
    const parameters = q('[data-ce-parameters]');
    parameters.open = false;
    parameters.querySelector('summary').focus();
  },options);
  return ()=>{
    events.abort();
    resize.disconnect();
    playback.dispose();
    onSuspend?.({parameters:plan.config,step});
  };
}
