const planck = 0.004135667696;
const start = 300, end = 1050, ticks = 75;
const rows = {
  mixed: [[2,1],[3,0],[4,1],[4,0],[5,1],[6,0],[7,1],[8,1],[9,0],[12,0]],
  complete: [[2,1],[3,1],[4,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[12,1]],
};
export const physicsDataDefinitions = {
  photoelectricSweep: {
    subject: 'physics', label: '光电效应与截止频率',
    intro: '调节阴极逸出功，扫过截止频率，观察电子发射和最大动能。',
    courseId: 'physics-light-measurement', chapterId: 'physics-light-measurement-photoelectric-threshold',
    instrument: true, frameInterval: 85,
    fields: [['work','逸出功 φ',1.6,3.6,0.1,2.5,'eV'],['intensity','相对光强',0.5,2,0.1,1,'倍']],
    presets: [['提高光强', { intensity:2 }], ['降低逸出功', { work:2 }], ['高逸出功对照', { work:3.6, intensity:1 }]],
    formula: 'f₀=φ/h。f>f₀ 时，Kₘₐₓ=hf−φ，f≤f₀ 段用 0 标示无正动能。',
    assumption: '扫频显示各频率下的理想单光子响应。未模拟装置效率、暗电流或光源带宽。光强只改变教学示意里的电子数量，粒子数量和移动速度不作电流或飞行时间读数。',
    guide: '在临界点两侧停下，对比是否有电子以及最大动能。将逸出功固定，改变光强并比较两条动能曲线。',
    metrics: [['frequency','当前频率','THz'],['threshold','截止频率','THz'],['energy','最大动能','eV']],
  },
  retentionCurve: {
    subject: 'data', label: '留存曲线与删失',
    intro: '按时间查看设备故障与观察结束，逐步核对留存和在险人数。',
    courseId: 'data-time-to-event', chapterId: 'data-time-to-event-km-steps',
    instrument: true, frameInterval: 165,
    fields: [['limit','观察至第几月',4,12,1,12,'月']],
    presets: [['同刻故障与删失', { scenario:'mixed', limit:4 }], ['看完整观察期', { scenario:'mixed', limit:12 }]],
    select: ['scenario','示例记录',[['mixed','有故障与删失'],['complete','所有事件均被观察']],'mixed'],
    formula: 'Ŝ(t)=∏ₜⱼ≤ₜ(1−dⱼ/nⱼ)。同刻先计事件，再移出删失。',
    assumption: '两套独立的教学样本各 10 条。在所选观察末月之后的记录，统一在该月结束时标为行政删失；同月已经观察到的事件仍计数。曲线在只发生删失的时刻保持高度，风险集随后减少。',
    guide: '选择有删失的示例，在第 4 月同时观察事件和删失。手算分母与当前留存，再把观察末月提前，检查哪些记录无法得到事件结论。',
    metrics: [['survival','当前留存','%'],['risk','仍在险','台'],['events','已观察故障','台']],
  },
};

const bounded = (value, min, max, fallback) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

function photoelectricSweep(parameters = {}, frame = 0) {
  const step = Math.round(bounded(frame, 0, ticks, 0));
  const work = bounded(parameters.work, 1.6, 3.6, 2.5);
  const intensity = bounded(parameters.intensity, 0.5, 2, 1);
  const frequency = start + (end - start) * step / ticks;
  const threshold = work / planck;
  const energy = Math.max(0, planck * frequency - work);
  return { step, totalSteps: ticks, work, intensity, frequency, threshold, energy, emits: energy > 0 };
}

function retentionCurve(parameters = {}, frame = 0) {
  const limit = Math.round(bounded(parameters.limit, 4, 12, 12));
  const totalSteps = limit * 4;
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const time = step / 4;
  const source = parameters.scenario === 'complete' ? rows.complete : rows.mixed;
  const timeline = Array.from({ length: limit }, (_, i) => {
    const month = i + 1;
    const atMonth = source.filter(([duration]) => Math.min(duration, limit) === month);
    const deaths = atMonth.filter(([duration, observed]) => duration === month && observed).length;
    return { month, deaths, censored: atMonth.length - deaths };
  }).filter(point => point.deaths || point.censored);
  let survival = 1, events = 0, risk = source.length;
  const points = timeline.filter(point => point.month <= time).map(point => {
    if (point.deaths) survival *= (risk - point.deaths) / risk;
    const before = risk;
    risk -= point.deaths + point.censored;
    events += point.deaths;
    return { ...point, survival, before, risk };
  });
  return { step, totalSteps, limit, time, survival, events, risk, points };
}

export const physicsDataModels = { photoelectricSweep, retentionCurve };
let svgId = 0;
const ink = '#26483f';
const text = (x,y,value,extra='') => '<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="15" '+extra+'>'+value+'</text>';
const line = (x1,y1,x2,y2,color,extra='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" '+extra+'/>';
const fmt = value => Number(value.toFixed(2)).toString();

function photoelectricVisual(_parameters, result) {
  const id = 'photoelectric-'+ ++svgId;
  const x = f => 362 + (f-start)/(end-start)*247;
  const y = e => 270-e*64;
  const cutoff = x(result.threshold);
  const cursor = x(result.frequency);
  const phase = (result.step % 11) / 11;
  const wave = 'M48 55Q53 54 59 65T72 77T85 89T98 103T114 125';
  const electrons = result.emits ? Array.from({length:Math.round(result.intensity*2)}, (_,i) => {
    const px = 132 + ((phase + i*0.23) % 1) * 96;
    return '<circle cx="'+px+'" cy="'+(158+i*13)+'" r="4.5" fill="#187c89" stroke="#d2fdf1" stroke-width="2"/>';
  }).join('') : '';
  const marks = [0,1,2,3].map(e => line(362,y(e),609,y(e),'#d9c9af') + text(351,y(e)+4,e,'text-anchor="end"'));
  const freq = [300,500,700,900,1050].map(f => line(x(f),78,x(f),270,'#d9c9af') + text(x(f),292,f,'text-anchor="middle"'));
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 332" role="img" aria-label="频率 '+fmt(result.frequency)+' THz，截止 '+fmt(result.threshold)+' THz，'+(result.emits?'最大动能 '+fmt(result.energy)+' eV':'无正动能电子')+'">'
    + '<defs><linearGradient id="'+id+'-gold"><stop stop-color="#79501f"/><stop offset=".4" stop-color="#e3b366"/><stop offset=".58" stop-color="#f5dcab"/><stop offset="1" stop-color="#8c5e2d"/></linearGradient>'
    + '<linearGradient id="'+id+'-glass" x2="0" y2="1"><stop stop-color="#fff6dd"/><stop offset=".49" stop-color="#fafff2" stop-opacity=".54"/><stop offset="1" stop-color="#d3b587" stop-opacity=".68"/></linearGradient>'
    + '<radialGradient id="'+id+'-paper"><stop stop-color="#fdf7e7"/><stop offset="1" stop-color="#eee1ca"/></radialGradient></defs>'
    + '<rect width="640" height="332" rx="10" fill="url(#'+id+'-paper)"/>'
    + '<ellipse cx="170" cy="276" rx="140" ry="11" fill="#6d4925" opacity=".16"/>'
    + '<rect x="35" y="99" width="267" height="149" rx="66" fill="url(#'+id+'-glass)" stroke="#ad8b57" stroke-width="2"/>'
    + '<path d="M65 125Q80 108 108 108H237Q267 110 279 130" fill="none" stroke="#fffdf3" stroke-width="4"/>'
    + '<path d="M112 187V268H234V187" fill="none" stroke="#95602d" stroke-width="4"/>'
    + '<ellipse cx="112" cy="173" rx="11" ry="47" fill="url(#'+id+'-gold)" stroke="#805b2f"/>'
    + '<ellipse cx="234" cy="173" rx="8" ry="41" fill="url(#'+id+'-gold)" stroke="#805b2f"/>'
    + '<circle cx="173" cy="268" r="21" fill="url(#'+id+'-gold)" stroke="#95602d"/><circle cx="173" cy="268" r="16" fill="#fff5e1"/>'
    + text(173,273,'V','text-anchor="middle" font-weight="700"')
    + '<path d="'+wave+'" pathLength="1" fill="none" stroke="#70449a" stroke-opacity=".4" stroke-width="3.2"/>'
    + '<path d="'+wave+'" pathLength="1" fill="none" stroke="#70449a" stroke-width="4" stroke-dasharray="'+phase+' 1"/>'
    + (result.emits ? '<path d="M125 173H221" fill="none" stroke="#38968f" stroke-width="1.5" stroke-dasharray="3 5"/>' : '')
    + electrons + text(25,43,'入射光') + text(111,231,'阴极','text-anchor="middle"') + text(234,229,'集电极','text-anchor="middle"')
    + text(168,306,result.emits?'有电子发射':'未出现有正动能的电子','text-anchor="middle" font-weight="650"')
    + marks.join('') + freq.join('') + line(362,270,609,270,'#5d4932') + line(362,78,362,270,'#5d4932')
    + text(355,58,'最大动能（eV）') + text(484,314,'光频率（THz）','text-anchor="middle"')
    + '<path d="M362 270H'+cutoff+'L609 '+y(planck*end-result.work)+'" fill="none" stroke="#9e512b" stroke-width="3"/>'
    + line(cutoff,80,cutoff,270,'#aa8858','stroke-dasharray="5 4"') + line(cursor,79,cursor,270,'#337b75','stroke-opacity=".65"')
    + '<circle cx="'+cursor+'" cy="'+y(result.energy)+'" r="6" fill="#bd7042" stroke="#fff9eb" stroke-width="2"/>'
    + text(Math.min(584,Math.max(397,cutoff)),101,'截止 '+fmt(result.threshold),'text-anchor="middle"')
    + '</svg>';
}

function retentionVisual(_parameters, result) {
  const id = 'survival-'+ ++svgId;
  const from = 63, to = 602;
  const x = t => from+t/12*(to-from);
  const y = proportion => 234-proportion*160;
  const at = x(result.time);
  const source = result.points;
  const path = 'M'+x(0)+' '+y(1)+source.map(p=>'H'+x(p.month)+'V'+y(p.survival)).join('')+'H'+at;
  const ticks = [0,.25,.5,.75,1].map(v => line(from,y(v),to,y(v),'#c3d5cc')+text(55,y(v)+5,fmt(v),'text-anchor="end"')).join('');
  const months = [0,2,4,6,8,10,12].map(t => line(x(t),75,x(t),234,'#c3d5cc')+text(x(t),254,t,'text-anchor="middle"')).join('');
  const times = source.map(p => (p.deaths ? line(x(p.month),282,x(p.month),301,'#266658','stroke-width="3"') : '')
    + (p.censored ? line(x(p.month)-5,y(p.survival)-5,x(p.month)+5,y(p.survival)+5,'#a65b34','stroke-width="2.5"')
      + line(x(p.month)-5,y(p.survival)+5,x(p.month)+5,y(p.survival)-5,'#a65b34','stroke-width="2.5"')
      + line(x(p.month)+6,287,x(p.month)+6,301,'#a65b34','stroke-width="3"') : '')).join('');
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 335" role="img" aria-label="第 '+fmt(result.time)+' 月，留存 '+fmt(result.survival*100)+'%，仍在险 '+result.risk+' 台">'
    + '<defs><linearGradient id="'+id+'" x2="1" y2="1"><stop stop-color="#f5f6e9"/><stop offset="1" stop-color="#dcebe3"/></linearGradient></defs>'
    + '<rect width="640" height="335" rx="11" fill="url(#'+id+')"/>'
    + text(from,44,'留存概率') + line(300,38,324,38,'#266658','stroke-width="3"') + text(330,43,'留存曲线')
    + text(463,43,'×','font-weight="750" style="fill:#a65b34"') + text(483,43,'删失时点')
    + ticks + months + line(from,234,to,234,ink) + line(from,74,from,234,ink)
    + line(at,73,at,303,'#5a987d','stroke-width="2" stroke-opacity=".65"')
    + '<path d="'+path+'" fill="none" stroke="#226b59" stroke-width="3.4"/>'
    + '<circle cx="'+at+'" cy="'+y(result.survival)+'" r="6" fill="#235b4e" stroke="#f8f2dc" stroke-width="2"/>'
    + times + line(from,302,to,302,'#85a799')
    + text(from,326,'故障与删失记录') + text(to,326,'观察时长（月）','text-anchor="end"')
    + text(Math.min(562,Math.max(101,at)),65,'第 '+fmt(result.time)+' 月','text-anchor="middle"')+'</svg>';
}

export const physicsDataVisuals = { photoelectricSweep: photoelectricVisual, retentionCurve: retentionVisual };
