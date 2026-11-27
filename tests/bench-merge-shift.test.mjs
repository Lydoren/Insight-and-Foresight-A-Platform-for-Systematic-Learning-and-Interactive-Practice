import test from 'node:test';
import assert from 'node:assert/strict';
import { externalMergeDefinition, externalMerge, externalMergeVisual } from '../src/labs/bench-external-merge.js';
import { priorShiftDefinition, priorShift, priorShiftVisual } from '../src/labs/bench-prior-shift.js';
import { displayLabMetric, makePacket, comparePacket } from '../src/labs/reproduction.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a + ' differs from ' + b);

test('外存归并逐页计数，全部缓冲/输入规模满足物化轮数和容量', () => {
  for (const pages of [8,10,12,14,16]) for (const buffers of [3,4,5,6]) {
    const parameters={pages,buffers};
    const initial=externalMerge(parameters);
    assert.equal(initial.reads+initial.writes,0);
    const expectedRounds=1+Math.ceil(Math.log(Math.ceil(pages/buffers))/Math.log(buffers-1));
    const final=externalMerge(parameters,initial.totalSteps);
    assert.equal(final.pass,expectedRounds);
    assert.equal(final.reads,pages*expectedRounds);
    assert.equal(final.writes,pages*expectedRounds);
    assert.ok(final.checks.every(check=>check.pass));
    assert.deepEqual(final.sorted.map(record=>record.id).sort((a,b)=>a-b),Array.from({length:pages*2},(_,i)=>i+1));
    assert.deepEqual(final.sorted,final.sorted.toSorted((a,b)=>a.key-b.key||a.id-b.id));
    let reads=0,writes=0;
    for (let frame=1;frame<=initial.totalSteps;frame+=1) {
      const state=externalMerge(parameters,frame);
      assert.ok(state.loaded.length+(state.pass>1 && state.active!=='done'?1:0)<=buffers);
      assert.ok(state.loaded.every(page=>page.length<=2)&&state.outgoing.length<=2);
      assert.ok(state.reads>=reads&&state.reads<=reads+1);
      assert.ok(state.writes>=writes&&state.writes<=writes+1);
      const activity={read:[1,0],write:[0,1]}[state.active]||[0,0];
      assert.deepEqual([state.reads-reads,state.writes-writes],activity);
      reads=state.reads;
      writes=state.writes;
      if (frame<initial.totalSteps) assert.equal(state.sorted.length,0);
    }
  }
});

test('外存归并示例六种时间/缓冲组合不丢同键身份，改变缓冲实际减少轮数', () => {
  for (const layout of ['mixed','same','ordered']) {
    const a=externalMerge({pages:12,buffers:3,layout},999);
    const b=externalMerge({pages:12,buffers:5,layout},999);
    assert.deepEqual(a.sorted,b.sorted);
    assert.deepEqual([a.pass,b.pass],[3,2]);
    assert.deepEqual([a.reads+a.writes,b.reads+b.writes],[72,48]);
    if (layout==='same') {
      assert.deepEqual(a.sorted.map(record=>record.key),Array(24).fill(20));
      assert.deepEqual(a.sorted.map(record=>record.id),Array.from({length:24},(_,i)=>i+1));
    }
  }
  assert.equal(externalMerge({buffers:-3,pages:Infinity,layout:'?'},NaN).step,0);
});

test('预警矩阵逐帧揭示，不在早期显示后续格，预期记录数守恒', () => {
  const before=priorShift({},0);
  assert.equal(before.positive,null);
  const base=priorShift({},1);
  assert.deepEqual([base.positive,base.negative],[200,800]);
  assert.equal(base.trueAlerts,null);
  const positives=priorShift({},2);
  assert.deepEqual([positives.trueAlerts,positives.missed],[170,30]);
  assert.equal(positives.falseAlerts,null);
  const branches=priorShift({},3);
  assert.deepEqual([branches.falseAlerts,branches.correctSilence],[80,720]);
  assert.equal(branches.ppv,null);
  const combined=priorShift({},4);
  assert.deepEqual([combined.allAlerts,combined.noAlerts],[250,750]);
  close(combined.ppv,0.68);
  close(displayLabMetric('priorShift','ppv','%',combined.ppv),68);
  assert.equal(combined.reference,null);
  assert.equal(priorShift({},5).difference,0);
});

test('固定召回率仍有比例影响，条件率变化后旧口径估计过高', () => {
  const fewer=priorShift({prevalence:2},5);
  assert.deepEqual([fewer.trueAlerts,fewer.falseAlerts],[17,98]);
  close(fewer.ppv,17/115);
  assert.equal(fewer.difference,0);
  const changed=priorShift({prevalence:2,recall:60,falseRate:20},100);
  assert.deepEqual([changed.trueAlerts,changed.falseAlerts],[12,196]);
  close(changed.reference,17/115);
  close(changed.ppv,12/208);
  assert.ok(changed.difference<0);
  const empty=priorShift({recall:0,falseRate:0},5);
  assert.equal(empty.allAlerts,0);
  assert.equal(empty.ppv,null);
  assert.equal(empty.difference,null);
  const bound=priorShift({prevalence:-2,recall:103,falseRate:45},5);
  assert.deepEqual([bound.prevalence,bound.recall,bound.falseRate],[0,100,40]);
});

test('两个新实验导出正确定义的冻结参数与逐步读数，可复查', () => {
  const merge=makePacket('externalMerge',{buffers:5,pages:12,layout:'same'});
  const shift=makePacket('priorShift',{prevalence:2,recall:60,falseRate:20});
  assert.deepEqual(merge.samples[1].values,{pass:2,reads:24,writes:24});
  close(shift.samples[1].values.ppv,12/208);
  for (const packet of [merge,shift]) {
    const verification=comparePacket(packet);
    assert.ok(verification.samples.every(sample=>sample.rows.every(row=>row.match)));
  }
});

test('新实验图形与四则读数配套，有可访问标题且坐标有效', () => {
  assert.equal(externalMergeDefinition.chapterId,'cs-db-internals-join-plans');
  assert.equal(priorShiftDefinition.chapterId,'data-classification-transfer');
  const p={buffers:6,pages:16,layout:'same'};
  const d={prevalence:3,recall:85,falseRate:5};
  for (const [parameters,model,visual,pattern] of [[p,externalMerge,externalMergeVisual,/外存归并排序/],[d,priorShift,priorShiftVisual,/正例比例变化与可信度/]]) {
    for (let frame=0;frame<=model(parameters).totalSteps;frame+=1) {
      const svg=visual(parameters,model(parameters,frame));
      assert.match(svg,/role="img" aria-label=/);
      assert.match(svg,pattern);
      assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    }
  }
});
