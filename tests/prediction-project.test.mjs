import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import {fitPrediction,predictionRounds,readPredictionData,runPrediction,samplePredictionCSV} from '../assets/prediction-training/model.mjs';
import {createPredictionArchive} from '../src/tools/prediction-project-download.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8);

test('训练换算、实际梯度和验证选参与固定样本一致',()=>{
  const result=runPrediction(samplePredictionCSV);
  assert.equal(result.fit.selected.rate,.2);
  near(result.fit.stats.x.center,3.5);
  near(result.fit.stats.y.center,26.5);
  assert.deepEqual(result.fit.trials.map(trial=>trial.steps.length),[25,25,25]);
  near(result.fit.trials[1].params.loss,result.fit.trials[1].steps[predictionRounds].loss);
  near(result.fit.trials[1].steps[1].w,-.2*result.fit.trials[1].steps[0].dw);
  near(result.evaluation.baselineMAE,10.8333333333);
  near(result.evaluation.modelMAE,.7636797894);
  const groups=readPredictionData(samplePredictionCSV);
  assert.deepEqual(fitPrediction(groups),fitPrediction({...groups,holdout:[]}));
  assert.equal(runPrediction(samplePredictionCSV,{maeLimit:.1}).assertion.passed,false);
});

test('合法的零、空值、常数小数尺度与无验证段保持各自语义',()=>{
  const rows=readPredictionData('split,items,minutes\ntrain,0,0\ntrain,1,\nvalidation,,5\nholdout,0,0');
  assert.equal(rows.train[0].minutes,0);
  assert.equal(rows.train[1].minutes,null);
  assert.equal(rows.validation[0].items,null);
  const constant=runPrediction('split,items,minutes\ntrain,1,0.1\ntrain,2,0.1\ntrain,3,0.1\nvalidation,2,0.1\nholdout,2,0.1',{maeLimit:1});
  assert.deepEqual(constant.fit.stats.y,{center:.1,scale:0});
  assert.equal(constant.fit.selected,null);
  assert.equal(constant.evaluation.baselineMAE,0);
  assert.equal(constant.evaluation.modelMAE,null);
  assert.equal(constant.assertion.passed,false);
  const unselected=runPrediction('split,items,minutes\ntrain,1,3\ntrain,2,5\nholdout,3,7');
  assert.equal(unselected.fit.trials.length,3);
  assert.equal(unselected.fit.selected,null);
  assert.equal(unselected.evaluation.modelMAE,null);
  assert.throws(()=>readPredictionData('split,items,minutes\ntrain,2,-2'),/耗时/u);
});

test('离线 ZIP 保存原始 TSV 和阈值，配置实际 CLI / 页面',async()=>{
  const source='\uFEFFsplit\titems\tminutes\r\ntrain\t1\t3\r\ntrain\t2\t5\r\n';
  const options={anomalyLimit:1.5,maeLimit:2};
  const zip=await createPredictionArchive(source,options,{fetch:async url=>new Response(await readFile(url))});
  const bytes=Buffer.from(await zip.arrayBuffer());
  const entries=new Map();
  let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    const length=bytes.readUInt16LE(offset+26);
    const start=offset+30+length+bytes.readUInt16LE(offset+28);
    const end=start+bytes.readUInt32LE(offset+18);
    entries.set(bytes.toString('utf8',offset+30,offset+30+length),bytes.toString('utf8',start,end));
    offset=end;
  }
  assert.equal(entries.size,14);
  const get=name=>entries.get('shiji-prediction-training/'+name);
  assert.equal(get('records.txt'),source);
  assert.deepEqual(JSON.parse(get('options.json')),options);
  assert.equal(JSON.parse(get('package.json')).scripts.start,'node assets/prediction-training/report.mjs');
  assert.match(get('index.html'),/src\/styles\/prediction-project\.css/u);
});
