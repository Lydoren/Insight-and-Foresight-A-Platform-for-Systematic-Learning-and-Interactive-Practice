import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {fitPrediction,predictionRounds,readPredictionData,runPrediction,samplePredictionCSV} from './model.mjs';

const source=await readFile(new URL('../../records.txt',import.meta.url),'utf8');
const options=JSON.parse(await readFile(new URL('../../options.json',import.meta.url),'utf8'));
const output=runPrediction(source,options);
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8);

test('固定样例的梯度、验证选参与原单位误差',()=>{
  const sample=runPrediction(samplePredictionCSV);
  assert.equal(sample.fit.selected.rate,.2);
  near(sample.fit.stats.x.center,3.5);
  near(sample.fit.stats.y.center,26.5);
  near(sample.evaluation.baselineMAE,10.8333333333);
  near(sample.evaluation.modelMAE,.7636797894);
  for(const trial of sample.fit.trials){
    assert.equal(trial.steps.length,predictionRounds+1);
    near(trial.steps[0].loss,.5);
    near(trial.steps[1].w,-trial.rate*trial.steps[0].dw);
    assert.ok(trial.params.loss<trial.steps[0].loss);
  }
});

test('改变作者留出的真实值会影响误差，训练和验证结论保持一致',()=>{
  const parts=readPredictionData(source);
  const original=fitPrediction(parts);
  const changed=fitPrediction({...parts,holdout:parts.holdout.map(row=>({...row,minutes:row.minutes===null?null:row.minutes+500}))});
  assert.deepEqual(changed,original);
  assert.deepEqual(output.fit,original);
});

test('逐条核对作者留出分母、残差与误差，缺失和零分别处理',()=>{
  const rows=output.evaluation.records;
  const valid=rows.filter(row=>row.items!==null&&row.minutes!==null);
  assert.equal(output.evaluation.valid,valid.length);
  assert.equal(output.evaluation.missing,rows.length-valid.length);
  const abs=[];
  for(const row of valid)if(row.prediction!==null){
    near(row.residual,row.prediction-row.minutes);
    assert.equal(row.flagged,Math.abs(row.residual)>options.anomalyLimit);
    abs.push(Math.abs(row.residual));
  }
  if(abs.length)near(output.evaluation.modelMAE,abs.reduce((sum,value)=>sum+value,0)/abs.length);
  else assert.equal(output.evaluation.modelMAE,null);
});

if(output.assertion)test('核对作者设置的拟合 MAE 上限',()=>{
  assert.equal(output.assertion.passed,true,'拟合 MAE 无法估计或超过作者设置的上限');
});
