import test from 'node:test';
import assert from 'node:assert/strict';
import { inquiryModels as m, WINDOW_VALUES, KNAPSACK_ITEMS } from '../src/labs/inquiry-models.js';
import { inquiryDefinitions } from '../src/labs/inquiry-config.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ≠ ${b}`);
test('向量平移保留方向，投影残差垂直且分量守恒',()=>{
 const v=m.vector({ux:2,uy:1,vx:1,vy:2},100);assert.deepEqual([v.x,v.y],[3,3]);near(v.length,Math.sqrt(18));
 for(const angle of [0,30,90,180]){const r=m.projection({x:3,y:2,angle},70);near(r.px+r.rx,3);near(r.py+r.ry,2);near(r.rx*r.dx+r.ry*r.dy,0);near(r.dot**2+r.error**2,13);}
});
test('泰勒截断独立算例与零点',()=>{near(m.taylor({order:5,x:1}).value,1-1/6+1/120);near(m.taylor({order:9,x:0}).value,0);assert.ok(m.taylor({order:9,x:1}).error<m.taylor({order:3,x:1}).error);});
test('滑窗每个状态与完整独立求和一致，最大值只统计已见窗口',()=>{for(let size=2;size<=5;size++)for(let s=0;s<=10-size;s++){const r=m.sliding({size},s);near(r.sum,WINDOW_VALUES.slice(s,s+size).reduce((a,b)=>a+b,0));near(r.best,Math.max(...Array.from({length:s+1},(_,i)=>WINDOW_VALUES.slice(i,i+size).reduce((a,b)=>a+b,0))));if(s)near(r.sum,m.sliding({size},s-1).sum-r.removed+r.added);}});
test('背包与穷举所有子集一致，不重复选择物品',()=>{for(let capacity=3;capacity<=10;capacity++)for(let step=0;step<=4;step++){const r=m.knapsack({capacity},step);let expected=0;for(let mask=0;mask<2**step;mask++){let w=0,v=0;KNAPSACK_ITEMS.slice(0,step).forEach((a,i)=>{if(mask&(1<<i)){w+=a.weight;v+=a.value;}});if(w<=capacity)expected=Math.max(expected,v);}assert.equal(r.value,expected);assert.equal(new Set(r.chosen).size,r.chosen.length);assert.ok(r.weight<=capacity);}});
test('RC充电初值、时间常数与欧姆关系',()=>{const p={resistance:2,capacitance:500,voltage:6},a=m.rc(p,0),b=m.rc(p,24);near(a.tau,1);near(a.value,0);near(a.current,3);near(b.time,1);near(b.value,6*(1-Math.exp(-1)));near(b.current/1000*b.resistance+b.value,6);});
test('频率响应静态与共振点幅值，以及阻尼峰值偏移',()=>{const p={damping:.2,natural:2,force:1};near(m.resonance(p,0).amplitude,1);near(m.resonance(p,40).amplitude,2.5);near(m.resonance(p,40).frequency,2);assert.ok(m.resonance(p).peakRatio<1);});
test('基准率四格期望数守恒，阳性预测值与敏感度不同',()=>{const r=m.bayes({prevalence:5,sensitivity:90,specificity:95},100);near(r.tp,450);near(r.fp,475);near(r.tp+r.fp+r.tn+r.fn,10000);near(r.precision,450/925);assert.ok(r.precision<r.sensitivity);});
test('已知入样机会的逆概率加权恢复双层总体均值',()=>{const r=m.selection({share:50,rateA:80,rateB:20},100);near(r.truth,60);near(r.sampleMean,72);near(r.bias,12);near(r.weightedMean,60);near(m.selection({share:30,rateA:40,rateB:40}).bias,0);});
test('所有配置边界与起终状态为有限数，过程范围有效',()=>{
 for(const [type,c] of Object.entries(inquiryDefinitions)){const defaults=Object.fromEntries(c.fields.map(([k,,,,,v])=>[k,v]));for(const p of [defaults,...c.fields.flatMap(([k,,min,max])=>[{...defaults,[k]:min},{...defaults,[k]:max}])])for(const s of [-100,0,50,999]){const r=m[type](p,s);assert.ok(r.step>=0&&r.step<=r.totalSteps);const check=x=>{if(typeof x==='number')assert.ok(Number.isFinite(x));else if(x&&typeof x==='object')Object.values(x).forEach(check);};check(r);}}
});
