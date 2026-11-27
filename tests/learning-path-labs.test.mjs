import test from 'node:test';
import assert from 'node:assert/strict';
import { learningPathModels as models, learningPathDefinitions } from '../src/labs/learning-path-models.js';
import { learningPathVisuals } from '../src/labs/learning-path-visuals.js';
import { createPlayback, bindPlayback } from '../src/labs/playback.js';
import { modelFeedback } from '../src/labs/learning-path-feedback.js';
const near=(actual,expected,tolerance=1e-9)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} ≠ ${expected}`);

test('牛顿手算、零导数回退与保根区间',()=>{
  const two=models.safeguardedNewton({},2);near(two.value,17/12);near(two.residual,1/144);
  const plain=models.safeguardedNewton({start:0,method:'plain'},3);assert.equal(plain.value,0);assert.match(plain.last.kind,/导数为零/);
  assert.equal(models.safeguardedNewton({start:0},1).value,1);
  for(const target of [.5,1,2,8])for(const start of [0,.25,1,4]){
    const result=models.safeguardedNewton({target,start},12);
    for(const row of result.history){assert.ok(row.lower<=Math.sqrt(target)+1e-10);assert.ok(row.upper>=Math.sqrt(target)-1e-10);}
    assert.ok(result.checks.every(row=>row.pass));
    assert.ok(result.history.some(row=>row.kind==='二分保护')||result.residual<1e-12);
  }
});

test('采样独立计数、循环缓存及量化不改变事件频率',()=>{
  const r=models.embeddedSampling({signal:'constant'},24);
  assert.equal(r.acquired,13);assert.equal(r.processed,6);assert.equal(r.queued,6);assert.equal(r.dropped,1);
  assert.equal(r.lastSample.code,80);near(r.delta,.0125);near(r.lastSample.midpoint,1.00625);
  const faster=models.embeddedSampling({servicePeriod:20},24);assert.equal(faster.dropped,0);assert.equal(faster.processed,12);
  const phaseCrossings=models.embeddedSampling({},24).samples.filter(row=>row.time%100===0);
  assert.deepEqual(phaseCrossings.map(row=>row.code),[128,128,128]);
  const resolution=models.embeddedSampling({bits:12,signal:'constant'},24);assert.equal(resolution.lastSample.code,1280);assert.equal(resolution.dropped,1);
  for(const samplePeriod of [10,20,60])for(const servicePeriod of [20,40,100])for(const capacity of [2,6,10]){
    const state=models.embeddedSampling({samplePeriod,servicePeriod,capacity},24);
    assert.equal(state.acquired,Math.floor(240/samplePeriod)+1);
    assert.equal(state.acquired,state.processed+state.queued+state.dropped);
    assert.equal(state.slots.filter(Boolean).length,state.queued);assert.ok(state.checks.every(c=>c.pass));
  }
});

test('同刻先消费再采样，满队列不覆盖未读记录',()=>{
  const p={samplePeriod:10,servicePeriod:20,capacity:2};
  const before=models.embeddedSampling(p,1);assert.deepEqual(before.slots.map(x=>x?.time),[0,10]);
  const after=models.embeddedSampling(p,2);assert.equal(after.processed,1);assert.equal(after.dropped,0);assert.deepEqual(after.slots.map(x=>x?.time),[20,10]);
});

test('配分函数、简并权重、涨落热容独立验算',()=>{
  const r=models.boltzmannLevels({},5),q=Math.exp(-1),z=(1+q)**2;
  near(r.partition,z);near(r.mean,2*q/(1+q));near(r.heatCapacity,2*q/(1+q)**2);
  near(r.probabilities[1]/r.probabilities[0],2*q);
  assert.equal(models.boltzmannLevels({},1).partition,null);assert.equal(models.boltzmannLevels({},3).mean,null);
  for(const temperature of [.2,.5,1,4])for(const gap of [.5,1,2])for(const degeneracy of [1,2,4]){
    const state=models.boltzmannLevels({temperature,gap,degeneracy},5);
    near(state.probabilities.reduce((a,b)=>a+b,0),1);assert.ok(state.mean>=0&&state.mean<=2*gap);
    assert.ok(state.heatCapacity>=0);assert.ok(state.checks.every(c=>c.pass));
  }
});

test('误差反传有阶段门控，解析梯度与手算一致',()=>{
  const r=models.neuralBackprop({},5);near(r.prediction,.5);near(r.loss,.125);near(r.gradient,-.5);near(r.nextWeight,.6);near(r.nextLoss,.08);assert.ok(r.checks.every(c=>c.pass));
  assert.equal(models.neuralBackprop({},2).gradient,null);assert.equal(models.neuralBackprop({},4).nextWeight,null);
  const dead=models.neuralBackprop({weight:-.5},5);assert.equal(dead.gradient,0);assert.equal(dead.nextLoss,dead.loss);
  const kink=models.neuralBackprop({weight:0},5);assert.equal(kink.differentiable,false);assert.deepEqual(kink.checks,[]);
  const overshoot=models.neuralBackprop({input:2,weight:.1,rate:2,target:1},5);assert.ok(overshoot.nextLoss>overshoot.loss);
});

test('四科图形在起止与参数边界使用有限数值、正确可访问说明',()=>{
  for(const [id,config]of Object.entries(learningPathDefinitions)){
    const parameters=Object.fromEntries(config.fields.map(([key,,min])=>[key,min]));
    for(const p of [{},parameters]){
      const max=models[id](p,0).totalSteps;
      for(const step of [0,1,max]){
        const r=models[id](p,step),svg=learningPathVisuals[id](p,r);
        assert.match(svg,/role="img" aria-label="[^"]+"/);assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
        assert.match(modelFeedback(r),/当前步骤/);
      }
    }
  }
});

test('减少动态每个显示帧最多推进一步，暂停和销毁取消回调',()=>{
  const pending=new Map();let id=0;const output=[];
  const api=createPlayback({getMax:()=>20,onFrame:n=>output.push(n),interval:100,reducedMotion:true,request:fn=>{pending.set(++id,fn);return id;},cancel:i=>pending.delete(i)});
  const advance=t=>{const work=[...pending.values()];pending.clear();work.forEach(fn=>fn(t));};
  api.play();advance(0);advance(10000);assert.equal(api.state().step,1);advance(20000);assert.equal(api.state().step,2);
  api.motion(false);assert.equal(api.state().running,false);assert.equal(pending.size,0);
  api.play();advance(21000);advance(21500);assert.equal(api.state().step,7);api.dispose();assert.equal(pending.size,0);
});

test('隐藏页面暂停，重新显示不自动播放，卸载取消监听',()=>{
  const original=globalThis.document,listeners=new Map(),nodes=new Map();
  const owner={visibilityState:'visible',addEventListener:(k,fn)=>listeners.set(k,fn),removeEventListener:k=>listeners.delete(k)};
  globalThis.document=owner;
  const root={querySelector:s=>{if(!nodes.has(s))nodes.set(s,{setAttribute(){},value:'',max:0});return nodes.get(s);},addEventListener(){},removeEventListener(){}};
  try{
    const api=bindPlayback(root,{getMax:()=>5,onFrame(){},request:()=>1,cancel(){},reducedMotion:false});api.play();assert.equal(api.state().running,true);
    owner.visibilityState='hidden';listeners.get('visibilitychange')();assert.equal(api.state().running,false);
    owner.visibilityState='visible';listeners.get('visibilitychange')();assert.equal(api.state().running,false);
    api.dispose();assert.equal(listeners.size,0);
  }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});
