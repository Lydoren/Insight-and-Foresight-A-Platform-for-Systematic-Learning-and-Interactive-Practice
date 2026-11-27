import { modelCases } from '../content/model-cases.js';

const sum = (rows, getValue) => rows.reduce((total, row) => total + getValue(row), 0);
const mean = (rows, getValue) => sum(rows,getValue) / rows.length;
const leastThroughOrigin = (rows, feature, response) =>
  sum(rows,row=>feature(row.x)*response(row.y)) / sum(rows,row=>feature(row.x)**2);
const identity = n => n;
const pairCount = n => n*(n-1)/2;

function singleCoefficient(rows, feature, response = identity) {
  const coefficient = leastThroughOrigin(rows,feature,response);
  return { coefficient };
}

const definitions = {
  origin: { name:'过原点直线', formula:'h = aV', fit:rows=>singleCoefficient(rows,identity), predict:(x,p)=>p.coefficient*x },
  affine: {
    name:'带截距直线', formula:'h = aV + b',
    fit(rows) {
      const xMean = mean(rows,row=>row.x), yMean = mean(rows,row=>row.y);
      const slope = sum(rows,row=>(row.x-xMean)*(row.y-yMean)) / sum(rows,row=>(row.x-xMean)**2);
      return { slope, intercept:yMean-slope*xMean };
    },
    predict:(x,p)=>p.slope*x+p.intercept,
  },
  linearCount: { name:'线性增长', formula:'C = an', fit:rows=>singleCoefficient(rows,identity), predict:(x,p)=>p.coefficient*x },
  pairs: { name:'两两组合', formula:'C = a·n(n−1)/2', fit:rows=>singleCoefficient(rows,pairCount), predict:(x,p)=>p.coefficient*pairCount(x) },
  coolingLine: {
    name:'恒定降温速率', formula:'T = T₀ − kt',
    fit:(rows,c)=>singleCoefficient(rows,identity,y=>c.initial-y),
    predict:(x,p,c)=>c.initial-p.coefficient*x,
  },
  newton: {
    name:'按温差成比例冷却', formula:'T = Tₐ + (T₀−Tₐ)e⁻ᵏᵗ',
    fit:(rows,c)=>singleCoefficient(rows,identity,y=>Math.log((c.initial-c.ambient)/(y-c.ambient))),
    predict:(x,p,c)=>c.ambient+(c.initial-c.ambient)*Math.exp(-p.coefficient*x),
  },
  pooled: { name:'统一均值', formula:'ŷ = 全部拟合记录的均值', fit:rows=>({ totalMean:mean(rows,row=>row.y) }), predict:(_,p)=>p.totalMean },
  grouped: {
    name:'按窗口分别估计', formula:'ŷ = 同窗口拟合记录的均值',
    fit:rows=>({ a:mean(rows.filter(row=>row.x===0),row=>row.y), b:mean(rows.filter(row=>row.x===1),row=>row.y) }),
    predict:(x,p)=>x===0?p.a:p.b,
  },
};

export function modelFit(entry, round) {
  return entry.models.map(id=>{
    const definition = definitions[id];
    const parameters = definition.fit(round.fit,round.constants);
    if (!Object.values(parameters).every(Number.isFinite)) throw new RangeError('拟合条件不足');
    const predict = x=>definition.predict(x,parameters,round.constants);
    return { id, name:definition.name, formula:definition.formula, parameters,predict };
  });
}

export function modelEvaluation(models, holdout) {
  const results = models.map(model=>{
    const predictions = holdout.map(({id,x,y})=>{
      const predicted = model.predict(x);
      return { id,x,y,predicted,residual:y-predicted };
    });
    return {id:model.id, predictions, mae:mean(predictions,p=>Math.abs(p.residual))};
  });
  return { models:results, winning:Math.abs(results[0].mae-results[1].mae)<1e-9 ? null : results[0].mae<results[1].mae ? results[0].id : results[1].id };
}

export const modelKey = (entry, index)=>entry.id+'/'+index;

export function modelRecord(entry,value) {
  const step = [1,2].includes(value?.step) ? value.step : 0;
  if (!step) return {step:0,selected:null};
  const selected = entry.models.includes(value?.selected) ? value.selected : null;
  return { step:step===2&&!selected ? 1 : step, selected };
}

export function normalizeModelChecks(raw) {
  const result = {};
  for (const entry of Object.values(modelCases)) {
    for (let index=0; index<entry.rounds.length; index++) {
      const key=modelKey(entry,index);
      if (raw && Object.hasOwn(raw,key)) {
        const record = modelRecord(entry,raw[key]);
        if (record.step>0) result[key]=record;
      }
    }
  }
  return result;
}

export function modelReport(entry, round, record) {
  if (record.step!==2 || !record.selected) return null;
  const models=modelFit(entry,round);
  const evaluation=modelEvaluation(models,round.holdout);
  const rows=round.holdout.map((row,index)=>[
    row.id,entry.categories?.[row.x] ?? row.x,row.y,
    ...evaluation.models.flatMap(result=>[result.predictions[index].predicted,result.predictions[index].residual].map(x=>Number(x.toPrecision(8)))),
  ].join(' | '));
  const observations = round.fit.map(row=>'- '+row.id+'：'+(entry.categories?.[row.x]??row.x)+' / '+row.y);
  const summaries = models.map((model,index)=>'- '+model.name+'：'+model.formula+'，参数 '+JSON.stringify(model.parameters)+'，平均绝对误差 '+evaluation.models[index].mae.toPrecision(6)+' '+entry.unit);
  const headers = ['记录',entry.xLabel,entry.yLabel,...models.flatMap(model=>[model.name+'预测',model.name+'残差'])];
  const table = [headers.join(' | '),headers.map(()=> '---').join(' | '),...rows].join('\n');
  return [
    '# '+entry.title+' · '+round.label,
    '教学示例。残差 = 留出观测 − 预测。',
    ['拟合用记录（'+entry.xLabel+' / '+entry.yLabel+'）',...observations].join('\n'),
    ...(Object.hasOwn(round.constants,'initial')?['初温 '+round.constants.initial+' °C，室温 '+round.constants.ambient+' °C。']:[]),
    '公开前选择：'+models.find(model=>model.id===record.selected)?.name,
    summaries.join('\n'),
    table,
    round.interpretation,
    entry.boundary,
  ].join('\n\n')+'\n';
}
