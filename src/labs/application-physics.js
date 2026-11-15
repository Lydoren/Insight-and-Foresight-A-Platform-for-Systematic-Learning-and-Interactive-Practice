const rydbergHydrogen = 1.0967758e7; // m⁻¹, reduced-mass approximation for ¹H
const electronVoltNanometres = 1239.841984;
const totalSteps = 146;
const series = {
  lyman: { lower: 1, name: '莱曼系列', band: '紫外 · 示意色', from: 90, to: 128 },
  balmer: { lower: 2, name: '巴耳末系列', band: '可见与近紫外', from: 365, to: 688 },
  paschen: { lower: 3, name: '帕邢系列', band: '红外 · 示意色', from: 800, to: 1950 },
};

export const applicationPhysicsDefinitions = {
  hydrogenSpectrum: {
    subject: 'physics',
    label: '氢原子能级与谱线',
    intro: '移动扫描线，对照跃迁能级、真空波长和谱线展宽。',
    courseId: 'physics-atomic-spectra',
    chapterId: 'physics-atomic-spectra-hydrogen-lines',
    instrument: true,
    frameInterval: 68,
    fields: [
      ['highest', '最高上能级 n', 5, 12, 1, 8, ''],
      ['width', '半高全宽', 1, 24, 1, 8, 'nm'],
    ],
    select: ['series', '谱线系列', [
      ['balmer','巴耳末 · n下=2'],
      ['lyman','莱曼 · n下=1'],
      ['paschen','帕邢 · n下=3'],
    ], 'balmer'],
    presets: [
      ['高分辨巴耳末', { highest:10, width:2, series:'balmer' }],
      ['峰线重叠', { highest:10, width:20, series:'balmer' }],
      ['莱曼紫外', { highest:8, width:2, series:'lyman' }],
      ['帕邢红外', { highest:8, width:18, series:'paschen' }],
    ],
    formula: 'Eₙ=−hcR_H/n²，真空波长 λ=[R_H(1/n下²−1/n上²)]⁻¹。每条峰的模拟响应为 A·exp[−4ln2·((λ−λ中心)/FWHM)²]。',
    assumption: '使用氢原子的简化能级模型，忽略精细结构、超精细结构和外界扰动。纵轴为示意归一化信号。每条峰的幅值按上能级减小，仅用来帮助看出重叠，不能作为实际灯谱强度。紫外与红外用示意色。扫描进度代表波长坐标。',
    guide: '暂停在一条候选谱线附近，核对能级差与波长。保持最高能级相同，对比高分辨和峰线重叠两种预设。',
    metrics: [
      ['wavelength', '扫描波长', 'nm'],
      ['lineWavelength', '邻近谱线波长', 'nm'],
      ['photonEnergy', '该跃迁能量', 'eV'],
    ],
  },
};

function bounded(value, minimum, maximum, fallback) {
  return Number.isFinite(value) ? Math.min(maximum, Math.max(minimum, value)) : fallback;
}

function levelEnergy(n) {
  return -electronVoltNanometres * (rydbergHydrogen / 1e9) / n**2;
}

function seriesLines(lower, highest) {
  const energy = levelEnergy(lower);
  return Array.from({ length: highest - lower }, (_, index) => {
    const upper = lower + index + 1;
    const difference = levelEnergy(upper) - energy;
    return {
      lower, upper, energy: difference,
      wavelength: electronVoltNanometres / difference,
      strength: ((lower+1)/upper)**2,
    };
  });
}

function lineSignal(line, wavelength, width) {
  return line.strength * Math.exp(-4 * Math.LN2 * ((wavelength - line.wavelength)/width)**2);
}

function spectrumSignal(lines, wavelength, width) {
  return lines.reduce((total, line) => total + lineSignal(line, wavelength, width), 0);
}

function hydrogenSpectrum(parameters = {}, frame = 0) {
  const band = Object.hasOwn(series, parameters.series) ? series[parameters.series] : series.balmer;
  const highest = Math.round(bounded(parameters.highest, 5, 12, 8));
  const width = bounded(parameters.width, 1, 24, 8);
  const step = Math.round(bounded(frame, 0, totalSteps, 0));
  const wavelength = band.from + (band.to-band.from) * step/totalSteps;
  const lines = seriesLines(band.lower, highest);
  const closest = lines.reduce((best, line) =>
    Math.abs(line.wavelength - wavelength) < Math.abs(best.wavelength - wavelength) ? line : best);
  return {
    step, totalSteps, band, highest, width, wavelength, lines, closest,
    signal: spectrumSignal(lines, wavelength, width),
    proximity: lineSignal(closest, wavelength, width)/closest.strength,
    lineWavelength: closest.wavelength, photonEnergy: closest.energy,
  };
}

export const applicationPhysicsModels = { hydrogenSpectrum };

const cream = '#f4e7c5';
const soft = '#cbd7e4';
const gold = '#ffd379';
const center = 'text-anchor="middle"';
const end = 'text-anchor="end"';
let instance = 0;

const fmt=(number,places=2)=>number.toFixed(places);
const rect=(x,y,width,height,r,attrs='')=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="'+r+'" '+attrs+'/>';
const line=(x1,y1,x2,y2,attrs)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
const text=(x,y,t,attrs='')=>'<text x="'+x+'" y="'+y+'" fill="'+cream+'" '+(attrs.includes('font-size=')?'':'font-size="14" ')+attrs+'>'+t+'</text>';
const paint=(id,name)=>'url(#'+id+name+')';

function materials(id) {
  const linear = (name,stops,direction='x2="0" y2="1"') => '<linearGradient id="'+id+name+'" '+direction+'>'
    +stops.map(([position,color])=>'<stop offset="'+position+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
  return '<defs>'
    +linear('brass',[[0,'#f9e5a3'],[.19,'#98713d'],[.44,'#fff1be'],[.67,'#aa7434'],[1,'#775637']],'x2="1" y2="1"')
    +linear('well',[[0,'#142739'],[.52,'#0e2033'],[1,'#071523']],'x2="1" y2="1"')
    +linear('detector',[[0,'#030709'],[.53,'#081015'],[1,'#020408']])
    +'<pattern id="'+id+'grain" width="13" height="11" patternUnits="userSpaceOnUse"><circle cx="1" cy="3" r=".5" fill="#c2d9ef" opacity=".13"/><circle cx="10" cy="8" r=".45" fill="#0b121b" opacity=".8"/></pattern>'
    +'<marker id="'+id+'head" markerWidth="8" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0 0L8 3.5L0 7Z" fill="#efd391"/></marker>'
    +'<filter id="'+id+'emission" x="-150%" y="-80%" width="400%" height="260%"><feGaussianBlur stdDeviation="3.2"/></filter>'
    +'</defs>';
}

function instrumentCase(id) {
  const rim = rect(9,9,662,340,17,'fill="'+paint(id,'brass')+'" stroke="#77562b" stroke-width="1.2"')
    +rect(13,13,654,332,15,'fill="#756043" stroke="#fff0be" stroke-width="1.4"')
    +rect(19,19,642,320,12,'fill="'+paint(id,'well')+'" stroke="#d7ac62" stroke-width="1.2"')
    +rect(19,19,642,320,12,'fill="'+paint(id,'grain')+'" opacity=".65"');
  const screws = [[19,20],[660,20],[19,338],[660,338]].map(([x,y])=>
    '<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+paint(id,'brass')+'" stroke="#4d371d"/>'
    +line(x-2.7,y+2,x+2.7,y-2,'stroke="#6e5330" stroke-width="1.3"')).join('');
  return rim+screws+line(300,31,300,326,'stroke="#8fa1b2" stroke-opacity=".33"');
}

// Spread the crowded upper energies while retaining a separate linear scale below n=2.
function energyY(energy) {
  return energy >= -3.4 ? 64 - energy*122/3.4 : 186 + (-energy-3.4)*120/10.2;
}

function spectralColor(wavelength, lower) {
  if (lower===1 || wavelength<380) return '#bda6ff';
  if (lower===3) return '#ffae68';
  if (wavelength<426) return '#a67bff';
  if (wavelength<455) return '#6c91ff';
  if (wavelength<500) return '#4eeaee';
  return '#ff7659';
}

function levelPanel(id,result) {
  const { lower,upper,wavelength:lineWavelength } = result.closest;
  const upperY = energyY(levelEnergy(upper)), lowerY = energyY(levelEnergy(lower));
  const transitionColor=spectralColor(lineWavelength,lower);
  const ticks = [1,2,3,4].map(n=> {
    const energy=levelEnergy(n), y=energyY(energy);
    const highlight=n===lower||n===upper;
    return text(77,y+4,fmt(energy),end+' font-size="13"')
      +line(88,y,187,y,'stroke="'+(highlight?gold:soft)+'" stroke-width="'+(highlight?2:1)+'"')
      +text(199,y+4,'n = '+n,'font-weight="'+(highlight?700:400)+'"');
  }).join('');
  const almost = result.proximity;
  const pulseY = upperY+(lowerY-upperY)*(.20+.68*almost);
  const photonX = 189, photonY = Math.min(324, lowerY+22);
  const wave = 'M'+photonX+' '+photonY+'q4 -8 8 0t8 0t8 0t8 0t8 0t8 0';
  return text(44,44,'能级 / eV','font-weight="700"')
    +text(226,44,'分段刻度',end+' opacity=".7" font-size="12"')
    +line(88,319,88,54,'stroke="#d5dfeb" stroke-width="1.2" marker-end="'+paint(id,'head')+'"')
    +line(88,64,188,64,'stroke="#dce5ee" stroke-opacity=".75" stroke-dasharray="5 4"')
    +text(77,68,'0.00',end+' font-size="13"')+text(199,68,'电离边缘','font-size="12"')
    +ticks
    +(upper>4?line(88,upperY,187,upperY,'stroke="'+gold+'" stroke-width="1.6" opacity=".85"'):'')
    +line(134,upperY+2,134,lowerY-4,'stroke="'+gold+'" stroke-width="2" stroke-opacity=".78" marker-end="'+paint(id,'head')+'"')
    +'<circle cx="134" cy="'+pulseY+'" r="'+(3+almost*2)+'" fill="'+gold+'" opacity="'+(.30+.65*almost)+'"/>'
    +'<circle cx="134" cy="'+lowerY+'" r="6" fill="'+transitionColor+'" filter="'+paint(id,'emission')+'" opacity="'+almost+'"/>'
    +'<path d="'+wave+'" fill="none" stroke="'+transitionColor+'" stroke-width="5" filter="'+paint(id,'emission')+'" opacity="'+(almost*.8)+'"/>'
    +'<path d="'+wave+'" fill="none" stroke="'+transitionColor+'" stroke-width="2" opacity="'+(.28+almost*.72)+'"/>'
    +text(152,273,'邻近参考跃迁','font-size="12" opacity=".82"')
    +text(152,293,'n = '+upper+' → '+lower,'font-size="16" font-weight="700"');
}

const ranges = {
  1:[90,100,110,120],
  2:[400,450,500,550,600,650],
  3:[800,1000,1200,1400,1600,1800],
};

function wavelengthPanel(id,result) {
  const { band,lines,closest,wavelength,step,totalSteps,width }=result;
  const left=326,right=643,top=70,bottom=143;
  const px=value=>left+(value-band.from)/(band.to-band.from)*(right-left);
  const active = px(wavelength);
  const strip=rect(left,top,right-left,bottom-top,4,'fill="'+paint(id,'detector')+'" stroke="#91a2b0" stroke-opacity=".69"');
  const bars=lines.map(item=>{
    const x=px(item.wavelength), color=spectralColor(item.wavelength,band.lower);
    const ht=16+item.strength*40;
    return line(x,bottom-5-ht,x,bottom-5,'stroke="'+color+'" stroke-width="7" opacity=".78" filter="'+paint(id,'emission')+'"')
      +line(x,bottom-5-ht,x,bottom-5,'stroke="'+color+'" stroke-width="2" opacity=".9"');
  }).join('');
  const coordinates=ranges[band.lower].map(value=>
    line(px(value),bottom,px(value),bottom+5,'stroke="#b6c4d5" stroke-width="1"')
    +text(px(value),bottom+18,value,center+' font-size="12"')).join('');
  const renderedSamples = Math.max(1,Math.round(step/totalSteps*500));
  const trace = Array.from({length:renderedSamples+1},(_,i)=>{
    const value=band.from+(wavelength-band.from)*i/renderedSamples;
    const signal=spectrumSignal(lines,value,width);
    return (i===0?'M':'L')+fmt(px(value))+' '+fmt(bottom-5-32*Math.min(signal,1.9));
  }).join('');
  const recent = lines.slice(0,4);
  if (!recent.includes(closest)) recent[3] = closest;
  const rows=recent.reverse().map((item,index)=>{
    const y=232+21*index;
    const color=spectralColor(item.wavelength,band.lower);
    const active=item===closest;
    return (active?rect(328,y-15,313,21,3,'fill="#7c5b2e" fill-opacity=".78"'):line(330,y+6,640,y+6,'stroke="#879aac" stroke-opacity=".25"'))
      +'<circle cx="350" cy="'+(y-4)+'" r="3.5" fill="'+color+'"/>'
      +text(363,y,item.upper+' → '+item.lower,'font-weight="'+(active?700:400)+'"')
      +text(625,y,fmt(item.wavelength,1)+' nm',end+' font-variant-numeric="tabular-nums"');
  }).join('');
  return text(326,44,band.name,'font-size="16" font-weight="700"')
    +text(643,44,band.band,end+' font-size="12"')
    +strip+bars+'<path d="'+trace+'" fill="none" stroke="#c6e7f7" stroke-opacity=".75" stroke-width="1.2"/>'
    +line(active,top-4,active,bottom,'stroke="#ffe1a0" stroke-width="1.5"')
    +'<path d="M'+(active-4)+' '+(top-7)+'h8l-4 5Z" fill="'+gold+'"/>'
    +coordinates+text(485,177,'真空波长 / nm',center+' font-size="12"')
    +rect(326,190,317,121,6,'fill="#182d40" fill-opacity=".64" stroke="#8398aa" stroke-opacity=".55"')
    +text(346,209,'邻近与主要跃迁','font-size="13" font-weight="700"')
    +text(625,209,'谱线波长',end+' font-size="13" font-weight="700"')
    +line(330,216,639,216,'stroke="#99afbf" stroke-opacity=".46"')
    +rows;
}

function opticalSpectrometer(_parameters,result) {
  const id='atomic-spectrum-'+(++instance)+'-';
  const { upper,lower }=result.closest;
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 680 360" role="img" aria-label="'
    +result.band.name+'，扫描 '+fmt(result.wavelength)+' 纳米，邻近 n='+upper+' 到 '+lower+'，对应 '
    +fmt(result.lineWavelength)+' 纳米与 '+fmt(result.photonEnergy,3)+' 电子伏特。">'
    +materials(id)+instrumentCase(id)+levelPanel(id,result)+wavelengthPanel(id,result)+'</svg>';
}

export const applicationPhysicsVisuals = { hydrogenSpectrum: opticalSpectrometer };
