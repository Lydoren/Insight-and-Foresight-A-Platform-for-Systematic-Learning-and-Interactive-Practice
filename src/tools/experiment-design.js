import { euler } from '../labs/advanced-models.js';
import { externalMerge } from '../labs/bench-external-merge.js';
import { priorShift } from '../labs/bench-prior-shift.js';
import { quarterWaveMatch } from '../labs/bench-quarter-wave.js';
import { csvExport } from './data-analysis.js';

const format = (value, digits=4) => value===null ? '无读数' : Number(value.toPrecision(digits)).toString();
const limit = (label,unit,edge,threshold,max,step) => ({label,unit,edge,threshold,max,step});
const axis = (key,label,unit,values) => ({key,label,unit,values});

export const experimentDesigns = {
  math: {
    id:'math', lab:'euler', title:'为欧拉方法选步长',
    intro:'在同样的 4 秒时刻核对误差，再比较各步长需要迭代多少次。',
    note:'每个步长都整除 4 秒。误差与同一时刻的解析解比较。',
    courseId:'math-differential', chapterId:'ode-euler',
    x:axis('h','步长','s',[.1,.2,.4,.5]),
    y:axis('rate','衰减系数','s⁻¹',[.1,.2,.3,.4,.5,.7,1]),
    metrics:[limit('末步绝对误差','','max',.025,1,.001),limit('迭代次数','步','max',20,40,1)],
    evaluate(parameters) {
      const last = euler(parameters, Math.round(4/parameters.h));
      return { readings:[last.error,last.step], launchStep:last.step };
    },
  },
  cs: {
    id:'cs', lab:'externalMerge', title:'给一批日志选择缓冲容量',
    intro:'输入页数变动时，比较总读写量和内存占用。',
    note:'固定输入布局。统计完整排序过程的总读写页次，包含最后一轮写回。',
    courseId:'cs-db-internals',chapterId:'cs-db-internals-join-plans',
    x:axis('buffers','缓冲容量','页',[3,4,5,6]),
    y:axis('pages','输入大小','页',[8,10,12,14,16]),
    fixed:{layout:'mixed'},
    metrics:[limit('总读写','页次','max',72,160,1),limit('缓冲容量','页','max',5,6,1)],
    evaluate(parameters) {
      const last = externalMerge(parameters,Number.MAX_SAFE_INTEGER);
      return {readings:[last.reads+last.writes,parameters.buffers],launchStep:last.step};
    },
  },
  physics: {
    id:'physics',lab:'quarterWaveMatch',title:'为传感器线缆选匹配段',
    intro:'不同负载下，观察中心频率与附近频带的反射变化。',
    note:'馈线为 50 Ω。频带指标取 95–105 MHz 整数频点的最高反射功率，中心指标取 100 MHz。',
    courseId:'physics-transmission-lines',chapterId:'physics-transmission-lines-matching-and-power',
    x:axis('match','匹配段阻抗','Ω',[35,45,55,65,70.71,85,105]),
    y:axis('load','负载阻抗','Ω',[25,50,75,100,125,150,200]),
    fixed:{sweep:'near'},
    metrics:[limit('频带峰值反射','%','max',8,100,1),limit('中心反射','%','max',5,100,1)],
    evaluate(parameters) {
      const result=quarterWaveMatch(parameters,70);
      const band=result.measured.filter(point=>point.frequency>=95&&point.frequency<=105);
      return {readings:[100*Math.max(...band.map(point=>point.power)),100*band.find(point=>point.frequency===100).power],launchStep:result.step};
    },
  },
  data: {
    id:'data',lab:'priorShift',title:'比较设备预警的可信度与误报',
    intro:'当设备故障比例改变时，找出还能同时满足两个目标的误报率。',
    note:'固定召回率 85%，以每批 1,000 条记录的预期计数比较。没有预警时，可信度没有分母。',
    courseId:'data-classification',chapterId:'data-classification-transfer',
    x:axis('falseRate','误报率','%',[0,5,10,15,20,30,40]),
    y:axis('prevalence','真实故障比例','%',[0,1,2,5,10,20,40]),
    fixed:{recall:85},
    metrics:[limit('预警可信度','%','min',50,100,1),limit('假预警','条','max',90,400,1)],
    evaluate(parameters) {
      const result=priorShift(parameters,5);
      return {readings:[result.ppv===null?null:100*result.ppv,result.falseAlerts],launchStep:result.step};
    },
  },
};

function validIndex(index, values) {
  return Number.isInteger(index)&&index>=0&&index<values.length;
}

function readCell(design,row,column) {
  if (!validIndex(row,design.y.values)||!validIndex(column,design.x.values)) return null;
  const parameters={...design.fixed,[design.y.key]:design.y.values[row],[design.x.key]:design.x.values[column]};
  return {row,column,parameters,...design.evaluate(parameters)};
}

function normalizedThreshold(metric, value) {
  if (!Number.isFinite(value)||value<0||value>metric.max) return metric.threshold;
  return value;
}

export function experimentDesignRecord(design, value) {
  return {
    row:validIndex(value?.row,design.y.values)?value.row:Math.floor(design.y.values.length/2),
    column:validIndex(value?.column,design.x.values)?value.column:Math.floor(design.x.values.length/2),
    limits:design.metrics.map((m,i)=>normalizedThreshold(m,value?.limits?.[i])),
  };
}

export function normalizeExperimentDesigns(source) {
  const result = {};
  for(const design of Object.values(experimentDesigns)) {
    if (source&&Object.hasOwn(source,design.id)) result[design.id]=experimentDesignRecord(design,source[design.id]);
  }
  return result;
}

export function classifyCell(design, values, limits) {
  if (values.some(value=>!Number.isFinite(value))) return 'missing';
  return values.every((value,i)=>design.metrics[i].edge==='min'?value>=limits[i]:value<=limits[i]) ? 'pass' : 'fail';
}

const matrices=new Map();

export function experimentMatrix(design, limits) {
  if (!matrices.has(design)) matrices.set(design,design.y.values.map((_,row)=>
    design.x.values.map((_,column)=>readCell(design,row,column))));
  const matrix = matrices.get(design).map(row=>row.map(cell=>({...cell,status:classifyCell(design,cell.readings,limits)})));
  const columns = design.x.values.map((value,column)=>{
    const statuses=matrix.map(row=>row[column].status);
    return {value,pass:statuses.filter(status=>status==='pass').length,all:statuses.length,missing:statuses.filter(status=>status==='missing').length};
  });
  return {matrix,columns};
}

function routeIndex(value) {
  return typeof value==='string'&&/^(0|[1-9][0-9]?)$/.test(value)?Number(value):-1;
}

export function experimentDesignRecipe(lab,id,row,column) {
  const design=Object.hasOwn(experimentDesigns,id)?experimentDesigns[id]:null;
  if (!design||design.lab!==lab) return null;
  const cell=readCell(design,routeIndex(row),routeIndex(column));
  return cell && {parameters:cell.parameters,step:cell.launchStep,speed:1,observation:''};
}

export const experimentDesignHref = (design, cell) => '#/experiments/'+design.lab+'/design/'+design.id+'/'+cell.row+'/'+cell.column;

export const designStatus = {pass:'达标',fail:'超出目标',missing:'无读数'};
export const designNumber = format;

export function experimentDesignCSV(design, limits, matrix) {
  const unit = item=> item.label+(item.unit?'（'+item.unit+'）':'');
  const header=[unit(design.y),unit(design.x),...design.metrics.map(unit),...design.metrics.map(m=>m.label+'目标'+(m.edge==='min'?'下限':'上限')),'结果','实验链接'];
  return csvExport([header,...matrix.flat().map(cell=>[
    cell.parameters[design.y.key],cell.parameters[design.x.key],...cell.readings,...limits,designStatus[cell.status],experimentDesignHref(design,cell),
  ])],{bom:true});
}
