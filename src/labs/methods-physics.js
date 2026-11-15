const impedance = 50;
const propagationSpeed = 0.2; // m/ns
const pulseWidth = 12; // ns
const totalSteps = 120;

export const methodsPhysicsDefinitions = {
  lineReflection: {
    subject: 'physics',
    label: '传输线与脉冲反射',
    intro: '观察低压脉冲在线缆两端的读数，比较匹配、开路和短路。',
    courseId: 'physics-transmission-lines',
    chapterId: 'physics-transmission-lines-reflection-and-load',
    instrument: true,
    frameInterval: 62,
    fields: [
      ['length', '线长', 4, 20, 1, 10, 'm'],
      ['resistance', '电阻端接', 10, 200, 5, 100, 'Ω'],
    ],
    select: ['mode', '负载方式', [['resistor','使用电阻端接'],['open','开路'],['short','短路']], 'resistor'],
    presets: [
      ['50 Ω 匹配', { length:10, resistance:50, mode:'resistor' }],
      ['150 Ω 端接', { length:10, resistance:150, mode:'resistor' }],
      ['开路', { length:10, resistance:100, mode:'open' }],
      ['短路', { length:10, resistance:100, mode:'short' }],
    ],
    metrics: [['reflection', '电压反射系数 Γ'], ['loadPeak', '负载峰值', 'V'], ['roundTrip', '往返延迟', 'ns']],
    formula: 'Γ=(ZL−Z₀)/(ZL+Z₀)，负载峰值为 (1+Γ)×1 V，往返延迟为 2ℓ/v。',
    assumption: '使用无损 50 Ω 传输线，传播速度为 0.20 m/ns。入射脉冲峰值 1 V、总宽度 12 ns。源端匹配，返回脉冲在此被吸收。选择开路或短路时，电阻端接滑块的值暂不参与计算。匹配情况下，往返延迟仍由线长决定，源端没有反射波。',
    guide: '在脉冲抵达负载后暂停，比较入射和返程波的符号。将同一线长改为短路，再切换至 50 Ω 匹配。对比源端波形和负载峰值。',
  },
};

function clamp(value, minimum, maximum, fallback) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, value)) : fallback;
}

function pulse(time) {
  return time > 0 && time < pulseWidth ? Math.sin(Math.PI*time/pulseWidth)**2 : 0;
}

function lineReflection(parameters = {}, frame = 0) {
  const length = clamp(parameters.length, 4, 20, 10);
  const resistance = clamp(parameters.resistance, 10, 200, 100);
  const mode = parameters.mode === 'open' || parameters.mode === 'short' ? parameters.mode : 'resistor';
  const step = Math.round(clamp(frame, 0, totalSteps, 0));
  const delay = length / propagationSpeed;
  const roundTrip = 2 * delay;
  const time = (step / (totalSteps / 3)) * delay;
  const maximumTime = 3 * delay;
  const reflection = mode === 'open' ? 1 : mode === 'short' ? -1 : (resistance-impedance)/(resistance+impedance);
  const atSource = pulse(time) + reflection*pulse(time-roundTrip);
  const atLoad = (1+reflection)*pulse(time-delay);
  return {
    step, totalSteps, length, resistance, mode, delay, time, maximumTime, reflection, roundTrip,
    atSource, atLoad, loadPeak: 1+reflection,
  };
}

export const methodsPhysicsModels = { lineReflection };

const end = 'text-anchor="end"';
const center = 'text-anchor="middle"';
const jade = '#81efd5';
const amber = '#ffc875';
const cream = '#f9eac5';
let instance = 0;

const fmt = (value, decimals = 2) => Number(value.toFixed(decimals)).toString();
const rect = (x,y,w,h,r,attrs) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" '+attrs+'/>';
const line = (a,b,c,d,attrs) => '<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+d+'" '+attrs+'/>';
const text = (x,y,label,attrs='') => '<text x="'+x+'" y="'+y+'" fill="'+cream+'" font-size="15" '+attrs+'>'+label+'</text>';
const paint = (id, name) => 'url(#'+id+name+')';

function materials(id) {
  const stops = values => values.map(([offset,color,alpha=1]) => '<stop offset="'+offset+'" stop-color="'+color+'" stop-opacity="'+alpha+'"/>').join('');
  const linear = (name,vals,extra='x2="0" y2="1"') => '<linearGradient id="'+id+name+'" '+extra+'>'+stops(vals)+'</linearGradient>';
  return '<defs>'
    + linear('gold',[[0,'#58351f'],[.12,'#ba8a47'],[.28,'#fbe4ab'],[.43,'#9d682d'],[.6,'#694425'],[.86,'#c28c47'],[1,'#53311c']])
    + linear('rim',[[0,'#fff0b9'],[.24,'#ba894d'],[.48,'#634221'],[.77,'#ca9659'],[1,'#fff0b9']],'x1="0" x2="1" y1="0" y2="1"')
    + linear('board',[[0,'#273b33'],[.53,'#19322e'],[1,'#102824']])
    + linear('panel',[[0,'#18322d'],[1,'#132b27']])
    + linear('wire',[[0,'#664325'],[.26,'#c89561'],[.45,'#fff1c4'],[.6,'#af7041'],[1,'#54301b']])
    + linear('incident',[[0,'#a6fff2',.82],[1,'#55ebcc',.11]])
    + linear('reflected',[[0,'#ffc875',.55],[1,'#ffc875',.14]])
    + '<radialGradient id="'+id+'bead">'+stops([[0,'#f3fff2'],[.20,'#b0f9e6',.88],[1,'#60f6d5',0]])+'</radialGradient>'
    + '<radialGradient id="'+id+'echo">'+stops([[0,'#fff4ce'],[.21,'#ffe0a0',.9],[1,'#ffc875',0]])+'</radialGradient>'
    + '<filter id="'+id+'shadow" x="-30%" y="-40%" width="160%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#080e0a" flood-opacity=".64"/></filter>'
    + '<pattern id="'+id+'grain" patternUnits="userSpaceOnUse" width="17" height="17"><circle cx="2" cy="7" r=".8" fill="#d8c086" opacity=".095"/><circle cx="11" cy="3" r=".5" fill="#c4cda4" opacity=".13"/><circle cx="14" cy="13" r=".5" fill="#e9d5a1" opacity=".09"/></pattern>'
    + '</defs>';
}

function frame(id, x,y,w,h,r) {
  return rect(x,y,w,h,r,'fill="#6a4628" stroke="'+paint(id,'rim')+'" stroke-width="3" filter="'+paint(id,'shadow')+'"')
    + rect(x+5,y+5,w-10,h-10,Math.max(3,r-3),'fill="'+paint(id,'board')+'" stroke="#d2ae72" stroke-width="1.2"')
    + rect(x+6,y+6,w-12,h-12,Math.max(3,r-4),'fill="'+paint(id,'grain')+'"')
    + line(x+r,y+2,x+w-r,y+2,'stroke="#fee5ab" stroke-opacity=".7"')
    + line(x+r,y+h-2,x+w-r,y+h-2,'stroke="#1d160f" stroke-opacity=".7"');
}

function screw(id, x,y) {
  return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+paint(id,'gold')+'" stroke="#efd4a0" stroke-width=".6"/>'
    + line(x-1.7,y+1.5,x+1.7,y-1.5,'stroke="#6b4930" stroke-width="1.2"');
}

function plaque(id, x,y,w,label) {
  const ySpan = 25;
  return rect(x,y,w,ySpan,4,'fill="'+paint(id,'rim')+'" stroke="#ffe3a8" stroke-width=".8" filter="'+paint(id,'shadow')+'"')
    + '<text x="'+(x+w/2)+'" y="'+(y+17)+'" '+center+' fill="#3b2d1a" font-weight="700" font-size="13">'+label+'</text>';
}

function terminals(id, x, y) {
  const strips = [[-26,52,15],[-19,38,23],[-13,27,32],[-8,17,37]];
  return '<g transform="translate('+x+' '+y+')" filter="'+paint(id,'shadow')+'">'
    + rect(-5,-36,10,71,3,'fill="'+paint(id,'gold')+'" stroke="#bf9a63"')
    + strips.map(([left,w,h]) => rect(left,-h/2,w,h,4,'fill="'+paint(id,'gold')+'" stroke="#7a502c"')).join('')
    + rect(-7,-7,14,14,4,'fill="#9c6839" stroke="#fade9d" stroke-width="1.5"')
    + '<circle r="2.4" fill="#351e14"/>'+ '</g>';
}

const xLine0 = 111;
const xLine1 = 609;
const yCable = 102;

function waveShape(result, id, isReflection) {
  if (isReflection && result.reflection === 0) return '';
  const ratio = isReflection ? result.reflection : 1;
  const centerPosition = isReflection ? 2*result.length-propagationSpeed*(result.time-pulseWidth/2)
    : propagationSpeed*(result.time-pulseWidth/2);
  const half = propagationSpeed * pulseWidth / 2;
  const low = Math.max(0, centerPosition-half);
  const high = Math.min(result.length, centerPosition+half);
  if (high <= low) return '';
  const span = xLine1-xLine0;
  const x = distance => xLine0 + distance/result.length*span;
  const w = 42;
  const levels = Array.from({length:25},(_,i) => {
    const distance = low+(high-low)*i/24;
    const elapsed = isReflection ? result.time-(2*result.length-distance)/propagationSpeed
      : result.time-distance/propagationSpeed;
    return [x(distance), yCable-ratio*w*pulse(elapsed)];
  });
  const path = levels.map(([px,py],i) => (i ? 'L' : 'M')+px.toFixed(2)+' '+py.toFixed(2)).join('');
  const cap = centerPosition >= 0 && centerPosition <= result.length;
  const glowName = isReflection ? 'echo' : 'bead';
  return '<path d="'+path+'L'+fmt(x(high),2)+' '+yCable+'H'+fmt(x(low),2)+'Z" fill="'+paint(id,isReflection ? 'reflected' : 'incident')+'"/>'
    + '<path d="'+path+'" fill="none" stroke="'+(isReflection ? amber : jade)+'" stroke-width="2.7" stroke-linecap="round"/>'
    + (cap ? '<circle cx="'+x(centerPosition)+'" cy="'+(yCable-ratio*w)+'" r="13" fill="'+paint(id,glowName)+'"/>' : '');
}

function arrow(x,y,dir,color){
  return '<path d="M0 0H27M21-5L27 0L21 5" transform="translate('+x+' '+y+') scale('+dir+' 1)" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round"/>';
}

function signalBoard(result,id) {
  const load = result.mode === 'open' ? '开路' : result.mode === 'short' ? '短路' : fmt(result.resistance)+' Ω';
  return frame(id,14,14,692,169,14)
    + screw(id,27,27)+screw(id,693,27)+screw(id,27,170)+screw(id,693,170)
    + plaque(id,56,37,72,'源端') + plaque(id,592,37,72,'负载')
    + text(243,44,'入射脉冲',center) + arrow(291,39,1,jade)
    + arrow(416,39,-1,amber) + text(480,44,'反射脉冲',center)
    + '<ellipse cx="360" cy="117" rx="267" ry="10" fill="#101b14" opacity=".7"/>'
    + rect(xLine0-2,yCable-3,xLine1-xLine0+4,9,3,'fill="'+paint(id,'wire')+'" stroke="#735a3d"')
    + rect(xLine0-2,yCable+9,xLine1-xLine0+4,6,2,'fill="'+paint(id,'wire')+'" stroke="#5e482f"')
    + waveShape(result,id,false) + waveShape(result,id,true)
    + terminals(id,xLine0-7,yCable+5) + terminals(id,xLine1+7,yCable+5)
    + plaque(id,48,143,101,'Z₀ = 50 Ω') + plaque(id,571,143,111,load)
    + text(360,161,'时间 '+fmt(result.time)+' ns',center);
}

function charts(result,id) {
  const left = 120, right = 660;
  const x = time => left+time/result.maximumTime*(right-left);
  const traces = [
    { y:239, t:[0,result.roundTrip], a:[1,result.reflection], color:jade, title:'源端电压', yTitle:233, value:result.atSource, levels:[-1,0,1] },
    { y:311, t:[result.delay], a:[result.loadPeak], color:amber, title:'负载电压', yTitle:304, value:result.atLoad, levels:[0,1,2] },
  ];
  const yGain = 20;
  const yTop = 210, yBottom = 321;
  const traceData = ({y,t,a}) => {
    const points = [0,result.maximumTime,...t.flatMap(start =>
      Array.from({length:26},(_,i) => start+pulseWidth*i/25))].sort((a,b)=>a-b);
    return points.map((time,i) => (i?'L':'M')+fmt(x(time),2)+' '+fmt(y-yGain*t.reduce((sum,start,j)=>sum+a[j]*pulse(time-start),0),2)).join('');
  };
  const allTicks = Array.from({length:7},(_,i)=>i/6*result.maximumTime);
  const ticks=allTicks.map(t => line(x(t),yTop,x(t),yBottom,'stroke="#b6bf94" stroke-opacity=".19"')
    + text(x(t),345,fmt(t,1),center+' style="font-size:13px"')).join('');
  const series = traces.map(graph => {
    const path = traceData(graph);
    const shared = 'fill="none" stroke="'+graph.color+'" stroke-linecap="round" stroke-linejoin="round"';
    const voltageY = level => graph.y-yGain*level;
    return text(88,graph.yTitle,graph.title,end+' style="font-size:13px"')
      + text(88,graph.yTitle+17,'V',end+' style="font-size:12px"')
      + graph.levels.map(level => line(left-4,voltageY(level),right,voltageY(level),'stroke="#b6bf94" stroke-opacity="'+(level === 0 ? '.34' : '.15')+'"')
        + text(left-8,voltageY(level)+4,String(level).replace('-','−'),end+' style="font-size:12px"')).join('')
      + '<path d="'+path+'" '+shared+' stroke-opacity=".32" stroke-width="1.5"/>'
      + '<path d="'+path+'" '+shared+' stroke-width="2.5" clip-path="'+paint(id,'seen')+'"/>'
      + '<circle cx="'+x(result.time)+'" cy="'+(graph.y-yGain*graph.value)+'" r="4" fill="'+graph.color+'" stroke="#12312a" stroke-width="1.2"/>';
  }).join('');
  return frame(id,14,189,692,171,14)
    + '<defs><clipPath id="'+id+'seen">'+rect(left+0.01,yTop-1,Math.max(0,x(result.time)-left),yBottom-yTop+3,0,'')+'</clipPath></defs>'
    + ticks + series
    + line(x(result.time),yTop,x(result.time),yBottom,'stroke="#edc678" stroke-opacity=".72" stroke-width="1.2"')
    + text(696,345,'ns',end+' style="font-size:13px"');
}

function reflectionVisual(_parameters,result) {
  const id = 'line-reflection-'+(++instance)+'-';
  const title = '传输线电压波形。时间 '+fmt(result.time)+' 纳秒，源端 '+fmt(result.atSource)
    +' 伏，负载 '+fmt(result.atLoad)+' 伏。反射系数 '+fmt(result.reflection,3)+'。';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 720 374" role="img" aria-label="'+title
    +'" xmlns="http://www.w3.org/2000/svg">'+materials(id)+signalBoard(result,id)+charts(result,id)+'</svg>';
}

export const methodsPhysicsVisuals = { lineReflection: reflectionVisual };
