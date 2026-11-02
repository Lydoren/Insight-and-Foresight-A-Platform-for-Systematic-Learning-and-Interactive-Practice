import test from 'node:test';
import assert from 'node:assert/strict';
import { tactileDefinitions } from '../src/labs/tactile-physics-data-config.js';
import { tactileModels } from '../src/labs/tactile-physics-data-models.js';
import { newScene } from '../src/labs/tactile-physics-data-scenes.js';
test('all eight scenes render accessible finite model-driven SVG over playback endpoints',()=>{for(const [id,d] of Object.entries(tactileDefinitions)){const p=Object.fromEntries(d.fields.map(f=>[f[0],f[5]]));for(const t of [0,50,100]){const r=tactileModels[id](p,t),svg=newScene(id,p,r);assert.match(svg,/<svg/);assert.match(svg,/role="img"/);assert.match(svg,/<title>/);assert.doesNotMatch(svg,/NaN|Infinity|undefined/);}}assert.equal(newScene('unknown',{},{}),null)});
import {lever,collision,conduction,refraction,abtest,pca,roc,forecast,tactileModel} from '../src/labs/tactile-physics-data-models.js';
test('lever torque balance and force arm scale',()=>{assert.equal(lever({left:6,right:3,arm:2}).net,0);assert.equal(lever({left:4,right:4,arm:1}).net,0)});
test('collision conserves momentum over unequal masses and restitution',()=>{for(const m1 of [.2,1,5])for(const m2 of [.2,2,5])for(const e of [0,.4,1]){const r=collision({m1,m2,speed:3,elasticity:e});assert.ok(Math.abs(r.momentum-r.finalMomentum)<1e-10);assert.ok(r.energyAfter<=r.energyBefore+1e-10);if(e===1)assert.ok(Math.abs(r.energyBefore-r.energyAfter)<1e-10)}});
test('steady conduction obeys length inverse law and endpoint temperatures',()=>{const a=conduction({length:.5}),b=conduction({length:1});assert.equal(a.flux,2*b.flux);assert.equal(a.temperatures[0],a.hot);assert.equal(a.temperatures.at(-1),a.cold)});
test('Snell law and total internal reflection',()=>{const r=refraction({angle:40,n1:1,n2:1.5});assert.ok(Math.abs(Math.sin(r.angle*Math.PI/180)-1.5*Math.sin(r.refracted*Math.PI/180))<1e-12);assert.equal(refraction({angle:60,n1:1.5,n2:1}).refracted,null);assert.equal(refraction({angle:0}).refracted,0)});
test('AB uncertainty shrinks by square root sample size',()=>{assert.equal(abtest({n:100}).se,2*abtest({n:400}).se)});
test('PCA eigenvalues preserve total centered variance',()=>{const r=pca({angle:35,spread:.4}),trace=r.points.reduce((v,p)=>v+((p.x-r.mx)**2+(p.y-r.my)**2)/30,0);assert.ok(Math.abs(trace-r.lambda1-r.lambda2)<1e-10);assert.ok(r.lambda1>=r.lambda2);assert.ok(r.explained>=.5&&r.explained<=1)});
test('ROC threshold endpoints and monotonicity',()=>{assert.equal(roc({threshold:0}).tpr,1);assert.equal(roc({threshold:1}).fpr,0);let last=roc({threshold:0});for(let t=.05;t<=1;t+=.05){const r=roc({threshold:t});assert.ok(r.tpr<=last.tpr&&r.fpr<=last.fpr);last=r}});
test('forecast alpha one predicts most recent observed value',()=>{const r=forecast({alpha:1});assert.equal(r.next,r.source.at(-1));assert.equal(r.fit[5],r.source[4])});
test('malformed parameters clamp to finite meaningful results and unknown stays null',()=>{for(const fn of [lever,collision,conduction,refraction,abtest,pca,roc,forecast]){const r=fn({angle:Infinity,n:NaN,m1:-5});for(const v of Object.values(r))if(typeof v==='number')assert.ok(Number.isFinite(v));}assert.equal(tactileModel('unknown'),null)});


test('advanced integer steps clamp and collision reaches the corresponding physical fraction',()=>{for(const model of Object.values(tactileModels)){for(const [input,want] of [[-5,0],[50,50],[150,100]]){const r=model({},input);assert.equal(r.step,want);assert.equal(r.totalSteps,100);assert.equal(r.fraction,want/100);}}assert.equal(tactileModels.collision({},50).time,.5);});


test('ROC playback scans actual thresholds and its displayed counts agree',()=>{
 const start=tactileModels.roc({threshold:.2},0), middle=tactileModels.roc({threshold:.2},50), end=tactileModels.roc({threshold:.2},100);
 assert.equal(start.threshold,1);assert.equal(start.tp,0);assert.equal(start.fp,0);
 assert.ok(Math.abs(middle.threshold-.6)<1e-10);assert.ok(Math.abs(end.threshold-.2)<1e-10);
 assert.deepEqual([end.tp,end.fp,end.tn,end.fn],[roc({threshold:.2}).tp,roc({threshold:.2}).fp,roc({threshold:.2}).tn,roc({threshold:.2}).fn]);
});

test('zero incoming speed keeps both carts stationary through playback',()=>{
 const initial=newScene('collision',{},tactileModels.collision({speed:0},0));
 const final=newScene('collision',{},tactileModels.collision({speed:0},100));
 const positions=s=>[...s.matchAll(/transform="translate\(([-.0-9]+),265\)"/g)].map(m=>+m[1]);
 assert.deepEqual(positions(initial),[190,470]);assert.deepEqual(positions(final),positions(initial));
});

test('PCA projection stays in the canvas at extreme sample angles',()=>{
 for(const angle of [-90,0,90])for(const step of [0,100]){
  const svg=newScene('pca',{},tactileModels.pca({angle,spread:1},step));
  for(const match of svg.matchAll(/<circle cx="([-.0-9]+)" cy="([-.0-9]+)"/g)){
   assert.ok(+match[1]>0&&+match[1]<900);assert.ok(+match[2]>0&&+match[2]<520);
  }
 }
});
