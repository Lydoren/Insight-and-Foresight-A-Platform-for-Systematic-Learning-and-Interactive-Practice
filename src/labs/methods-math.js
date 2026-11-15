const framesPerTerm = 24;
const basis = [[1], [0, 1], [-0.5, 0, 1.5], [0, -1.5, 0, 2.5]];
const calibration = {
  drift: { label: '完整校准漂移', powers: [0.55, -0.05, -0.9, 1.75] },
  quadratic: { label: '仅到二次变化', powers: [0.65, 0.8, -1.05] },
  odd: { label: '两端反向漂移', powers: [0, -0.35, 0, 2] },
};
const defaults = { degree: 2, shape: 'drift' };

export const methodsMathDefinitions = {
  functionProjection: {
    subject: 'math',
    courseId: 'math-function-spaces',
    chapterId: 'math-function-spaces-best-approximation',
    label: '正交投影与最佳逼近',
    intro: '逐项积分，再观察每个正交分量怎样改变校准曲线。',
    instrument: true,
    controlReadout: projectionCoefficients,
    frameInterval: 48,
    fields: [['degree', '最高阶数', 0, 3, 1, defaults.degree, '阶']],
    select: ['shape', '目标曲线', Object.entries(calibration).map(([key,{label}]) => [key,label]), defaults.shape],
    presets: [
      ['线性近似', { degree: 1, shape: 'drift' }],
      ['二次近似', { ...defaults }],
      ['三次近似', { degree: 3, shape: 'drift' }],
    ],
    formula: 'cₖ=(2k+1)×½∫₋₁¹ f(x)Pₖ(x) dx。正交投影保留 c₀P₀ 到 c_dP_d，整段误差由未保留项计算。',
    assumption: 'x∈[−1,1]，按 ½dx 等权，目标曲线为合成校准数据。每项扫描从 −1 到 1，用多项式原函数精确取积分。扫描中的系数是部分积分，至右端才并入近似。L² 误差只计算已并入项，阴影表示差值带。',
    guide: '先对照线性和二次近似的残差。把目标曲线换成仅到二次的形状，解释三次项为何可能让计算次数增加但误差保持为零。',
    metrics: [['remainingError', '剩余 L² 误差', 'mV'], ['maximumError', '最大绝对误差', 'mV'], ['relativeError', '相对 L² 误差', '%']],
  },
};

function integer(value, min, max, fallback) {
  return Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
}

function polynomial(powers, x) {
  return powers.reduceRight((total, coefficient) => total * x + coefficient, 0);
}

function antiderivativeProduct(first, second) {
  const powers = Array(first.length + second.length).fill(0);
  for (const [i, a] of first.entries()) {
    for (const [j, b] of second.entries()) powers[i+j+1] += a * b / (i+j+1);
  }
  return powers;
}

function coefficient(integral, degree, x) {
  const value = (2 * degree + 1) * (polynomial(integral, x) - polynomial(integral, -1)) / 2;
  return Math.abs(value) < 1e-12 ? 0 : value;
}

function powerSum(terms) {
  const powers = [0, 0, 0, 0];
  for (const [index, term] of terms.entries()) {
    for (const [degree, factor] of basis[index].entries()) powers[degree] += term * factor;
  }
  return powers;
}

function maximumOnInterval(powers) {
  const [, linear, quadratic, cubic] = powers;
  const candidates = [-1, 1];
  const a = 3 * cubic, b = 2 * quadratic, discriminant = b * b - 4 * a * linear;
  if (a !== 0 && discriminant >= 0) {
    const root = Math.sqrt(discriminant);
    candidates.push((-b - root) / (2 * a), (-b + root) / (2 * a));
  } else if (a === 0 && b !== 0) {
    candidates.push(-linear / b);
  }
  return Math.max(...candidates.filter(x => x >= -1 && x <= 1).map(x => Math.abs(polynomial(powers, x))));
}

function functionProjection(parameters = {}, frame = 0) {
  const shape = Object.hasOwn(calibration, parameters.shape) ? parameters.shape : defaults.shape;
  const degree = integer(parameters.degree, 0, 3, defaults.degree);
  const totalSteps = (degree + 1) * framesPerTerm;
  const step = integer(frame, 0, totalSteps, 0);
  const completedCount = Math.floor(step / framesPerTerm);
  const targetPowers = calibration[shape].powers;
  const integrals = basis.map(powers => antiderivativeProduct(targetPowers, powers));
  const terms = integrals.map((integral, index) => coefficient(integral, index, 1));
  const energies = terms.map((value, index) => value * value / (2 * index + 1));
  const totalEnergy = energies.reduce((sum, value) => sum + value, 0);
  const remainingEnergy = energies.slice(completedCount).reduce((sum, value) => sum + value, 0);
  const projectionPowers = powerSum(terms.slice(0,completedCount));
  const residualPowers = powerSum(terms.map((term, index) => index < completedCount ? 0 : term));
  const maxExtent = Math.max(maximumOnInterval(powerSum(terms)), ...terms.map((_, i) => maximumOnInterval(powerSum(terms.slice(0, i)))));
  const pending = completedCount <= degree ? completedCount : null;
  const scanX = pending === null ? 1 : -1 + 2 * (step % framesPerTerm) / framesPerTerm;
  const runningCoefficient = pending === null ? null : coefficient(integrals[pending], pending, scanX);
  return {
    step, totalSteps, shape, degree, completedCount, targetPowers, terms, energies, pending, scanX, runningCoefficient,
    projectionPowers, residualPowers, maxExtent, totalEnergy,
    remainingError: Math.sqrt(remainingEnergy), maximumError: maximumOnInterval(residualPowers),
    relativeError: Math.sqrt(remainingEnergy / totalEnergy),
  };
}

export const methodsMathModels = { functionProjection };

const view = { left: 66, right: 531, top: 68, bottom: 274 };
const cream = '#f4eacf', green = '#a6e6a9', copper = '#ffc59f';
const subscripts = ['₀', '₁', '₂', '₃'];
const chartPoints = 128;
let instance = 0;

function decorativeRivet(x, y, id) {
  return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="url(#' + id
    + '-brass)" stroke="#593919"/><path d="M' + (x-2) + ' ' + (y+1.4) + 'l4 -2.8" stroke="#4f371d" stroke-width="1"/>';
}

function graphInstrument(id) {
  return '<defs><linearGradient id="'+id+'-brass" x2=".7" y2="1"><stop stop-color="#fff0b1"/>'
    + '<stop offset=".28" stop-color="#cc9c51"/><stop offset=".49" stop-color="#70481e"/>'
    + '<stop offset=".78" stop-color="#c99d54"/><stop offset="1" stop-color="#68451f"/></linearGradient>'
    + '<radialGradient id="'+id+'-board" cx=".5" cy=".23" r=".92"><stop stop-color="#263e31"/>'
    + '<stop offset="1" stop-color="#152d24"/></radialGradient>'
    + '<pattern id="'+id+'-grain" width="17" height="19" patternUnits="userSpaceOnUse">'
    + '<path d="M2 3h1M9 8h1m4 7h1m-11 1h.6" stroke="#d6e2bf" stroke-width=".55" opacity=".13"/></pattern>'
    + '<pattern id="'+id+'-difference" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">'
    + '<rect width="5" height="5" fill="#e7d4ac" opacity=".18"/><path d="M0 0v5" stroke="#f0d6b6" opacity=".37"/></pattern></defs>'
    + '<rect x="7" y="12" width="569" height="316" rx="18" fill="#a3814a" opacity=".25"/>'
    + '<rect x="5" y="6" width="570" height="316" rx="17" fill="url(#'+id+'-brass)" stroke="#725029" stroke-width="1.5"/>'
    + '<rect x="12" y="12" width="556" height="304" rx="12" fill="#493822" stroke="#f2d494" stroke-width="1.5"/>'
    + '<rect x="17" y="17" width="546" height="294" rx="9" fill="url(#'+id+'-board)"/>'
    + '<rect x="17" y="17" width="546" height="294" rx="9" fill="url(#'+id+'-grain)"/>'
    + decorativeRivet(14,16,id)+decorativeRivet(565,16,id)+decorativeRivet(14,312,id)+decorativeRivet(565,312,id);
}

const svgText = (x,y,value,style='') => '<text x="'+x+'" y="'+y+'" fill="'+cream+'" font-size="13" '+style+'>'+value+'</text>';
const railText = (x,y,value,style='') => '<text x="'+x+'" y="'+y+'" fill="#354438" font-size="13" '+style+'>'+value+'</text>';
const segment = (x1,y1,x2,y2,color,width=1,style='') => '<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" stroke="'+color+'" stroke-width="'+width+'" '+style+'/>';
const tick = value => Number(value.toFixed(2)).toString().replace('-','−');
const read = value => value.toFixed(3).replace('-','−');
const chartX = x => view.left + (x+1) * (view.right-view.left) / 2;

function graphAxes(limit, y) {
  const horizontal = Array.from({length: 2 * limit + 1}, (_, i) => i-limit).map(value =>
    segment(view.left,y(value),view.right,y(value),'#dce4cc',1,'opacity="'+(value === 0 ? '.42' : '.15')+'"')
    + svgText(view.left-9,y(value)+4,tick(value),'text-anchor="end"')).join('');
  const vertical = [-1,-.75,-.5,-.25,0,.25,.5,.75,1].map(value =>
    segment(chartX(value),view.top,chartX(value),view.bottom,'#dce4cc',1,'opacity="'+(value === 0 ? '.36' : '.13')+'"')
    + svgText(chartX(value),view.bottom+16,tick(value),'text-anchor="middle"')).join('');
  return horizontal + vertical + segment(view.left,view.top,view.left,view.bottom,cream,1.3)
    + segment(view.left,view.bottom,view.right,view.bottom,cream,1.3)
    + svgText(37,62,'mV') + svgText(view.right+11,view.bottom,'x');
}

function legend(id) {
  return segment(64,42,88,42,green,3,'stroke-linecap="round"') + svgText(96,47,'目标曲线')
    + segment(221,42,245,42,copper,3,'stroke-linecap="round"') + svgText(253,47,'已加入的近似')
    + '<rect x="413" y="35" width="23" height="13" fill="url(#'+id+'-difference)"/>'
    + svgText(444,47,'残差带');
}

function pairs(powers, y) {
  return Array.from({length:chartPoints+1},(_,i) => {
    const x = -1 + 2*i/chartPoints;
    return chartX(x).toFixed(1)+' '+y(polynomial(powers,x)).toFixed(1);
  });
}

function scanMarkup(result, y) {
  if (result.pending === null) return '';
  const x = chartX(result.scanX);
  const top = y(polynomial(result.targetPowers,result.scanX));
  const bottom = y(polynomial(result.projectionPowers,result.scanX));
  return '<rect x="'+view.left+'" y="'+view.top+'" width="'+(x-view.left)+'" height="'+(view.bottom-view.top)
    +'" fill="#86ae85" opacity=".09"/>'
    + segment(x,view.top,x,view.bottom,'#eed17f',1.4,'stroke-dasharray="4 4" opacity=".85"')
    + segment(x,top,x,bottom,'#f6de9e',2.2)
    + '<circle cx="'+x+'" cy="'+top+'" r="4.4" fill="'+green+'" stroke="#edf6dd" stroke-width="1.25"/>'
    + '<circle cx="'+x+'" cy="'+bottom+'" r="3.7" fill="'+copper+'" stroke="#f5e2bd" stroke-width="1.1"/>';
}

function projectionVisual(result) {
  const id = 'function-projection-' + (++instance);
  const limit = Math.max(1, Math.ceil(result.maxExtent * 1.025));
  const y = value => view.bottom-(value+limit)/(2*limit)*(view.bottom-view.top);
  const target = pairs(result.targetPowers, y);
  const current = pairs(result.projectionPowers,y);
  const pathStyle = ' fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"';
  const strip = result.pending === null ? '近似完成 · '+result.degree+' 阶'
    : '扫描 P'+subscripts[result.pending]+' · x = '+tick(result.scanX);
  return '<svg class="advanced-svg expansion-lab-plot" data-function-projection="" viewBox="0 0 580 331" role="img" aria-label="'
    + strip + '，已加入 '+result.completedCount+' 项，剩余二次平均误差 '+read(result.remainingError)+' 毫伏">'
    + graphInstrument(id)+legend(id)+graphAxes(limit,y)
    + '<path d="M'+target.join('L')+'L'+current.slice().reverse().join('L')+'Z" fill="url(#'+id+'-difference)"/>'
    + '<path d="M'+target.join('L')+'" stroke="'+green+'"'+pathStyle+ '/>'
    + '<path d="M'+current.join('L')+'" stroke="'+copper+'"'+pathStyle+ '/>'
    + scanMarkup(result,y)+svgText(view.left,302,strip,'font-weight="600"')
    + '</svg>';
}

function projectionCoefficients(result) {
  const scale = Math.max(1, Math.sqrt(7 * result.totalEnergy));
  const rows = result.terms.map((full, k) => {
    const added = k < result.completedCount;
    const active = k === result.pending;
    const position = 42 + k*27;
    const coefficient = added ? full : active ? result.runningCoefficient : null;
    const width = coefficient === null ? 0 : Math.abs(coefficient) * 36 / scale;
    const fill = active ? '#a26b25' : '#4b795d';
    const y = position-8;
    return (active ? '<rect x="1" y="'+(position-16)+'" width="217" height="25" rx="4" fill="#e9debc"/>' : '')
      + railText(10,position,'P'+subscripts[k],k <= result.degree ? 'font-weight="600"' : 'opacity=".63"')
      + railText(100,position,coefficient === null ? '—' : read(coefficient),'text-anchor="end"')
      + '<rect x="125" y="'+y+'" width="84" height="9" rx="3" fill="#d4d0be"/>'
      + '<rect x="'+(coefficient >= 0 ? 167 : 167-width)+'" y="'+y+'" width="'+width+'" height="9" rx="2" fill="'+fill+'"/>'
      + segment(167,y-3,167,y+12,'#53665a',1.2);
  });
  const description = result.terms.map((value,k) => k < result.completedCount ? 'P'+k+' 已加入，系数 '+read(value)
    : k === result.pending ? 'P'+k+' 扫描中，部分系数 '+read(result.runningCoefficient) : 'P'+k+' 未加入').join('，');
  return '<svg viewBox="0 0 220 136" width="100%" role="img" aria-label="正交系数，'+description+'">'
    + railText(7,18,'正交系数','style="font-size:15px" font-weight="700"') + rows.join('') + '</svg>';
}

export const methodsMathVisuals = {
  functionProjection: (_parameters, result) => projectionVisual(result),
};
