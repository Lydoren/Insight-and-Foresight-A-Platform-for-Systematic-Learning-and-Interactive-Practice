import test from 'node:test';
import assert from 'node:assert/strict';
import { phasePortrait, phaseVisual } from '../src/labs/bench-phase.js';

test('前向相图重算返回对应收缩、边界及增长，后向方法在同一区间收缩', () => {
  for (const [h,sign] of [[.2,-1],[.4,0],[.5,1]]) {
    const p={damping:1,omega:2,h};
    const r=phasePortrait(p,4);
    assert.equal(Math.sign(Math.abs(r.factor-1)<1e-10?0:r.factor-1),sign);
    const back=phasePortrait({...p,method:'backward'},4);
    assert.ok(back.factor<1);
    let x=1,y=0;
    for(let i=0;i<4;i++) [x,y]=[(1-h)*x-2*h*y,2*h*x+(1-h)*y];
    const numerical=r.path.at(-1);
    assert.ok(Math.hypot(numerical.x-x,numerical.y-y)<1e-10);
  }
});
test('最强增长仍留在相图边界，静止原点场无无效坐标', () => {
  const p={damping:0,omega:2,h:.5};
  const r=phasePortrait(p,10);
  assert.ok(Math.abs(r.radius-32)<1e-9);
  assert.ok(r.extent>r.radius);
  const staticState=phasePortrait({damping:0,omega:0},22);
  assert.equal(staticState.radius,1);
  assert.equal(staticState.error,0);
  assert.doesNotMatch(phaseVisual(p,r),/NaN|Infinity|undefined/);
  assert.doesNotMatch(phaseVisual({},staticState),/NaN|Infinity|undefined/);
});
