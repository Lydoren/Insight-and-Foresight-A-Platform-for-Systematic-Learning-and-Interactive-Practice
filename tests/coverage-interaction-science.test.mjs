import test from 'node:test';
import assert from 'node:assert/strict';
import {definitions,models,visuals,compute,draw} from '../src/labs/coverage-interaction-science.js';
import {courses} from '../src/content/index.js';
const near=(actual,expected,tolerance=1e-10)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);

test('四分之一模型的Fr、Re及时间尺度分别与独立手算相符',()=>{
  const r=models.scaleFlume({scale:4,speed:2,depth:.5},50);
  near(r.lambda,.25);near(r.modelDepth,.125);near(r.modelSpeed,1);
  near(r.prototypeTime,2.5);near(r.modelTime,1.25);
  near(r.prototypeDistance,5);near(r.modelDistance,1.25);
  near(r.prototypeFr,2/Math.sqrt(9.81*.5));near(r.modelFr,r.prototypeFr);
  near(r.prototypeRe,1e6);near(r.modelRe,125000);near(r.reynoldsRatio,.125);
  near(r.prototypePosition,.5);near(r.modelPosition,.5);
  assert.ok(r.checks.every(c=>c.pass));
});

test('同速误用不会伪造相似：1/25模型Fr为5倍，缩放时刻模型超前',()=>{
  const matched=models.scaleFlume({scale:25,speed:.6,depth:.3},100);
  near(matched.modelSpeed,.12);near(matched.modelDepth,.012);near(matched.froudeRatio,1);near(matched.reynoldsRatio,.008);
  const wrong=models.scaleFlume({scale:25,speed:.6,depth:.3,rule:'equal'},100);
  near(wrong.froudeRatio,5);near(wrong.reynoldsRatio,.04);near(wrong.modelPosition,5);near(wrong.prototypePosition,1);
  assert.equal(wrong.checks.some(c=>c.label==='弗劳德数一致'),false);
  assert.match(wrong.explanation,/不能保持Fr/);
});

test('相似缩放在全部进度和参数边界保持，时间和距离单调',()=>{
  for(const scale of [2,20,50])for(const speed of [.1,2])for(const depth of [.1,1]){
    let previous=-1;
    for(const step of [0,1,25,50,100]){
      const r=models.scaleFlume({scale,speed,depth},step);
      near(r.prototypePosition,r.modelPosition);
      assert.ok(r.modelTime>previous);previous=r.modelTime;
      assert.ok(r.checks.every(c=>c.pass));
    }
  }
});

test('窗口统计使用最近已到标签，手算均值、MAE、历史正常带',()=>{
  const r=models.residualMonitor({window:4,delay:2,shift:0},10);
  assert.equal(r.available,8);assert.deepEqual(r.windowRows.map(x=>x.t),[5,6,7,8]);
  near(r.windowMean,-.005);near(r.mae,.025);near(r.baselineMean,0);near(r.baselineSigma,Math.sqrt(.006/7));
  assert.equal(r.alarm,0);assert.deepEqual(r.pending.map(x=>x.t),[9,10]);
  assert.ok(r.checks.every(c=>c.pass));
});

test('未满窗口或无真实标签时不提前判正常，阈值相等不报警',()=>{
  const empty=models.residualMonitor({delay:8},4);
  assert.equal(empty.available,0);assert.equal(empty.windowMean,null);assert.equal(empty.mae,null);assert.equal(empty.alarm,null);
  const partial=models.residualMonitor({window:10,delay:2},7);
  assert.equal(partial.windowRows.length,5);assert.equal(partial.alarm,null);
  const boundary=models.residualMonitor({pattern:'step',shift:.25,threshold:.25,window:8,delay:0},40);
  near(boundary.windowMean,.25);assert.equal(boundary.alarm,0);
});

test('没有未来标签泄漏：变化前不同未来幅度产生完全相同的可用证据',()=>{
  const beforeA=models.residualMonitor({shift:.6,delay:8,pattern:'step'},32);
  const beforeB=models.residualMonitor({shift:-.6,delay:8,pattern:'step'},32);
  assert.equal(beforeA.available,24);
  assert.deepEqual(beforeA.series,beforeB.series);assert.deepEqual(beforeA.history,beforeB.history);
  assert.equal(beforeA.windowMean,beforeB.windowMean);
  for(const pending of beforeA.pending){assert.deepEqual(Object.keys(pending),['t','prediction']);assert.ok(pending.t<=beforeA.step);}
  const first=models.residualMonitor({shift:.6,delay:8,pattern:'step'},33);
  assert.equal(first.series.at(-1).t,25);near(first.series.at(-1).residual,.57);
  assert.ok(first.series.every(row=>row.arrival<=first.step));
});

test('重新计算更晚时刻不改写历史窗口，无回填未来数据',()=>{
  const p={shift:.4,window:4,delay:3,threshold:.12,pattern:'ramp'};
  const prefix=models.residualMonitor(p,37),later=models.residualMonitor(p,60);
  assert.deepEqual(later.series.slice(0,prefix.series.length),prefix.series);
  assert.deepEqual(later.history.slice(0,prefix.history.length),prefix.history);
});

test('正负突变均报警，较长标签延迟推迟真实可知的报警时刻',()=>{
  for(const shift of [-.4,.4]){
    const p={shift,pattern:'step',window:4,threshold:.12};
    const fast=models.residualMonitor({...p,delay:0},60),slow=models.residualMonitor({...p,delay:5},60);
    assert.equal(fast.alarm,1);assert.equal(slow.alarm,1);
    assert.ok(fast.firstAlertAt>=25);assert.equal(slow.firstAlertAt,fast.firstAlertAt+5);
    assert.equal(Math.sign(fast.windowMean),Math.sign(shift));
  }
});

test('单次尖峰退出窗口后告警解除，平稳序列不制造持续偏移',()=>{
  const p={shift:.6,pattern:'spike',window:4,threshold:.12,delay:0};
  assert.equal(models.residualMonitor(p,25).alarm,1);
  assert.equal(models.residualMonitor(p,29).alarm,0);
  const stable=models.residualMonitor({shift:0,window:4,threshold:.04,delay:0},60);
  assert.equal(stable.firstAlertAt,null);assert.ok(stable.history.every(row=>!row.alarm));
});

test('固定输入可复现，缺失/非有限参数和越界帧回到有界状态',()=>{
  for(const [id,model]of Object.entries(models)){
    assert.deepEqual(model({},30),model({},30));
    const dirty=Object.fromEntries(definitions[id].fields.map(([key])=>[key,NaN]));
    assert.deepEqual(model(dirty,Infinity),model({},0));
    assert.equal(model({},-5).step,0);
    assert.equal(model({},1e6).step,model({},0).totalSteps);
  }
});

test('定义绑定真实章节，SVG含可访问读数且端点无非有限坐标',()=>{
  for(const [id,config]of Object.entries(definitions)){
    const course=courses.find(c=>c.id===config.courseId);
    assert.ok(course?.chapters.some(ch=>ch.id===config.chapterId));
    for(const boundary of ['min','max']){
      const p=Object.fromEntries(config.fields.map(([key,,min,max])=>[key,boundary==='min'?min:max]));
      for(const mode of config.select[2])for(const step of [0,1,models[id](p,0).totalSteps]){
        p[config.select[0]]=mode[0];
        const result=models[id](p,step),output=visuals[id](p,result);
        assert.match(output,/viewBox="0 0 800 460" role="img" aria-label="[^"]+"/);
        assert.doesNotMatch(output,/NaN|undefined|Infinity/);
        assert.ok(result.checks.every(c=>c.pass));
      }
    }
  }
  assert.deepEqual(compute('scaleFlume',{},0),models.scaleFlume({},0));
  assert.match(draw('residualMonitor',{},0),/只绘制已知观测/);
  assert.throws(()=>compute('not-a-model',{},0),RangeError);
  assert.throws(()=>draw('not-a-model',{},0),RangeError);
});
