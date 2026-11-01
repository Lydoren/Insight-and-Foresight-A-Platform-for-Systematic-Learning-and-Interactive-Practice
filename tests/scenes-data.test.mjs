import test from 'node:test';
import assert from 'node:assert/strict';
import {dataScene} from '../src/labs/scenes-data.js';
import {advancedDefinitions,defaultParameters} from '../src/labs/advanced-config.js';
import {advancedModels} from '../src/labs/advanced-models.js';
import {extensionDefinitions} from '../src/labs/extension-config.js';
import {extensionModels} from '../src/labs/extension-models.js';
import {regression,sampling} from '../src/labs/science-models.js';

const points=[[1,2],[2,3.5],[3,4],[4,5.5],[6,7.5],[7,8],[8,9.5],[9,11]].map(([x,y])=>({x,y}));
const values=[2,4,4,4,5,5,7,9];
const defaults=id=>Object.fromEntries(extensionDefinitions[id].fields.map(([key,,,,,value])=>[key,value]));
const count=(text,pattern)=>[...text.matchAll(pattern)].length;

test('all twelve data scenes render their own open SVG from initial and reference model states',()=>{
  const rows=[['regression',points,regression(points)],['sampling',values,sampling(values)]];
  for(const id of ['bayes','selection','kmeans','bootstrap','split','confounding']){
    const p=defaultParameters(advancedDefinitions[id]),r=advancedModels[id](p,0);
    rows.push([id,p,r],[id,p,advancedModels[id](p,r.totalSteps)]);
  }
  for(const id of ['histogram','confidence','outlier','confusion']){
    const p=defaults(id);if(id==='confidence')p.level=95;
    rows.push([id,p,extensionModels[id](p)]);
  }
  for(const [id,p,r] of rows){
    const before=JSON.stringify({p,r}),html=dataScene(id,p,r);
    assert.match(html,/class="lab-scene data-scene"/);assert.ok(html.includes('data-scene="'+id+'"'));
    assert.match(html,/viewBox="0 0 840 500"/);assert.doesNotMatch(html,/NaN|Infinity|undefined|<image/);
    assert.equal(JSON.stringify({p,r}),before,'render must not mutate '+id);
  }
  assert.equal(dataScene('unrecognized',{},{}),null);
});

test('regression uses true fitted values and preserves undefined R² for constant observations',()=>{
  const r=regression(points),html=dataScene('regression',points,r);
  assert.equal(count(html,/data-observation=/g),8);
  for(let i=0;i<8;i++)assert.ok(html.includes('data-fitted="'+r.fittedValues[i]+'"'));
  assert.ok(html.includes('0.6083'));assert.ok(html.includes('8.5083'));
  const flat=[{x:1,y:4},{x:2,y:4}],emptyFit=regression(flat);
  assert.equal(emptyFit.rSquared,null);assert.match(dataScene('regression',flat,emptyFit),/R² —/);
});

test('regression accepts compact science snapshots without adding observation arrays to them',()=>{
  const full=regression(points);
  const compact=Object.fromEntries(['count','slope','intercept','rSquared','sumSquaredError','meanX','meanY'].map(key=>[key,full[key]]));
  const before=JSON.stringify(compact);
  assert.equal(dataScene('regression',points,compact),dataScene('regression',points,full));
  assert.equal(JSON.stringify(compact),before);
  assert.equal('fittedValues' in compact,false);
});

test('sampling distinguishes n−1 from n and a single sample does not invent a deviation',()=>{
  const html=dataScene('sampling',values,sampling(values));
  assert.equal(count(html,/data-sample=/g),8);assert.match(html,/样本方差分母 n − 1 = 7/);
  const single=dataScene('sampling',[5],sampling([5]));assert.match(single,/一个观测：样本标准差 —/);assert.doesNotMatch(single,/NaN/);
});

test('Bayes and selection figures use counts and 100-dot proportions independently checked',()=>{
  const p=defaultParameters(advancedDefinitions.bayes),r=advancedModels.bayes(p,100),html=dataScene('bayes',p,r);
  assert.equal(r.tp,10000*.05*.9);assert.ok(Math.abs(r.fp-10000*.95*.05)<1e-9);
  assert.match(html,/48.6486%/);assert.match(html,/925 件/);
  const sp=defaultParameters(advancedDefinitions.selection),sr=advancedModels.selection(sp,100),sh=dataScene('selection',sp,sr);
  assert.equal(count(sh,/data-cloud="population" data-group="A"/g),50);
  assert.equal(count(sh,/data-cloud="sample" data-group="A"/g),80);
  assert.equal(count(sh,/data-cloud="sample" data-group="B"/g),20);
  assert.match(sh,/样本均值 72/);assert.match(sh,/加权均值 60/);
});

test('clustering preserves actual local centers and bootstrap has no invented initial points',()=>{
  const p=defaultParameters(advancedDefinitions.kmeans),r=advancedModels.kmeans(p,10),html=dataScene('kmeans',p,r);
  assert.equal(count(html,/data-observation=/g),36);assert.equal(count(html,/data-center=/g),3);
  for(const c of r.centers)assert.ok(html.includes('data-x="'+c.x+'" data-y="'+c.y+'"'));
  assert.ok(r.centers.filter(c=>c.x<0).length===2,'default seed reaches a local solution');
  const bp=defaultParameters(advancedDefinitions.bootstrap),br=advancedModels.bootstrap(bp,0),bh=dataScene('bootstrap',bp,br);
  assert.equal(br.estimate,null);assert.match(bh,/均值平均—，重抽标准差—/);assert.match(bh,/尚未开始重抽/);assert.equal(count(bh,/data-resample=/g),0);
  const final=advancedModels.bootstrap(bp,80);assert.equal(count(dataScene('bootstrap',bp,final),/data-resample=/g),80);
});

test('time split draws actual observations and random splits do not assert a temporal boundary',()=>{
  const p=defaultParameters(advancedDefinitions.split),r=advancedModels.split(p,40),html=dataScene('split',p,r);
  assert.equal(count(html,/data-split="train"/g),28);assert.equal(count(html,/data-split="test"/g),12);
  assert.ok(html.includes('data-observation="30" data-split="test" data-x="30" data-y="'+r.points[30].y+'"'));
  assert.match(html,/训练MAE 0.4382/);assert.match(html,/检验MAE 3.4513/);
  const random={...p,method:'random'},rr=advancedModels.split(random,40);
  assert.doesNotMatch(dataScene('split',random,rr),/训练 28 条/);
  assert.equal(count(dataScene('split',p,advancedModels.split(p,0)),/data-observation=/g),0);
});

test('confounding bars preserve reversal and reveal only the requested comparison stage',()=>{
  const p=defaultParameters(advancedDefinitions.confounding),r=advancedModels.confounding(p,3),html=dataScene('confounding',p,r);
  assert.ok(r.overallA<r.overallB);assert.ok(r.adjustedA>r.adjustedB);
  assert.equal(count(html,/data-series=/g),8);assert.match(html,/64.2857%/);assert.match(html,/标准化A75%、B65%/);
  assert.equal(count(dataScene('confounding',p,advancedModels.confounding(p,0)),/data-series=/g),2);
});

test('histogram totals, confidence endpoints and outlier positions are model-based',()=>{
  for(const bins of [2,6,12]){
    const r=extensionModels.histogram({bins}),html=dataScene('histogram',{bins},r);
    assert.equal(r.counts.reduce((a,b)=>a+b),24);assert.equal(count(html,/data-bin=/g),bins);
  }
  const p={mean:50,sigma:10,count:25,level:95},r=extensionModels.confidence(p),html=dataScene('confidence',p,r);
  assert.ok(Math.abs(r.lower-(50-1.959963984540054*2))<1e-10);assert.match(html,/46.0801/);assert.match(html,/53.9199/);
  for(const value of [0,40,100]){
    const result=extensionModels.outlier({value}),markup=dataScene('outlier',{value},result);
    assert.equal(count(markup,/data-observation=/g),6);assert.ok(markup.includes('data-value="'+value+'"'));
  }
});

test('classification boundaries use score ≥ threshold and precision can remain undefined',()=>{
  for(const threshold of [0,.5,1]){
    const r=extensionModels.confusion({threshold}),html=dataScene('confusion',{threshold},r);
    assert.equal(count(html,/data-observation=/g),12);assert.match(html,/预测正例（≥/);
    if(threshold===1){assert.equal(r.precision,null);assert.match(html,/精确率 —/);assert.equal(count(html,/data-predicted="1"/g),0);}
    if(threshold===0)assert.equal(count(html,/data-predicted="1"/g),12);
    if(threshold===.5){assert.match(html,/FN  1/);assert.match(html,/TP  5/);}
  }
});
