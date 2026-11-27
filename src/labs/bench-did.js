import { benchScene, benchText } from './bench-scene.js';

const baselinePeriod = 7;
const periods = 12;
const startControl = 18;
const startTreated = 26;
const commonTrend = 1;
const shockOptions = [['common','两组同受冲击'],['treatedOnly','仅实施组受冲击'],['none','无额外冲击']];

export const didDefinition = {
  subject: 'data',
  label: '双重差分与趋势偏差',
  courseId: 'data-causality',
  chapterId: 'causal-case',
  instrument: true,
  intro: '沿十二期观察两组变化，核对共同冲击何时能抵消，以及原有趋势差何时改变估计。',
  fields: [
    ['trendGap','原有趋势差',-2,2,.5,0,'min/期'],
    ['effect','教学设定的实施效果',-12,12,1,-4,'min'],
    ['shock','同期冲击',-6,6,1,3,'min'],
  ],
  select: ['shockMode','冲击范围',shockOptions,'common'],
  presets: [
    ['共同冲击可抵消',{trendGap:0,effect:-4,shock:3,shockMode:'common'}],
    ['原有趋势不平行',{trendGap:1,effect:-4,shock:3,shockMode:'common'}],
    ['仅实施组另有改变',{trendGap:0,effect:-4,shock:-3,shockMode:'treatedOnly'}],
  ],
  metrics: [['estimate','两组差分','min'],['effect','教学设定效果','min'],['bias','估计偏差','min']],
  frameInterval: 610,
  formula: '估计 =（实施组当期 − 该组基期）−（对照组当期 − 该组基期）。偏差 = 估计 − 教学设定的实施效果。',
  guide: '先播放共同冲击示例，再只改原有趋势差。找出估计从哪一期开始偏离教学设定值。随后恢复平行趋势，比较共同冲击与只影响实施组的冲击。',
  assumption: '两组均值由教学设定生成，第 7 期为基期，第 8 期起实施。额外冲击也从第 8 期起持续。每组原有趋势在全过程固定，没有随机抽样。图中模型的无实施路径可直接计算，实际应用中只能用资料论证其合理性。',
};

const bounded = (value,min,max,base) => Number.isFinite(value) ? Math.min(max,Math.max(min,value)) : base;
const format = value => value === null ? '—' : String(Number(value.toFixed(2)));

export function trendDifference(parameters = {}, frame = 0) {
  const trendGap = bounded(parameters.trendGap,-2,2,0);
  const selectedEffect = bounded(parameters.effect,-12,12,-4);
  const shock = bounded(parameters.shock,-6,6,3);
  const shockMode = shockOptions.some(([id])=>id===parameters.shockMode) ? parameters.shockMode : 'common';
  const step = Math.round(bounded(frame,0,periods,0));
  const observations = Array.from({length:step},(_,i)=>{
    const period = i+1;
    const elapsed = period-baselinePeriod;
    const after = elapsed>0;
    const control = startControl + commonTrend*elapsed + (after && shockMode==='common' ? shock : 0);
    const untreated = startTreated + (commonTrend+trendGap)*elapsed + (after && shockMode!=='none' ? shock : 0);
    return {period,control,treated:untreated+(after ? selectedEffect : 0),untreated};
  });
  let estimate = null;
  let effect = null;
  let bias = null;
  let lessonEstimate = null;
  let checks = [];
  let explanation = '从第 1 期开始记录。第 7 期为实施前的共同基期。';
  if (step>0 && step<baselinePeriod) {
    explanation = '目前只有实施前的观察。比较两条线的每期变化，第 8 期起才有实施后的差分。';
  } else if (step===baselinePeriod) {
    explanation = '已到基期。记录此时两组的起点，下一期进入实施阶段。';
  } else if (step>baselinePeriod) {
    const now = observations.at(-1);
    const base = observations[baselinePeriod-1];
    lessonEstimate = base.treated + now.control - base.control;
    estimate = now.treated - lessonEstimate;
    effect = now.treated - now.untreated;
    bias = estimate - effect;
    if (Math.abs(bias)<1e-10) bias = 0;
    checks = [{
      label:'估计偏差等于两条未实施路径之差',
      actual:bias, expected:now.untreated-lessonEstimate, pass:Math.abs(bias-(now.untreated-lessonEstimate))<1e-10,
    }];
    explanation = bias === 0
      ? '此期差分恰好等于教学设定效果。推进至其他时期，检查两条未实施路径是否一直重合。'
      : '同一日期，对照推出的未实施值和教学模型给出的未实施值出现差距。差距来自未处理趋势不同或冲击范围不同。';
  }
  return {step,totalSteps:periods,observations,estimate,effect,bias,lessonEstimate,checks,explanation};
}

const color = {treated:'#16746d',control:'#a16c1a',estimated:'#435f76',untreated:'#855261'};
const valueAt = (period,value) => [379+(period-1)*33.6,345-value*4.1];
const line = (x1,y1,x2,y2,attributes='') =>
  '<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attributes+'/>';
const point = (x,y,radius,fill) =>
  '<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="'+fill+'" stroke="#fffdf4" stroke-width="2"/>';
function groupLine(rows, key, ink) {
  const coordinates = rows.map(row=>valueAt(row.period,row[key]));
  if (!coordinates.length) return '';
  return '<polyline points="'+coordinates.map(pair=>pair.join(',')).join(' ')
    +'" fill="none" stroke="'+ink+'" stroke-width="3.4" stroke-linejoin="round"/>'
    + coordinates.map(([x,y],i)=>point(x,y,i===coordinates.length-1?6.5:4,ink)).join('');
}
function legend(x,y,text,ink,dashed=false) {
  return line(x,y-5,x+23,y-5,'stroke="'+ink+'" stroke-width="3"'+(dashed?' stroke-dasharray="5 4"':''))
    + benchText(x+29,y,text,'font-size="16"');
}
export function didVisual(_parameters, model) {
  const {step,observations,estimate,effect,bias,lessonEstimate} = model;
  const [startX,lowerY] = valueAt(1,0);
  const [rightX] = valueAt(periods,0);
  const boundary = valueAt(baselinePeriod+.5,0)[0];
  let chart = benchText(352,49,'平均排队时长 / min','font-size="21" font-weight="650"');
  for (const value of [0,15,30,45,60]) {
    const y = valueAt(1,value)[1];
    chart += line(startX,y,rightX,y,'stroke="#d7d1c3"')
      + benchText(startX-10,y+5,String(value),'text-anchor="end" font-size="15"');
  }
  chart += line(startX,99,startX,lowerY,'stroke="#716e63" stroke-width="1.4"')
    + line(startX,lowerY,rightX,lowerY,'stroke="#716e63" stroke-width="1.4"');
  for (const period of [1,3,5,7,8,10,12]) {
    const x = valueAt(period,0)[0];
    chart += line(x,lowerY,x,lowerY+5,'stroke="#716e63"')
      + benchText(x,lowerY+24,String(period),'text-anchor="middle" font-size="15"');
  }
  chart += line(boundary,95,boundary,lowerY,'stroke="#697770" stroke-width="1.7" stroke-dasharray="4 5"')
    + benchText(boundary+9,88,'第 8 期开始实施','font-size="16" font-weight="600"');
  if (estimate !== null) {
    const last = observations.at(-1);
    const baseline = observations[baselinePeriod-1];
    const reference = observations.slice(baselinePeriod-1).map(row=>({
      period:row.period, inferred:baseline.treated+row.control-baseline.control,
    }));
    const positions = key => reference.map((row,i)=>valueAt(row.period,key==='inferred'?row.inferred:observations[baselinePeriod-1+i].untreated));
    for (const [key,ink,pattern] of [['inferred',color.estimated,'7 4'],['untreated',color.untreated,'2 4']]){
      chart += '<polyline points="'+positions(key).map(pair=>pair.join(',')).join(' ')
        +'" fill="none" stroke="'+ink+'" stroke-width="2.8" stroke-dasharray="'+pattern+'"/>';
    }
    const x = valueAt(last.period,0)[0];
    chart += line(x,valueAt(last.period,lessonEstimate)[1],x,valueAt(last.period,last.treated)[1],
      'stroke="'+color.estimated+'" stroke-width="2"');
    chart += point(x,valueAt(last.period,lessonEstimate)[1],4,color.estimated);
  }
  chart += groupLine(observations,'control',color.control)
    + groupLine(observations,'treated',color.treated)
    + legend(367,396,'实施组',color.treated)
    + legend(514,396,'对照组',color.control);
  if (estimate !== null) {
    chart += legend(367,426,'对照推算的未实施',color.estimated,true)
      + legend(558,426,'模型的未实施',color.untreated,true);
  }
  const label = '双重差分，第 '+step+' 期。' + (estimate===null?'当前没有实施后估计。'
    :'两组差分 '+format(estimate)+' 分钟，教学设定 '+format(effect)+' 分钟，估计偏差 '+format(bias)+' 分钟。');
  return benchScene('trendDifference',{label,kicker:'观察时期',value:String(step),unit:'/ 12 期',detail:step<=baselinePeriod?'实施前':'实施后',drawing:chart});
}
