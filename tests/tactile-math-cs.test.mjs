import test from 'node:test';
import assert from 'node:assert/strict';
import {tactileMathCsModels as m} from '../src/labs/tactile-math-cs-models.js';
test('complex rotation preserves modulus',()=>{const r=m.complex({radius:2,angle:90},60);assert.ok(Math.abs(r.x)<1e-12);assert.equal(r.y,2);});
test('alternating geometric convergence',()=>{const r=m.series({ratio:-.5},30);assert.ok(r.error<1e-8);});
test('least squares satisfies normal equations',()=>{const r=m.leastSquares({noise:1},60);assert.equal(r.slope,2);assert.equal(r.intercept,1);assert.equal(r.sse,4);});
test('linear program known optimum',()=>assert.equal(m.linearProgram({},3).optimum,12));
test('linked list inserts at each valid boundary',()=>{assert.deepEqual(m.linkedList({index:0,value:4},3).values,[4,10,20,30]);assert.deepEqual(m.linkedList({index:3,value:4},3).values,[10,20,30,4]);});
test('heap final invariant',()=>{for(const value of [0,9,99]){const r=m.heap({value},99);r.values.forEach((v,i)=>{if(i)assert.ok(r.values[(i-1)>>1]<=v);});}});
test('instruction writeback only at final phase',()=>{assert.equal(m.instruction({operand:5},2).acc,7);assert.equal(m.instruction({operand:5},3).acc,12);});
test('paging preserves offset including boundaries',()=>{for(const address of [0,1023,1024,16383]){const r=m.paging({address},3);assert.equal(r.physical%1024,address%1024);assert.equal(r.page,Math.floor(address/1024));}});
import {newScene} from '../src/labs/tactile-math-cs-scenes.js';
test('all scenes use finite model driven coordinates and accessible titles',()=>{for(const [id,model] of Object.entries(m)){for(const s of [0,99]){const svg=newScene(id,{},model({},s));assert.match(svg,/<title>/);assert.doesNotMatch(svg,/NaN|undefined|Infinity/);}}assert.equal(newScene('unknown',{},{}),null);});

test('heap includes append even without sift',()=>{const a=m.heap({value:99},0),b=m.heap({value:99},99);assert.equal(a.values.length,7);assert.equal(b.values.length,8);assert.equal(b.totalSteps,1);});


test('least-squares samples remain visible throughout the parameter range',()=>{
 for(const noise of [-2,0,2])for(const step of [0,60]){
  const svg=newScene('leastSquares',{noise},m.leastSquares({noise},step));
  const circles=[...svg.matchAll(/<circle cx="([-.0-9]+)" cy="([-.0-9]+)" r="12"/g)];
  assert.equal(circles.length,5);
  for(const m of circles){assert.ok(+m[1]>=12&&+m[1]<=828);assert.ok(+m[2]>=12&&+m[2]<=488);}
 }
});
