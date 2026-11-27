import { benchScene, benchText } from './bench-scene.js';

const sampleCount = 1000;
const lastFrame = 5;
const baseRecall = 85;
const baseFalseRate = 10;

export const priorShiftDefinition = {
  subject: 'data',
  label: '正例比例变化与可信度',
  courseId: 'data-classification',
  chapterId: 'data-classification-transfer',
  instrument: true,
  intro: '拆出真预警和假预警，观察换一批设备后同一条预警有多可信。',
  fields: [
    ['prevalence','真实故障比例',0,50,1,20,'%'],
    ['recall','召回率',0,100,5,baseRecall,'%'],
    ['falseRate','误报率',0,40,5,baseFalseRate,'%'],
  ],
  presets: [
    ['原批次',{prevalence:20,recall:85,falseRate:10}],
    ['真实故障更少',{prevalence:2,recall:85,falseRate:10}],
    ['设备来源也改变',{prevalence:2,recall:60,falseRate:20}],
  ],
  metrics: [['ppv','预警可信度','%'],['trueAlerts','真预警','条'],['falseAlerts','假预警','条']],
  frameInterval: 590,
  formula: 'PPV = 真预警 ÷（真预警 + 假预警）。分母为零时没有可核对的可信度。',
  assumption: '每 1000 条为一个教学批次，按给定概率计算预期计数，允许出现小数。原条件率是召回率 85%、误报率 10%，切换来源后这两项也可能改变。',
  guide: '先固定原批次读数，把真实故障比例改为 2%。随后载入设备来源也改变的预设，观察用旧的两项条件率会把可信度估高多少。',
};

function percentage(value,fallback,cap) {
  return Number.isFinite(value)?Math.max(0,Math.min(cap,value)):fallback;
}

const rounded = value => value===null?'—':String(Number(value.toFixed(2)));
const percentageText = fraction => rounded(fraction*100)+'%';
const predictiveValue = (trueAlerts,falseAlerts) => trueAlerts+falseAlerts===0
  ? null
  : trueAlerts/(trueAlerts+falseAlerts);

export function priorShift(parameters={},frame=0) {
  const prevalence=percentage(parameters.prevalence,20,50);
  const recall=percentage(parameters.recall,baseRecall,100);
  const falseRate=percentage(parameters.falseRate,baseFalseRate,40);
  const step=Number.isFinite(frame)?Math.max(0,Math.min(lastFrame,Math.round(frame))):0;
  const positive=step>=1?sampleCount*prevalence/100:null;
  const negative=step>=1?sampleCount-positive:null;
  const trueAlerts=step>=2?positive*recall/100:null;
  const missed=step>=2?positive-trueAlerts:null;
  const falseAlerts=step>=3?negative*falseRate/100:null;
  const correctSilence=step>=3?negative-falseAlerts:null;
  const allAlerts=step>=4?trueAlerts+falseAlerts:null;
  const noAlerts=step>=4?missed+correctSilence:null;
  const ppv=step>=4?predictiveValue(trueAlerts,falseAlerts):null;
  const reference=step===lastFrame?predictiveValue(positive*baseRecall/100,negative*baseFalseRate/100):null;
  const difference=ppv===null||reference===null?null:ppv-reference;
  const checks=step<4?[]:[{
    label:'分类结果合计等于原批次',
    actual:allAlerts+noAlerts,
    expected:sampleCount,
    pass:Math.abs(allAlerts+noAlerts-sampleCount)<1e-9,
  }];
  const explanations=[
    '先设定真实故障比例与两项条件率。播放后按真实类别拆分 1000 条记录。',
    '把全部记录按实际故障和实际正常分开。两组共同构成全部 1000 条记录。',
    '只在真实故障组应用召回率。其余故障留在未预警这一格。',
    '只在实际正常组应用误报率。真预警与假预警即将合并统计。',
    allAlerts===0?'没有记录触发预警，预警可信度缺少分母。':'预警可信度以全部预警为分母。核对这一列真、假预警的数量。',
    difference===null?'缺少分母时，不计算两种口径的可信度差。'
      :Math.abs(difference)<1e-9?'按当前批次的故障比例，旧条件率与当前条件算出相同可信度。再试设备来源也改变的条件。'
      :'固定同一批次的真实故障比例，用旧条件率估算是 '+percentageText(reference)+'，用当前条件则为 '+percentageText(ppv)+'。',
  ];
  return {step,totalSteps:lastFrame,prevalence,recall,falseRate,positive,negative,trueAlerts,missed,falseAlerts,
    correctSilence,allAlerts,noAlerts,ppv,reference,difference,checks,explanation:explanations[step]};
}

const teal='#1e6c64';
const deeper='#155e56';
const soft='#cce5dc';
const border='#a7b8ae';
const paper='#f6f3e9';
const human = value => value===null?'待计算':rounded(value);

function matrixCell(x,y,width,value,fill,emphasized=false,emerge=false) {
  const animation=emerge?'<animate attributeName="fill-opacity" from=".4" to="1" dur=".28s" fill="freeze"/>':'';
  const caption=value?benchText(x+width/2,y+24,value,'font-size="17" text-anchor="middle"'+(emphasized?' font-weight="680"':'')):'';
  return '<rect x="'+x+'" y="'+y+'" width="'+width+'" height="36" fill="'+fill+'" stroke="'+border+'">'+animation+'</rect>'
    + caption;
}

export function priorShiftVisual(_parameters,model) {
  const {step,prevalence,positive,negative,trueAlerts,missed,falseAlerts,correctSilence,allAlerts,noAlerts,ppv,reference,difference} = model;
  const isKnown=positive!==null;
  const barWidth=405;
  const positivesWidth=barWidth*prevalence/100;
  let panel=benchText(350,48,'总体样本构成','font-size="22" font-weight="665"');
  panel+='<rect x="350" y="66" width="'+barWidth+'" height="32" fill="'+(isKnown?soft:paper)+'" stroke="'+border+'" rx="2"/>';
  if (isKnown && positive>0) {
    panel+='<rect x="350" y="66" width="'+positivesWidth+'" height="32" fill="'+deeper+'"/>';
  }
  panel+=benchText(350,124,'0%','font-size="15"')
    + benchText(550,124,isKnown?'真实故障 '+rounded(prevalence)+'%':'播放以揭示分类','font-size="16" text-anchor="middle"')
    + benchText(755,124,'100%','font-size="15" text-anchor="end"')
    + benchText(350,164,'分类结果 · 每 1000 条预期计数','font-size="21" font-weight="665"');
  const rows=[
    {values:['','发出预警','未预警','合计'],colors:[paper,paper,paper,paper]},
    {values:['实际故障',human(trueAlerts),human(missed),human(positive)],colors:[paper,trueAlerts===null?paper:'#c8e3d1',paper,paper]},
    {values:['实际正常',human(falseAlerts),human(correctSilence),human(negative)],colors:[paper,falseAlerts===null?paper:'#f0d1c2',paper,paper]},
    {values:['合计',human(allAlerts),human(noAlerts),isKnown?'1,000':'待计算'],colors:[paper,soft,paper,paper]},
  ];
  const sizes=[105,104,105,91];
  const animate=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  for (const [index,{values,colors}] of rows.entries()) {
    let x=350;
    for (const [i,width] of sizes.entries()) {
      const revealed=index>0&&i===1&&step>index;
      panel+=matrixCell(x,181+index*36,width,values[i],colors[i],revealed,revealed&&animate&&step===index+1);
      x+=width;
    }
  }
  panel+='<path d="M350 353H755" stroke="'+border+'"/>'
    + benchText(350,382,step<4?'先完成两类记录，再核对可信度。':ppv===null?'目前没有预警。':'当前可信度 '+percentageText(ppv),'font-size="21" font-weight="665" fill="'+teal+'"');
  if (step===lastFrame) {
    panel+=benchText(350,418,difference===null?'旧条件率估计与当前值不能直接相减。'
      :'旧条件率估计 '+percentageText(reference)+' · 相差 '+rounded(100*Math.abs(difference))+' 个百分点','font-size="16"');
  }
  return benchScene('priorShift',{
    label:'正例比例变化与可信度，步骤 '+step+'。'+model.explanation,
    kicker:step<4?'真实故障占比':'预警可信度',
    value:step<4?rounded(prevalence)+'%':ppv===null?'—':percentageText(ppv),
    unit:step<4?'预警先看分母':ppv===null?'无预警可计算':'真预警 ÷ 全部预警',
    drawing:panel,
  });
}
