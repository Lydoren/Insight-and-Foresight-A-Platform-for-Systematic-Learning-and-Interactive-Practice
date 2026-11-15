const priors = {
  balanced: [2, 2],
  uniform: [1, 1],
  concentrated: [8, 8],
  favorable: [8, 2],
};

export const topicsDataDefinitions = {
  bayesianUpdate: {
    subject: 'data',
    courseId: 'data-bayesian-inference',
    chapterId: 'data-bayesian-inference-beta-updating',
    label: '先验与后验',
    intro: '逐条揭示设备检测结果，观察通过率分布怎样变化。',
    instrument: true,
    frameInterval: 340,
    fields: [['observations', '检测次数', 1, 20, 1, 10, '次'], ['passed', '通过数', 0, 10, 1, 8, '次']],
    fieldBounds: { passed: ({ observations }) => [0, observations] },
    select: ['prior', '先验', [['balanced','Beta(2, 2)'],['uniform','Beta(1, 1)'],['concentrated','Beta(8, 8)'],['favorable','Beta(8, 2)']], 'balanced'],
    presets: [
      ['弱先验', { prior:'balanced', observations:10, passed:8 }],
      ['相同均值的强先验', { prior:'concentrated', observations:10, passed:8 }],
      ['连续失败', { prior:'favorable', observations:10, passed:0 }],
    ],
    formula: '先验 Beta(a,b) 观察到 k 次通过与 f 次失败，得到 Beta(a+k,b+f)。下一台通过的预测概率为 (a+k)/(a+b+k+f)。',
    assumption: '使用合成数据。结果按可复算的固定顺序揭示，不作随机抽样。所有设备共享未知通过率，给定此通过率时各次检测相互独立。密度轴按当前参数下可达峰值固定，便于观察每步变化。',
    guide: '分别播放两个 0.5 均值的先验。用相同的十条记录对照两条曲线，再解释为什么本模型的后验均值与下一台通过概率相等。',
    metrics: [['priorMean', '先验均值', '%'], ['posteriorMean', '后验均值', '%'], ['nextPass', '下次通过概率', '%']],
  },
};

function whole(value, fallback, min, max) {
  const rounded = Number.isFinite(value) ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, rounded));
}

function bayesianUpdate(parameters = {}, frame = 0) {
  const [a, b] = Object.hasOwn(priors, parameters.prior) ? priors[parameters.prior] : priors.balanced;
  const totalSteps = whole(parameters.observations, 10, 1, 20);
  const count = whole(parameters.passed, 8, 0, totalSteps);
  const events = Array.from({ length: totalSteps }, (_, i) => (
    Math.round((i + 1) * count / totalSteps) > Math.round(i * count / totalSteps)
  ));
  const step = whole(frame, 0, 0, totalSteps);
  const successes = events.slice(0, step).filter(Boolean).length;
  const posterior = [a + successes, b + step - successes];
  const posteriorMean = posterior[0] / (a + b + step);
  return { step, totalSteps, events, prior: [a,b], posterior, priorMean:a/(a+b), posteriorMean, nextPass:posteriorMean };
}

export const topicsDataModels = { bayesianUpdate };

// The Beta density normalization below is exact up to floating point for the integer shape parameters used here.
const logFactorials = Array.from({ length: 44 }, (_, n) => {
  let sum = 0;
  for (let k = 2; k <= n; k++) sum += Math.log(k);
  return sum;
});

function density(a, b, t) {
  if (t <= 0) return a === 1 ? b : 0;
  if (t >= 1) return b === 1 ? a : 0;
  const logNorm = logFactorials[a + b - 1] - logFactorials[a - 1] - logFactorials[b - 1];
  return Math.exp(logNorm + (a - 1) * Math.log(t) + (b - 1) * Math.log1p(-t));
}

const teal = '#216c62', copper = '#a35d24', ink = '#203f36', lineColor = '#a5bfb0';
const label = (x,y,t,attributes='') => '<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="14" '+attributes+'>'+t+'</text>';
const line = (x1,y1,x2,y2,color,attributes='') => '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" '+attributes+'/>';
const center = 'text-anchor="middle"';
const end = 'text-anchor="end"';
const beta = values => 'Beta('+values.join(', ')+')';
const fixed = value => value.toFixed(3);
const coords = Array.from({ length: 121 }, (_, i) => i / 120);
let instance = 0;

function drawEvents(result) {
  const spacing = 460 / result.totalSteps;
  const width = Math.min(27, spacing - 4);
  return label(56,43,'设备检测','font-weight="700"')
    + result.events.map((passed, i) => {
      const drawn = i < result.step, active = i + 1 === result.step;
      const x = 144 + i * spacing, color = drawn ? (passed ? teal : copper) : '#d5e1d6';
      return '<rect x="'+x+'" y="25" width="'+width+'" height="25" rx="4" fill="'+color
        +'" stroke="'+(active ? '#f5c77e' : color)+'" stroke-width="'+(active ? 2.5 : 1)+'"/>'
        +(drawn ? '<path d="'+(passed ? 'M-5 0L-2 4L5 -4' : 'M-4 -4L4 4M-4 4L4 -4')+'" transform="translate('+(x+width/2)+' 37.5)" stroke="#fff9eb" stroke-width="1.65" stroke-linecap="round" fill="none"/>' : '');
    }).join('');
}

function bayesianVisual(_parameters, result) {
  const id = 'bayes-panel-' + (++instance);
  const x = t => 60 + t * 536;
  const paths = [];
  let a = result.prior[0], b = result.prior[1];
  for (const event of result.events) {
    if (event) a++;
    else b++;
    paths.push([a,b]);
  }
  const peak = ([a,b]) => density(a,b,a+b === 2 ? 0.5 : (a-1)/(a+b-2));
  const highest = Math.ceil(Math.max(...[result.prior,...paths].map(peak)) + 0.2);
  const y = value => 281 - value * 171 / highest;
  const curve = shape => coords.map((t,i) => (i ? 'L' : 'M')+x(t).toFixed(2)+' '+y(density(...shape,t)).toFixed(2)).join(' ');
  const posteriorPath = curve(result.posterior);
  const vertical = Array.from({ length: 11 }, (_, i) => i / 10).map(t =>
    line(x(t),110,x(t),281,lineColor,'stroke-opacity=".50"') + label(x(t),302,t.toFixed(1),center)).join('');
  const tickStep = highest > 6 ? 2 : 1;
  const ticks = Array.from({ length: Math.floor(highest/tickStep)+1 }, (_,i)=>i*tickStep);
  const horizontal = ticks.map(t => line(60,y(t),596,y(t),lineColor,'stroke-opacity=".65"') + label(52,y(t)+4,t,end)).join('');
  const meanX = x(result.posteriorMean);
  return '<svg class="advanced-svg expansion-lab-plot" viewBox="0 0 640 330" role="img" aria-label="已揭示 '+result.step+' 次。先验 '
    +beta(result.prior)+'，后验 '+beta(result.posterior)+'，下次通过概率 '+fixed(result.nextPass)+'。">'
    +'<defs><linearGradient id="'+id+'-paper" x2="1" y2="1"><stop stop-color="#fbf8ea"/><stop offset="1" stop-color="#dfebe1"/></linearGradient>'
    +'<linearGradient id="'+id+'-ink" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#96c2ac" stop-opacity=".83"/><stop offset="1" stop-color="#d8e7d9" stop-opacity=".44"/></linearGradient></defs>'
    +'<rect width="640" height="330" rx="10" fill="url(#'+id+'-paper)"/>'
    +drawEvents(result)+line(55,61,598,61,lineColor)
    +line(60,84,83,84,teal,'stroke-width="2" stroke-dasharray="5 4"')+label(90,89,'先验 '+beta(result.prior))
    +line(248,84,270,84,copper,'stroke-width="3"')+label(277,89,'后验 '+beta(result.posterior),'font-weight="600"')
    +line(457,84,475,84,'#594738','stroke-width="2"')+label(482,89,'后验均值 '+fixed(result.posteriorMean))
    +vertical+horizontal+'<path d="'+posteriorPath+'L596 281L60 281Z" fill="url(#'+id+'-ink)"/>'
    +line(60,110,60,281,ink)+line(60,281,596,281,ink)
    +'<path d="'+curve(result.prior)+'" fill="none" stroke="'+teal+'" stroke-width="2.2" stroke-dasharray="5 4"/>'
    +'<path d="'+posteriorPath+'" fill="none" stroke="'+copper+'" stroke-width="3" stroke-linecap="round"/>'
    +line(meanX,y(density(...result.posterior,result.posteriorMean)),meanX,281,'#594738','stroke-width="1.5"')
    +label(28,196,'概率密度',center+' transform="rotate(-90 28 196)"')
    +label(328,321,'设备通过率 θ',center)+'</svg>';
}

export const topicsDataVisuals = { bayesianUpdate: bayesianVisual };
