import { benchScene, benchText } from './bench-scene.js';

const deviations=[2,4,4,6,8,7,9,7,11,12,12,10];
const baselines={zero:0,million:1e6,hundredMillion:1e8,billion:1e9};
const readable=value=>value===null?'未定义':Number(value.toPrecision(5)).toString();
const stableInk='#216f64';
const squareInk='#a96730';
const chartGrid='#cbc9bb';

export const onlineVarianceDefinition = {
  subject:'data',
  label:'逐笔更新均值与方差',
  courseId:'data-pipeline',
  chapterId:'data-pipeline-partition-aggregate',
  instrument:true,
  intro:'每来一条观测就更新均值和 M₂。把同一批波动平移到很大的基准附近，观察两种算法的差别。',
  fields:[['count','观测数',4,12,1,12,'条']],
  select:['baseline','读数基准',[['zero','0'],['million','100 万'],['hundredMillion','1 亿'],['billion','10 亿']],'hundredMillion'],
  presets:[['无偏移',{baseline:'zero'}],['高基准',{baseline:'billion'}]],
  metrics:[['count','已读取','条'],['mean','当前均值',''],['stable','递推样本方差',''],['direct','平方和相减','']],
  frameInterval:600,
  formula:'δ=xₙ−μₙ₋₁，μₙ=μₙ₋₁+δ/n，M₂ₙ=M₂ₙ₋₁+δ(xₙ−μₙ)。样本方差=M₂ₙ/(n−1)。',
  assumption:'固定原始波动序列。递推在减去给定基准后的坐标中计算，平方和方法使用未减基准的观测。使用浏览器双精度浮点数，直接法若返回零或负值，保留真实计算结果。少于两条观测时样本方差未定义。',
  guide:'先在基准为 0 时检查两路结果，再把基准改成 1 亿或 10 亿。对照两条曲线。哪条被舍入影响？误差为何会变大？',
};

export function onlineVariance(parameters={},frame=0) {
  const baseline=Object.hasOwn(baselines,parameters.baseline)?baselines[parameters.baseline]:baselines.hundredMillion;
  const totalSteps=Number.isFinite(parameters.count)?Math.max(4,Math.min(deviations.length,Math.round(parameters.count))):deviations.length;
  const step=Number.isFinite(frame)?Math.max(0,Math.min(totalSteps,Math.round(frame))):0;
  const history=[];
  let meanOffset=0,m2=0,sum=0,sumSquares=0;
  for (let index=0;index<step;index++) {
    const count=index+1;
    const observation=baseline+deviations[index];
    const centered=observation-baseline;
    const delta=centered-meanOffset;
    meanOffset+=delta/count;
    m2+=delta*(centered-meanOffset);
    sum+=observation;
    sumSquares+=observation*observation;
    const stable=count<2?null:m2/(count-1);
    const direct=count<2?null:(sumSquares-(sum/count)*sum)/(count-1);
    history.push({count,observation,centered,meanOffset,m2,delta,stable,direct});
  }
  const latest=history.at(-1);
  const stable=latest?.stable??null, direct=latest?.direct??null;
  const mean=latest?baseline+latest.meanOffset:null;
  const independent=step<2?null:history.reduce((total,p)=>total+(p.centered-meanOffset)**2,0)/(step-1);
  const checks=independent===null?[]:[
    {label:'递推对照中心化两遍法',actual:stable,expected:independent,pass:Math.abs(stable-independent)<1e-10},
  ];
  let explanation='尚未读取观测。播放后逐笔比较读数和离差。';
  if (latest) {
    explanation='本步观测 '+latest.observation+'。相对基准的均值为 '+readable(meanOffset)
      +'，离差平方和 M₂ = '+readable(m2)+'。';
    if (step===1) explanation+=' 样本方差至少需要两个观测。';
    else if (Math.abs(stable-direct)>1e-8) {
      explanation+=' 直接平方和方法给出 '+readable(direct)+'，与按中心差递推的 '+readable(stable)+' 不同。';
    }
  }
  return {baseline,step,totalSteps,count:step,history,mean,m2,stable,direct,checks,explanation};
}

function chartPath(points, x, y, color, dashed=false) {
  const shape=points.map(([a,b],index)=>(index?'L':'M')+x(a)+' '+y(b)).join(' ');
  return shape?'<path d="'+shape+'" fill="none" stroke="'+color+'" stroke-width="2.8" stroke-linecap="round"'
    +(dashed?' stroke-dasharray="7 4"':'')+'/>':'';
}

function observationChart(model) {
  const x=count=>415+count/model.totalSteps*350;
  const y=value=>200-value/12*148;
  const grid=[0,4,8,12].map(value=>'<path d="M415 '+y(value)+'h350" stroke="'+chartGrid+'"/>'+benchText(407,y(value)+5,value,'font-size="16" text-anchor="end"')).join('');
  const mean=model.history.map(p=>[p.count,p.meanOffset]);
  const observed=model.history.map(({count,centered},index)=>'<circle cx="'+x(count)+'" cy="'+y(centered)+'" r="'+(index===model.step-1?'6':'4')+'" fill="'+stableInk+'" stroke="#fffaf1" stroke-width="1"/>').join('');
  return benchText(399,33,'相对基准的观测与均值','font-size="19" font-weight="640"')+grid
    +'<path d="M415 51v149h350" fill="none" stroke="#5a6255"/>'
    +chartPath(mean,x,y,squareInk,true)+observed
    +benchText(415,223,'0','font-size="16" text-anchor="middle"')
    +benchText(765,223,model.totalSteps+' 条','font-size="16" text-anchor="end"');
}

function varianceChart(model, field, title, x1, lo, hi, color) {
  const x=value=>x1+value/model.totalSteps*151;
  const y=value=>411-(value-lo)/(hi-lo)*120;
  const pos=y(0);
  const points=model.history.filter(p=>p[field]!==null).map(p=>[p.count,p[field]]);
  const latest=points.at(-1);
  return benchText(x1-2,274,title,'font-size="16" font-weight="650" fill="'+color+'"')
    +'<path d="M'+x1+' 291v120h151" fill="none" stroke="#5a6255"/>'
    +'<path d="M'+x1+' '+pos+'h151" stroke="'+chartGrid+'" stroke-dasharray="4 5"/>'
    +chartPath(points,x,y,color)
    +(latest?'<circle cx="'+x(latest[0])+'" cy="'+y(latest[1])+'" r="4.5" fill="'+color+'"/>':'')
    +benchText(x1,435,readable(latest?.[1]??null),'font-size="18" fill="'+color+'" font-weight="640"');
}

export function onlineVarianceVisual(_,model) {
  const finite=model.history.flatMap(p=>[p.stable,p.direct]).filter(Number.isFinite);
  const lo=Math.min(0,...finite),hi=Math.max(1,...finite);
  const drawing=observationChart(model)
    +benchText(398,251,'样本方差 · 两图同尺度','font-size="17"')
    +varianceChart(model,'stable','中心差递推',420,lo,hi,stableInk)
    +varianceChart(model,'direct','直接平方和相减',620,lo,hi,squareInk)
    +benchText(412,297,readable(hi),'font-size="15" text-anchor="end"')
    +benchText(412,416,readable(lo),'font-size="15" text-anchor="end"');
  return benchScene('onlineVariance',{
    label:'第 '+model.step+' 条观测。'+model.explanation,
    kicker:'中心差递推方差',value:readable(model.stable),unit:'已读 '+model.step+' 条',
    detail:'基准 '+readable(model.baseline),
    drawing,
  });
}
