import test from 'node:test';
import assert from 'node:assert/strict';
import { nodeInterpolation, nodeInterpolationVisual } from '../src/labs/bench-node-interpolation.js';
import { pistonProcesses, pistonProcessesVisual } from '../src/labs/bench-piston-processes.js';

const near=(actual,expected,tol=1e-8)=>assert.ok(Math.abs(actual-expected)<tol,`${actual} should equal ${expected}`);
const exact=x=>1/(1+25*x*x);

function lagrange(x,grid) {
  return grid.reduce((sum,node,i)=>{
    const basis=grid.reduce((value,other,j)=>i===j?value:value*(x-other)/(node-other),1);
    return sum+basis*exact(node);
  },0);
}

test('三个节点时两条路径一致。任意当前核查点的值可按直接拉格朗日基函数复算',()=>{
  const preview=nodeInterpolation({},0);
  assert.equal(preview.equalError,null);
  assert.equal(preview.chebError,null);
  assert.ok(preview.points.every(point=>!Object.hasOwn(point,'equal')));
  const first=nodeInterpolation({},1);
  assert.equal(first.nodeCount,3);
  near(first.equalError,first.chebError);
  for(const {x,equal,cheb} of first.points){
    near(equal,1-25*x*x/26);
    near(cheb,equal);
  }
  for(const step of [1,2,4,7,10]){
    for(const {x,equal,cheb} of nodeInterpolation({maxNodes:21},step).points.filter((_,i)=>i%7===0)){
      const n=1+2*step;
      const left=Array.from({length:n},(_,i)=>-1+2*i/(n-1));
      const right=Array.from({length:n},(_,i)=>Math.cos(Math.PI*i/(n-1)));
      near(equal,lagrange(x,left),1e-9);
      near(cheb,lagrange(x,right),1e-9);
    }
  }
});

test('右端核查改变误差采样口径，不改变两组实际插值节点',()=>{
  const both=nodeInterpolation({maxNodes:21,range:'whole'},10);
  const right=nodeInterpolation({maxNodes:21,range:'edge'},10);
  assert.deepEqual(right.equalNodes,both.equalNodes);
  assert.deepEqual(right.chebNodes,both.chebNodes);
  assert.equal(right.points[0].x,.65);
  assert.equal(right.points.at(-1).x,1);
  assert.equal(right.equalError,Math.max(...right.points.map(p=>p.equalError)));
  assert.ok(right.equalError>50&&right.chebError<.02);
  assert.ok(right.checks.every(check=>check.pass));
});

test('实验限制节点步骤，不提前显示未来拟合的节点或读数',()=>{
  const one=nodeInterpolation({maxNodes:3},5);
  assert.equal(one.nodeCount,3);
  assert.equal(one.step,1);
  assert.equal(one.totalSteps,1);
  assert.ok(Number.isFinite(one.equalError));
  assert.equal(nodeInterpolation({maxNodes:500},500).nodeCount,21);
  assert.equal(nodeInterpolation({maxNodes:NaN},NaN).nodeCount,3);
});

test('同一时间轴的两条活塞路径不产生提前出现的点',()=>{
  const initial=pistonProcesses({},0),partial=pistonProcesses({},16),last=pistonProcesses({},64);
  assert.equal(initial.path.length,1);
  assert.equal(partial.path.length,17);
  assert.deepEqual(last.path.slice(0,17),partial.path);
  assert.equal(initial.isoWork,0);
  assert.equal(initial.adiWork,0);
  assert.equal(initial.adiTemperature,300);
  assert.equal(last.volume,4);
  near(last.isoPressure,50);
  near(last.adiPressure,100/2**1.4);
  near(last.isoWork,200*Math.log(2));
  near(last.adiWork,121.07085837,1e-7);
  near(last.adiTemperature,227.357484977,1e-7);
});

test('连续积分复核体积功、总能量及等体积情况',()=>{
  const parameters={ratio:3.6,pressure:195,volume:1.7,temperature:335,gamma:1.63};
  const r=pistonProcesses(parameters,39);
  const h=(r.volume-parameters.volume)/20000;
  const midpoint=exponent=>{
    let sum=0;
    for(let j=0;j<20000;j++) sum+=parameters.pressure*(parameters.volume/(parameters.volume+(j+.5)*h))**exponent;
    return sum*h;
  };
  near(r.isoWork,midpoint(1),1e-6);
  near(r.adiWork,midpoint(parameters.gamma),1e-6);
  near(r.adiTemperature,parameters.temperature*r.adiPressure*r.volume/(parameters.pressure*parameters.volume));
  assert.ok(r.checks.every(check=>check.pass));
  const constant=pistonProcesses({...parameters,ratio:1},64);
  assert.equal(constant.isoWork,0);
  assert.equal(constant.adiWork,0);
  assert.equal(constant.adiTemperature,335);
});

test('两幅图在所有步骤和两种宽度使用装置底图，以及有限的模型坐标',()=>{
  const old=globalThis.matchMedia;
  try {
    for(const matches of [false,true]){
      globalThis.matchMedia=()=>({matches});
      for(const [id,model,visual,conditions] of [
        ['nodeInterpolation',nodeInterpolation,nodeInterpolationVisual,[{maxNodes:21,range:'whole'},{maxNodes:3,range:'edge'},{maxNodes:21,range:'edge'}]],
        ['pistonProcesses',pistonProcesses,pistonProcessesVisual,[{ratio:4,volume:4,pressure:250,gamma:1.7},{ratio:1},{ratio:1.1,gamma:1.1}]],
      ]){
        for(const p of conditions){
          const final=model(p,0).totalSteps;
          for (let i=0;i<=final;i++){
            const svg=visual(p,model(p,i));
            assert.match(svg,/role="img"/);
            assert.match(svg,new RegExp('bench-'+id+'\.jpg'));
            assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
          }
        }
      }
    }
  } finally {
    if(old)globalThis.matchMedia=old;
    else delete globalThis.matchMedia;
  }
});
