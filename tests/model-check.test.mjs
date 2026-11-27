import assert from 'node:assert/strict';
import test from 'node:test';
import { modelCases } from '../src/content/model-cases.js';
import { courses, knowledge, subjects } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';
import { modelEvaluation, modelFit, modelKey, modelRecord, modelReport, normalizeModelChecks } from '../src/tools/model-check.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';
import { modelChart } from '../src/components/model-check-chart.js';

const expected = {
  math:['affine','origin'],
  cs:['pairs','linearCount'],
  physics:['newton','coolingLine'],
  data:['grouped','pooled'],
};
const close = (actual, reference) => assert.ok(Math.abs(actual-reference)<1e-8, actual+' versus '+reference);

test('两套条件各自留出数据，独立结果可能支持不同模型',()=>{
  for (const entry of Object.values(modelCases)) for (const [index, round] of entry.rounds.entries()) {
    assert.equal(new Set([...round.fit,...round.holdout].map(row=>row.id)).size,round.fit.length+round.holdout.length);
    const models=modelFit(entry,round);
    const changed=modelFit(entry,{...round,holdout:round.holdout.map(row=>({...row,y:10000}))});
    models.forEach((model,i)=>assert.deepEqual(model.parameters,changed[i].parameters));
    const evaluation = modelEvaluation(models,round.holdout);
    assert.equal(evaluation.winning,expected[entry.id][index]);
    for (const result of evaluation.models) {
      const absolute = [];
      for (const [i, row] of result.predictions.entries()) {
        close(row.residual,round.holdout[i].y-row.predicted);
        absolute.push(Math.abs(row.residual));
      }
      close(result.mae,absolute.reduce((sum,value)=>sum+value,0)/absolute.length);
    }
  }
});

test('四科系数和关键预测能独立复算',()=>{
  const [origin,affine]=modelFit(modelCases.math,modelCases.math.rounds[0]);
  close(origin.predict(5),27.5);
  assert.deepEqual(affine.parameters,{slope:1.5,intercept:12});
  const [linear,pairs]=modelFit(modelCases.cs,modelCases.cs.rounds[0]);
  close(linear.predict(16),16*788/216);
  assert.equal(pairs.predict(32),496);
  const [fixed,exponential]=modelFit(modelCases.physics,modelCases.physics.rounds[0]);
  close(fixed.predict(7),80-7*(9+2*16.6+3*23.2+4*28.7)/30);
  const k=-(Math.log(51/60)+2*Math.log(43.4/60)+3*Math.log(36.8/60)+4*Math.log(31.3/60))/30;
  close(exponential.predict(7),20+60*Math.exp(-7*k));
  const [pool,groups]=modelFit(modelCases.data,modelCases.data.rounds[0]);
  close(pool.predict(1),10);
  close(groups.predict(0),5);
  close(groups.predict(1),15);
});

test('公开前图表只含拟合值，报告仅在有效选择并公开后生成',()=>{
  const entry=modelCases.math, round=entry.rounds[0], models=modelFit(entry,round);
  assert.doesNotMatch(modelChart(entry,round,models,null),/留出观测 · 0 \/ 12/);
  assert.match(modelChart(entry,round,models,modelEvaluation(models,round.holdout)),/留出观测 · 0 \/ 12/);
  assert.equal(modelReport(entry,round,{step:1,selected:'affine'}),null);
  const report=modelReport(entry,round,{step:2,selected:'affine'});
  assert.match(report,/公开前选择：带截距直线/);
  assert.match(report,/holdout-2 \| 5 \| 19.5 \| 27.5 \| -8 \| 19.5 \| 0/);
});

test('模型检验只恢复合法轮次并链接到实际课程、节点、实验和搜索',()=>{
  const index=buildSearchIndex({courses:[],labs:{},knowledge:[],questions:[],projects:[],subjects,modelCases});
  for (const entry of Object.values(modelCases)) {
    assert.ok(courses.find(course=>course.id===entry.courseId).chapters.some(chapter=>chapter.id===entry.chapterId));
    assert.ok(knowledge.some(node=>node.id===entry.conceptId&&node.chapterId===entry.chapterId));
    assert.ok(labDefinitions[entry.labId]);
    assert.ok(searchIndex(index,entry.title,'models').some(result=>result.href==='#/model-check/'+entry.id));
    const key=modelKey(entry,1);
    assert.deepEqual(normalizeModelChecks({[key]:{step:2,selected:entry.models[0]},nope:{step:2},[entry.id+'/2']:{step:1}}),{[key]:{step:2,selected:entry.models[0]}});
    assert.deepEqual(modelRecord(entry,{step:2,selected:'invalid'}),{step:1,selected:null});
  }
});
