const duration = 60;
const interval = 0.5;
const totalSteps = duration / interval;
const timeConstant = 12;
const disturbanceTime = 24;
const integralGain = 0.045;

export const sequencePhysicsDefinitions = {
  feedbackTank: {
    subject: 'physics',
    label: '水位反馈与执行器',
    intro: '观察水位、泵量和扰动，比较比例与积分调节。',
    courseId: 'physics-feedback-design',
    chapterId: 'physics-feedback-design-feedback-comparison',
    instrument: true,
    frameInterval: 67,
    fields: [
      ['target', '目标水位', 8, 16, 1, 12, 'cm'],
      ['gain', '比例增益 Kp', 0.12, 0.8, 0.02, 0.28, 's⁻¹'],
      ['pumpMax', '泵量上限', 0.8, 2, 0.05, 1.6, 'cm/s'],
      ['disturbance', '额外排流', 0, 0.6, 0.05, 0.25, 'cm/s'],
    ],
    select: ['mode', '控制方式', [['p', '比例 P'], ['pi', '比例积分 PI'], ['conditional', 'PI 加条件积分']], 'conditional'],
    presets: [
      ['比例调节', { target: 12, gain: 0.28, pumpMax: 1.6, disturbance: 0.25, mode: 'p' }],
      ['限幅时持续积分', { target: 12, gain: 0.28, pumpMax: 1.4, disturbance: 0.25, mode: 'pi' }],
      ['限幅时暂停积分', { target: 12, gain: 0.28, pumpMax: 1.4, disturbance: 0.25, mode: 'conditional' }],
    ],
    formula: 'h下一拍=max(0,h+0.5·(u−h/12−d))；e=r−h；u=clip(Kp·e+Ki·I,0,u最大)。',
    assumption: '初始水位 4 cm、积分为零，固定采样间隔 0.5 s。线性排流时间常数为 12 s。第 24 s 起增加固定排流。PI 的积分增益为 0.045 s⁻²。泵量和流量均已除以水箱截面积。实际系统的非线性、传感器延迟和溢出不在本模型内。图中虚线是在相同条件下只使用比例的参考。',
    guide: '先用相同参数比较两种积分方式。查看刚开始的泵量和扰动前的水位，再把泵量上限调低，核对目标处的供水是否仍能平衡排流。',
    metrics: [['height', '当前水位', 'cm'], ['error', '水位偏差', 'cm'], ['opening', '泵量占上限', '%']],
  },
};

function bounded(value, minimum, maximum, fallback) {
  const number = Number(value);
  return value == null || !Number.isFinite(number)
    ? fallback
    : Math.min(maximum, Math.max(minimum, number));
}

function trace({ target, gain, pumpMax, disturbance }, mode, steps) {
  const ki = mode === 'p' ? 0 : integralGain;
  let height = 4, integral = 0, peak = height, limitedSeconds = 0;
  const values = [];
  for (let index = 0; index <= steps; index++) {
    const time = index * interval;
    const drain = time >= disturbanceTime ? disturbance : 0;
    const error = target - height;
    const requested = gain * error + ki * integral;
    const pump = Math.min(pumpMax, Math.max(0, requested));
    const blocked = mode === 'conditional'
      && ((requested >= pumpMax && error > 0) || (requested <= 0 && error < 0));
    peak = Math.max(peak, height);
    values.push({ time, height, error, pump, requested, drain, integral, blocked, limitedSeconds, peak });
    if (ki && !blocked) integral += interval * error;
    if (requested < 0 || requested > pumpMax) limitedSeconds += interval;
    height = Math.max(0, height + interval * (pump - height / timeConstant - drain));
  }
  return values;
}

function feedbackTank(parameters = {}, frame = 0) {
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const target = bounded(parameters.target, 8, 16, 12);
  const gain = bounded(parameters.gain, 0.12, 0.80, 0.28);
  const pumpMax = bounded(parameters.pumpMax, 0.8, 2, 1.6);
  const disturbance = bounded(parameters.disturbance, 0, 0.6, 0.25);
  const mode = ['p', 'pi'].includes(parameters.mode) ? parameters.mode : 'conditional';
  const settings = { target, gain, pumpMax, disturbance };
  const history = trace(settings, mode, step);
  const reference = mode === 'p' ? null : trace(settings, 'p', step);
  const { time, height, error, pump, requested, drain, integral, blocked, limitedSeconds, peak } = history.at(-1);
  const sustainable = pumpMax >= target / timeConstant + drain;
  return { step, totalSteps, mode, ...settings, time, height, error, pump, requested, drain, integral, blocked,
    opening: pump / pumpMax, peak, overshoot: Math.max(0, peak - target), sustainable, limitedSeconds, history, reference };
}

export const sequencePhysicsModels = { feedbackTank };

const ink = '#293e34';
const copper = '#a56524';
const green = '#1e7164';
const muted = '#59726a';
const grid = '#d6cfba';
const chart = { left: 337, right: 649, top: 82, bottom: 252, max: 24 };
const tank = { x: 118, y: 72, width: 140, height: 211 };
let instance = 0;

const fmt = (value, digits = 1) => Number(value.toFixed(digits)).toString().replace('-', '−');
const svgText = (x,y,label,extra='') => '<text x="'+x+'" y="'+y+'" '+extra+'>'+label+'</text>';
const line = (x1,y1,x2,y2,stroke,extra='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+extra+'/>';
const rect = (x,y,width,height,rx,fill,extra='') => '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="'+rx+'" fill="'+fill+'" '+extra+'/>';
const circle = (x,y,r,fill,extra='') => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
const path = (d, stroke, extra='') => '<path d="'+d+'" stroke="'+stroke+'" '+extra+'/>';
const paint = (id, key) => 'url(#'+id+key+')';
const xAt = time => chart.left+(chart.right-chart.left)*time/duration;
const yAt = height => chart.bottom-(chart.bottom-chart.top)*height/chart.max;
const tankY = height => tank.y+tank.height-13-height*(tank.height-32)/chart.max;

function materials(id) {
  const gradient = (name, stops, extra = '') => '<linearGradient id="'+id+name+'" '+extra+'>'
    + stops.map(([at,color,opacity=1]) => '<stop offset="'+at+'" stop-color="'+color+'" stop-opacity="'+opacity+'"/>').join('')
    + '</linearGradient>';
  return '<defs>'
    + gradient('paper', [[0,'#fffaec'],[.56,'#f4eedc'],[1,'#eee6d2']], 'x1="0" x2="0" y2="1"')
    + gradient('brass', [[0,'#5e421c'],[.18,'#ab7639'],[.40,'#dba95e'],[.52,'#fff5c0'],[.62,'#a77531'],[.82,'#8b582d'],[1,'#5f4122']], 'x2="0" y2="1"')
    + gradient('brassVertical', [[0,'#715025'],[.26,'#b99458'],[.43,'#fbe2a0'],[.67,'#ac7c3f'],[1,'#634524']])
    + gradient('glass', [[0,'#a6b8a8',.53],[.21,'#ffffff',.5],[.38,'#eaf4df',.24],[.7,'#fff8dd',.13],[1,'#66846e',.48]])
    + gradient('liquid', [[0,'#5dad99',.86],[.4,'#2a8d80',.75],[1,'#1c675b',.91]], 'x1="0" x2="0" y2="1"')
    + gradient('waterGleam', [[0,'#c8fff1',.60],[.3,'#9bf4db',.13],[.7,'#72b7a0',.21],[1,'#c9f9db',.48]])
    + gradient('stand', [[0,'#dce5d0'],[.33,'#839287'],[1,'#3a554a']], 'x1="0" x2="0" y2="1"')
    + gradient('area', [[0,'#559e8f',.29],[1,'#64a593',.08]], 'x2="0" y2="1"')
    + '<clipPath id="'+id+'tank">'+rect(tank.x+4,tank.y+6,tank.width-8,tank.height-10,14,'white')+'</clipPath>'
    + '<pattern id="'+id+'texture" width="17" height="17" patternUnits="userSpaceOnUse">'
    + '<circle cx="4" cy="7" r=".65" fill="#705936" opacity=".16"/><circle cx="12" cy="15" r=".45" fill="#524628" opacity=".14"/></pattern>'
    + '</defs>';
}

function liquid(id,result) {
  const base = tankY(result.height);
  const phase = result.step * 0.46;
  const surface = Array.from({length:13}, (_, i) => {
    const x = tank.x + i * tank.width / 12;
    const y = base + (.5 + result.opening) * Math.sin(phase + i * .94);
    return [x, y].join(' ');
  }).join(' L');
  const lower = tank.y+tank.height+2;
  const bubbleCount = result.pump < 0.05 ? 0 : 7;
  const bubbles = Array.from({ length: bubbleCount }, (_, i) => {
    const x = tank.x+19+i*16.7+2*Math.sin(phase+i);
    const y = lower-5-((result.time*(2+result.pump*2.6)+i*11) % Math.max(1,lower-base-6));
    return circle(x,y,1.5+i%3*.4,'#efffe6','opacity="'+(.31+i%3*.13)+'"');
  }).join('');
  return '<g clip-path="'+paint(id,'tank')+'">'
    + path('M'+surface+' V'+lower+' H'+tank.x+'Z','none','fill="'+paint(id,'liquid')+'"')
    + path('M'+surface,'#edfce8','stroke-width="1.8" fill="none"')
    + rect(tank.x+8,base+4,tank.width-16,Math.max(0,lower-base-10),3,paint(id,'waterGleam'))
    + bubbles + '</g>';
}

function tankInstrument(id,result) {
  const brass = paint(id,'brass');
  const vertical = paint(id,'brassVertical');
  const inlet = 'M24 273V222Q24 207 38 207H118';
  const outlet = 'M258 264H279Q295 264 295 281V301';
  const tube = d => path(d,'#674b2d','stroke-width="17" fill="none"')
    + path(d,brass,'stroke-width="14" fill="none"')
    + path(d,'#f1d999','stroke-width="2" stroke-opacity=".67" transform="translate(0 -3)" fill="none"');
  const flowMarkers = (command,count,offset,y,width) => Array.from({length:count}, (_,i) => {
    const shift = ((i/count)+result.time*command*.33)%1;
    return circle(offset+shift*width,y,2.3,'#f5ffda','opacity="'+Math.min(.88,command*1.3)+'"');
  }).join('');
  const marks = [0,6,12,18,24].map(height => line(134,tankY(height),143,tankY(height),ink)
    + svgText(148,tankY(height)+4,height,'font-size="12"')).join('');
  const levelTarget = tankY(result.target);
  return '<g>'
    + '<ellipse cx="163" cy="303" rx="149" ry="12" fill="#594e34" opacity=".17"/>'
    + rect(14,292,285,11,4,paint(id,'stand'),'stroke="#3c5847"')
    + tube(inlet) + tube(outlet)
    + rect(59,186,35,43,8,vertical,'stroke="#6b5129"')
    + rect(65,173,23,13,4,brass,'stroke="#6b5129"')
    + rect(72,154,9,24,2,vertical,'stroke="#6b5129"')
    + '<ellipse cx="76" cy="155" rx="29" ry="7" fill="'+brass+'" stroke="#6b5129"/>'
    + '<ellipse cx="76" cy="153" rx="23" ry="3.1" fill="none" stroke="#f0d697" opacity=".66"/>'
    + circle(76,152,5,vertical,'stroke="#6b5129"')
    + flowMarkers(result.pump,4,31,207,83)
    + flowMarkers(result.height/timeConstant+result.drain,3,262,264,30)
    + rect(tank.x,tank.y,tank.width,tank.height,15,paint(id,'glass'),'stroke="#8e9e86" stroke-width="2"')
    + liquid(id,result)
    + rect(tank.x+6,tank.y+10,5,tank.height-24,2,'#ffffff','opacity=".52"')
    + rect(tank.x+tank.width-10,tank.y+13,4,tank.height-25,2,'#f5ffe8','opacity=".54"')
    + rect(115,72,146,12,4,brass,'stroke="#76562a"')
    + '<ellipse cx="188" cy="72" rx="73" ry="8" fill="'+brass+'" stroke="#76562a"/>'
    + rect(181,56,14,11,3,vertical,'stroke="#76562a"')
    + '<ellipse cx="188" cy="57" rx="13" ry="4" fill="'+brass+'" stroke="#76562a"/>'
    + rect(114,277,149,12,4,brass,'stroke="#76562a"')
    + '<ellipse cx="188" cy="279" rx="73" ry="5" fill="none" stroke="#e4c37e" opacity=".65"/>'
    + line(134,tankY(0),134,tankY(24),ink,'stroke-opacity=".68"') + marks
    + line(166,levelTarget,256,levelTarget,green,'stroke-width="1.7" stroke-dasharray="5 3"')
    + circle(255,levelTarget,3,'#367e67','stroke="#f5ffe8"')
    + svgText(26,185,'进水','font-size="13" font-weight="650"')
    + svgText(279,249,'排水','font-size="13" font-weight="650"')
    + svgText(197,100,'cm','font-size="12"')
    + svgText(187,272,fmt(result.height)+' cm','text-anchor="middle" font-weight="700" font-size="16" fill="#f1fff4" paint-order="stroke" stroke="#224c40" stroke-width="2.3"')
    + '</g>';
}

function historyPlot(id, result) {
  const axis = '#7e846e';
  const brass = paint(id,'brass');
  const cursor = xAt(result.time);
  const targetY = yAt(result.target);
  const peakY = yAt(result.height);
  const history = result.history.map(({time,height})=>[xAt(time),yAt(height)].join(',')).join(' ');
  const reference = result.reference?.map(({time,height})=>[xAt(time),yAt(height)].join(',')).join(' ');
  const pumps = result.history.map(({time,pump})=>[xAt(time),325-27*pump/result.pumpMax].join(',')).join(' ');
  const labels = { p:'比例 P', pi:'比例积分 PI', conditional:'PI 加条件积分' };
  const byHeight = [0,6,12,18,24].map(height => line(chart.left,yAt(height),chart.right,yAt(height),grid)
    + svgText(chart.left-9,yAt(height)+4,height,'text-anchor="end" font-size="13"')).join('');
  const byTime = [0,12,24,36,48,60].map(time => line(xAt(time),chart.top,xAt(time),chart.bottom,grid)
    + svgText(xAt(time),chart.bottom+18,time,'text-anchor="middle" font-size="13"')).join('');
  const pathX = xAt(disturbanceTime);
  const status = !result.sustainable ? '泵量不足' : result.blocked ? '限幅 · 积分暂停' : '';
  return '<g>'
    + svgText(333,34,'水位响应','font-size="20" font-weight="700"')
    + line(336,56,354,56,green,'stroke-width="3"') + svgText(360,61,labels[result.mode],'font-size="13"')
    + (reference ? line(474,56,492,56,copper,'stroke-width="2" stroke-dasharray="4 2"')
      + svgText(498,61,'纯比例对照','font-size="13"') : '')
    + line(585,56,603,56,muted,'stroke-width="2" stroke-dasharray="4 3"')
    + svgText(609,61,'目标','font-size="13"')
    + byHeight + byTime + line(chart.left,chart.top,chart.left,chart.bottom,axis)
    + line(chart.left,chart.bottom,chart.right,chart.bottom,axis)
    + svgText(chart.left-16,chart.top-8,'cm','text-anchor="end" font-size="12"')
    + svgText(chart.right+11,chart.bottom+18,'s','font-size="12"')
    + '<polygon points="'+chart.left+','+chart.bottom+' '+history+' '+cursor+','+chart.bottom+'" fill="'+paint(id,'area')+'"/>'
    + line(chart.left,targetY,chart.right,targetY,muted,'stroke-width="1.5" stroke-dasharray="5 4"')
    + line(pathX,chart.top,pathX,chart.bottom,'#a08154','stroke-dasharray="3 4"')
    + (result.disturbance > 0 ? svgText(pathX+4,chart.bottom-7,'加排流','font-size="12" fill="#6b552d"') : '')
    + (reference ? '<polyline points="'+reference+'" fill="none" stroke="'+copper+'" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="5 3"/>' : '')
    + '<polyline points="'+history+'" fill="none" stroke="'+green+'" stroke-width="3.3" stroke-linejoin="round"/>'
    + line(cursor,chart.top,cursor,chart.bottom,'#a9742b','stroke-width="1.65"')
    + circle(cursor,peakY,5.6,brass,'stroke="#fff7d9" stroke-width="1.7"')
    + svgText(chart.left,290,'泵量','font-weight="650" font-size="13"')
    + (status ? svgText(chart.right,290,status,'text-anchor="end" font-size="13" fill="#865523" font-weight="650"') : '')
    + line(chart.left,325,chart.right,325,grid)
    + line(chart.left,298,chart.right,298,grid,'stroke-dasharray="4 3"')
    + '<polyline points="'+pumps+'" fill="none" stroke="'+copper+'" stroke-width="2.4" stroke-linejoin="round"/>'
    + circle(cursor,325-27*result.opening,3.5,brass,'stroke="#faedd5"')
    + '</g>';
}

function feedbackVisual(_parameters, result) {
  const id = 'feedback-tank-'+ ++instance +'-';
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 675 343" role="img" aria-label="'
    + '时间 '+fmt(result.time)+' 秒，水位 '+fmt(result.height)+' 厘米，偏差 '+fmt(result.error)+' 厘米，泵量占上限 '+fmt(result.opening*100)+'%。">'
    + materials(id)
    + rect(0,0,675,343,11,paint(id,'paper'))
    + rect(0,0,675,343,11,paint(id,'texture'),'opacity=".45"')
    + '<g font-family="NotoSC, sans-serif" fill="'+ink+'">'
    + tankInstrument(id,result) + historyPlot(id,result)
    + '</g></svg>';
}

export const sequencePhysicsVisuals = { feedbackTank: feedbackVisual };
