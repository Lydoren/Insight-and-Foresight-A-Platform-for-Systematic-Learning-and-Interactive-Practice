import { parseCSV } from '../../src/tools/data-analysis.js';

export const predictionMaxBytes=128*1024;
export const predictionRates=Object.freeze([.05,.2,.6]);
export const predictionRounds=24;
export const predictionSplits=Object.freeze(['train','validation','holdout']);
export const predictionSplitNames={train:'训练',validation:'验证',holdout:'留出'};
export const samplePredictionCSV=[
  'split,items,minutes',
  'train,1,12','train,2,18','train,3,25','train,4,28','train,5,36','train,6,40',
  'validation,2,17','validation,3,24','validation,5,34',
  'holdout,1,11','holdout,4,29','holdout,6,41',
].join('\n');
const fieldNames=new Map([['split','split'],['items','items'],['minutes','minutes'],['分段','split'],['任务项数','items'],['耗时','minutes']]);
const maxRows=600;
function mean(values) {
  const origin=values[0];
  return origin+values.reduce((sum,value)=>sum+(value-origin),0)/values.length;
}

function numberField(raw,integer,label,maximum) {
  const text=raw.trim();
  if (!text) return null;
  const pattern=integer ? /^\+?\d+$/u : /^\+?(?:\d+(?:\.\d{0,6})?|\.\d{1,6})$/u;
  const value=Number(text);
  if (!pattern.test(text)||!Number.isFinite(value)||value>maximum) {
    throw new Error(label+'应为 0 至 '+maximum+' 的'+(integer?'整数':'数值，最多 6 位小数')+'。空白表示缺失。');
  }
  return value;
}

export function readPredictionData(source) {
  if (typeof source!=='string'||new TextEncoder().encode(source).length>predictionMaxBytes) throw new Error('请输入最多 128 KiB 的 UTF-8 CSV 或 TSV。');
  const parsed=parseCSV(source);
  const [header=[],...body]=parsed.rows;
  const names=header.map(field=>fieldNames.get(field.trim().toLowerCase()));
  if(names.length!==3||names.includes(undefined)||new Set(names).size!==3) {
    throw new Error('表头须包含 split、items、minutes 三列，也可使用分段、任务项数、耗时。');
  }
  if(body.length>maxRows) throw new Error('最多导入 '+maxRows+' 条记录。');
  const fields=predictionSplits.reduce((groups,split)=>({...groups,[split]:[]}),{});
  const splitAt=names.indexOf('split'),itemAt=names.indexOf('items'),targetAt=names.indexOf('minutes');
  for (const [index,row] of body.entries()) {
    const record=index+1;
    const split=row[splitAt].trim().toLowerCase();
    if (!predictionSplits.includes(split)) throw new Error('第 '+record+' 条记录的分段应为 train、validation 或 holdout。');
    const items=numberField(row[itemAt],true,'第 '+record+' 条记录的任务项数',10000);
    const minutes=numberField(row[targetAt],false,'第 '+record+' 条记录的耗时',100000);
    fields[split].push({record,items,minutes});
  }
  return fields;
}

const paired=row=>row.items!==null&&row.minutes!==null;

export function predictionCounts(groups) {
  return Object.fromEntries(predictionSplits.map(split=>{
    const total=groups[split].length;
    const valid=groups[split].filter(paired).length;
    return [split,{total,valid,missing:total-valid}];
  }));
}

function scaling(values) {
  const center=mean(values);
  return {center,scale:Math.sqrt(mean(values.map(value=>(value-center)**2)))};
}

function batch(rows,w,b) {
  let squares=0,dw=0,db=0;
  for (const {x,y} of rows) {
    const residual=w*x+b-y;
    squares+=residual**2;
    dw+=residual*x;
    db+=residual;
  }
  return {loss:squares/(2*rows.length),dw:dw/rows.length,db:db/rows.length};
}

function trainCandidate(rows,rate) {
  let w=0,b=0;
  const steps=[];
  for (let step=0;step<=predictionRounds;step+=1) {
    const state=batch(rows,w,b);
    steps.push({step,w,b,...state});
    w-=rate*state.dw;
    b-=rate*state.db;
  }
  return steps;
}

export function predictionMinutes(items,stats,params) {
  return stats.y.center+stats.y.scale*(params.w*(items-stats.x.center)/stats.x.scale+params.b);
}

export function fitPrediction(groups) {
  const train=groups.train.filter(paired);
  const validation=groups.validation.filter(paired);
  const baseline=train.length?mean(train.map(row=>row.minutes)):null;
  const output={baseline,stats:null,trials:[],selected:null,issue:''};
  if (train.length<2) return {...output,issue:'训练段至少需要 2 条有效配对，当前无法拟合。'};
  const inputs=train.map(row=>row.items),targets=train.map(row=>row.minutes);
  const stats={x:scaling(inputs),y:scaling(targets),minItems:Math.min(...inputs),maxItems:Math.max(...inputs)};
  if (stats.x.scale===0||stats.y.scale===0) return {
    ...output,stats,issue:(stats.x.scale===0?'训练任务项数':'训练耗时')+'没有变化，标准化线性模型不可估。'
  };
  const rows=train.map(row=>({x:(row.items-stats.x.center)/stats.x.scale,y:(row.minutes-stats.y.center)/stats.y.scale}));
  const trials=predictionRates.map(rate=>{
    const steps=trainCandidate(rows,rate);
    const params=steps.at(-1);
    const validationMAE=validation.length?mean(validation.map(row=>Math.abs(predictionMinutes(row.items,stats,params)-row.minutes))):null;
    return {rate,steps,params,validationMAE};
  });
  if (!validation.length) return {...output,stats,trials,issue:'验证段没有有效配对。可以查看训练轨迹，无法选定学习率。'};
  const selected=trials.reduce((best,item)=>item.validationMAE<best.validationMAE-1e-10?item:best);
  return {baseline,stats,trials,selected:{rate:selected.rate,params:selected.params,validationMAE:selected.validationMAE},issue:''};
}

export function checkedPredictionOptions(input) {
  const { anomalyLimit=8, maeLimit=null }=input??{};
  const valid=value=>Number.isFinite(value)&&value>=0&&value<=1000000;
  if(!valid(anomalyLimit)) throw new Error('异常提示阈值须为 0 至 100 万分钟。');
  if(maeLimit!==null&&!valid(maeLimit)) throw new Error('MAE 上限须为 0 至 100 万分钟，或保持为空。');
  return {anomalyLimit,maeLimit};
}

export function evaluatePrediction(fit,holdout,threshold=8) {
  const {anomalyLimit}=checkedPredictionOptions({anomalyLimit:threshold});
  const records=holdout.map(row=>{
    if(!paired(row)) return {...row,baseline:null,prediction:null,residual:null,flagged:false,outside:false};
    const prediction=fit.selected?predictionMinutes(row.items,fit.stats,fit.selected.params):null;
    const residual=prediction===null?null:prediction-row.minutes;
    const outside=fit.stats!==null&&(row.items<fit.stats.minItems||row.items>fit.stats.maxItems);
    return {...row,baseline:fit.baseline,prediction,residual,flagged:residual!==null&&Math.abs(residual)>anomalyLimit,outside};
  });
  const complete=records.filter(paired);
  const baselineMAE=complete.length&&fit.baseline!==null?mean(complete.map(row=>Math.abs(row.baseline-row.minutes))):null;
  const modelMAE=complete.length&&fit.selected?mean(complete.map(row=>Math.abs(row.residual))):null;
  return {records,valid:complete.length,missing:records.length-complete.length,baselineMAE,modelMAE,anomalyLimit};
}

export function runPrediction(source,input) {
  const options=checkedPredictionOptions(input);
  const groups=readPredictionData(source);
  const fit=fitPrediction(groups);
  const evaluation=evaluatePrediction(fit,groups.holdout,options.anomalyLimit);
  const assertion=options.maeLimit===null?null:{
    expectedMax:options.maeLimit,actual:evaluation.modelMAE,
    passed:evaluation.modelMAE!==null&&evaluation.modelMAE<=options.maeLimit,
  };
  return {counts:predictionCounts(groups),fit,evaluation,options,assertion};
}
