import test from 'node:test';
import assert from 'node:assert/strict';
import {impactRestitution,trainingImputer,teachingPhysicsDataVisuals as visuals} from '../src/labs/teaching-physics-data.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('恢复系数半恢复碰撞可独立算出速度、冲量及动能减少',()=>{
 const r=impactRestitution({},100);near(r.contactTime,.8);near(r.v1,0);near(r.v2,1.5);near(r.momentum,3);near(r.kinetic,2.25);near(r.lostEnergy,2.25);near(r.impulse1,-3);near(r.impulse2,3);
 assert.ok(r.checks.every(c=>c.pass));assert.equal(impactRestitution({},15).collided,false);assert.equal(impactRestitution({},16).collided,true);
});
test('弹性/完全非弹性边界与不追近情境不伪造碰撞',()=>{
 const elastic=impactRestitution({restitution:1},100);near(elastic.v1,-1);near(elastic.v2,2);near(elastic.kinetic,4.5);
 const sticky=impactRestitution({restitution:0},100);near(sticky.v1,1);near(sticky.v2,1);near(sticky.kinetic,1.5);
 const apart=impactRestitution({velocity1:1,velocity2:2},100);assert.equal(apart.contactTime,null);assert.equal(apart.collided,false);near(apart.impulse1,0);near(apart.lostEnergy,0);
 for(const m1 of [.5,1,3])for(const m2 of [.5,2,3])for(const e of [0,.5,1])for(const step of [0,10,40,100]){const r=impactRestitution({mass1:m1,mass2:m2,restitution:e},step);assert.ok(r.checks.every(c=>c.pass));assert.ok(r.x2-r.x1>=.6-1e-9);}
});
test('训练拟合再应用的结果与验证偏移保持独立',()=>{
 const r=trainingImputer({},5);near(r.fillValue,5);near(r.validationMean,13);near(r.sensitivity,0);assert.deepEqual(r.filledTrain,[2,5,4,6,5,8]);assert.deepEqual(r.validationMask,[0,1,0,1]);
 const shifted=trainingImputer({validationShift:20},5);near(shifted.fillValue,5);near(shifted.validationMean,23);assert.ok(shifted.checks.every(c=>c.pass));
 assert.equal(trainingImputer({},0).fillValue,null);assert.deepEqual(trainingImputer({},1).filledValidation,[20,null,22,null]);
});
test('错误混合拟合确实随验证集改变且明确隔离失败',()=>{
 const r=trainingImputer({fitScope:'pooled'},5),next=trainingImputer({fitScope:'pooled',validationShift:2},5);
 near(r.fillValue,62/6);near(r.validationMean,47/3);near((next.fillValue-r.fillValue)/2,1/3);assert.equal(r.checks.at(-1).pass,false);assert.match(r.explanation,/未通过/);
 assert.equal(r.trainMask.reduce((a,b)=>a+b,0),2);assert.match(visuals.trainingImputer({},r),/错误对照/);
});
test('两学科图在所有阶段与主要边界可渲染',()=>{
 for(const[id,model,p]of[['impactRestitution',impactRestitution,{mass1:.5,velocity1:1,velocity2:2}],['trainingImputer',trainingImputer,{fitScope:'pooled',validationShift:20,trainLast:12}]])for(let step=0;step<=model(p).totalSteps;step++){
  const svg=visuals[id](p,model(p,step));assert.match(svg,/role="img"/);assert.doesNotMatch(svg,/NaN|undefined|Infinity/);
 }
});
