import test from 'node:test';
import assert from 'node:assert/strict';
import { didDefinition, trendDifference, didVisual } from '../src/labs/bench-did.js';

test('基期之前没有估计、合成教学效果或未来观测', () => {
  const options = {trendGap:2,effect:12,shock:6,shockMode:'treatedOnly'};
  for(let frame=0;frame<=7;frame++){
    const result = trendDifference(options,frame);
    assert.equal(result.observations.length,frame);
    for(const key of ['estimate','effect','bias','lessonEstimate']) assert.equal(result[key],null);
    assert.equal(result.checks.length,0);
    assert.doesNotMatch(didVisual(options,result),/模型的未实施|估计偏差|NaN|Infinity/);
  }
  const baseline = trendDifference(options,7).observations.at(-1);
  assert.deepEqual(baseline,{period:7,control:18,treated:26,untreated:26});
});

test('共同冲击抵消，处理组冲击和原趋势差会带来独立偏差', () => {
  for(const shock of [-6,-3,0,3,6]){
    assert.equal(trendDifference({shock,shockMode:'common'},8).estimate,-4);
    assert.equal(trendDifference({shock,shockMode:'common'},12).bias,0);
    assert.equal(trendDifference({shock,shockMode:'treatedOnly'},12).bias,shock);
    assert.equal(trendDifference({shock,shockMode:'none'},12).bias,0);
  }
  const drift = trendDifference({trendGap:1,shock:3,shockMode:'common'},12);
  assert.equal(drift.effect,-4);
  assert.equal(drift.estimate,1);
  assert.equal(drift.bias,5);
  assert.equal(drift.lessonEstimate,34);
});

test('按独立四格均值核算每个分期，并验证所有控件极端值在坐标内', () => {
  for(const trendGap of [-2,.5,2]) for(const effect of [-12,0,12])
  for(const shock of [-6,6]) for(const shockMode of didDefinition.select[2].map(([id])=>id)){
    for(let frame=8;frame<=12;frame++){
      const p = {trendGap,effect,shock,shockMode};
      const r = trendDifference(p,frame);
      const [t0,c0] = [r.observations[6].treated,r.observations[6].control];
      const [t1,c1] = [r.observations.at(-1).treated,r.observations.at(-1).control];
      assert.equal((t1-c1)-(t0-c0),r.estimate);
      assert.equal(r.bias,trendGap*(frame-7)+(shockMode==='treatedOnly'?shock:0));
      assert.ok(r.observations.every(row=>['control','treated','untreated'].every(key=>row[key]>=0&&row[key]<=60)));
      assert.ok(r.checks[0].pass);
      const svg = didVisual(p,r);
      assert.match(svg,/bench-trendDifference\.jpg/);
      assert.match(svg,/模型的未实施/);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    }
  }
});

test('准备范围边界和画面提示遵循控件定义', () => {
  assert.equal(didDefinition.chapterId,'causal-case');
  assert.equal(trendDifference({},100).step,12);
  assert.equal(trendDifference({},-1).step,0);
  assert.equal(trendDifference({effect:999},12).effect,12);
  assert.equal(trendDifference({effect:NaN},12).effect,-4);
  assert.equal(trendDifference({trendGap:.3,shock:.7,shockMode:'treatedOnly'},12).checks[0].pass,true);
  assert.match(didVisual({},trendDifference({},8)),/两组差分 -4 分钟，教学设定 -4 分钟，估计偏差 0 分钟/);
});
