import test from 'node:test';
import assert from 'node:assert/strict';
import { deadlockDefinition, deadlockBench, deadlockVisual } from '../src/labs/bench-deadlock.js';

function framesFor(strategy) {
  const parameters = {strategy};
  const {totalSteps} = deadlockBench(parameters);
  return Array.from({length:totalSteps+1},(_,step) => deadlockBench(parameters,step));
}

function hasCycle(snapshot) {
  const edges = new Map();
  for (const lock of snapshot.heldLocks) {
    if (lock.owner) edges.set('R'+lock.lock,lock.owner);
  }
  for (const request of snapshot.waiting) edges.set(request.job,'R'+request.lock);
  for (const first of ['A','B']) {
    const visited = new Set();
    for (let next = first; next; next = edges.get(next)) {
      if (visited.has(next)) return true;
      visited.add(next);
    }
  }
  return false;
}

test('相反的申请顺序先产生单向等待，第 4 步形成可追踪的死锁环', () => {
  const frames = framesFor('opposite');
  assert.deepEqual(frames.map(row => row.event.type),['ready','grant','grant','wait','wait']);
  assert.deepEqual(frames.map(row => row.blocked),[0,0,0,1,2]);
  assert.deepEqual(frames[3].waiting,[{job:'A',lock:2,owner:'B'}]);
  const result = frames.at(-1);
  assert.deepEqual(result.waiting,[{job:'A',lock:2,owner:'B'},{job:'B',lock:1,owner:'A'}]);
  assert.equal(result.cycles,1);
  assert.equal(result.completed,0);
  assert.equal(result.success,false);
  assert.deepEqual(result.checks.map(row => [row.actual,row.expected,row.pass]),[[0,2,false]]);
});

test('统一锁序允许短暂排队，释放之后任务按实际占用继续', () => {
  const frames = framesFor('ordered');
  assert.equal(frames[2].event.job,'B');
  assert.equal(frames[2].waiting[0].lock,1);
  assert.equal(frames[3].state.find(task => task.id === 'A').status,'待交付');
  assert.equal(frames[4].state.find(task => task.id === 'B').status,'可执行');
  assert.deepEqual(frames.filter(row => row.event.type === 'commit').map(row => row.event.job),['A','B']);
  assert.ok(frames.every(frame => frame.cycles === 0));
  assert.equal(frames.at(-1).success,true);
  assert.deepEqual(frames.at(-1).checks.map(row => [row.actual,row.expected,row.pass]),[[2,2,true]]);
});

test('回退步骤释放原锁，不会提前交付，并等到另一项任务完成才重试', () => {
  const frames = framesFor('release');
  const rollback = frames.find(row => row.event.type === 'rollback');
  const firstCommit = frames.find(row => row.event.type === 'commit');
  const afterRollback = frames.slice(rollback.step+1,firstCommit.step+1);
  assert.equal(rollback.event.job,'A');
  assert.deepEqual(rollback.heldLocks,[{lock:1,owner:null},{lock:2,owner:'B'}]);
  assert.equal(rollback.completed,0);
  assert.ok(afterRollback.every(row => row.event.job === 'B'));
  assert.deepEqual(frames.slice(firstCommit.step+1).map(row => row.event.job),['A','A','A']);
  assert.equal(frames.at(-1).success,true);
});

test('逐步复核唯一持有、等待边及交付条件，越界回放落在有效帧', () => {
  for (const [strategy] of deadlockDefinition.select[2]) {
    const frames = framesFor(strategy);
    for (const snapshot of frames) {
      for (const {lock,owner} of snapshot.heldLocks) {
        assert.deepEqual(snapshot.state.filter(task => task.held.includes(lock)).map(task => task.id),owner ? [owner] : []);
      }
      for (const request of snapshot.waiting) {
        assert.equal(snapshot.heldLocks.find(held => held.lock === request.lock).owner,request.owner);
        assert.notEqual(request.job,request.owner);
      }
      assert.equal(Number(hasCycle(snapshot)),snapshot.cycles);
      assert.equal(snapshot.blocked,snapshot.waiting.length);
      assert.equal(snapshot.completed,snapshot.state.filter(task => task.done).length);
      assert.ok(snapshot.state.filter(task => task.done).every(task => task.held.length === 0));
      if (snapshot.event.type === 'commit') {
        assert.equal(frames[snapshot.step-1].state.find(task => task.id === snapshot.event.job).held.length,2);
      }
      assert.ok(deadlockDefinition.metrics.every(([key]) => Number.isFinite(snapshot[key]) || snapshot[key] === null));
    }
    assert.deepEqual(deadlockBench({strategy},-3),frames[0]);
    assert.deepEqual(deadlockBench({strategy},600),frames.at(-1));
  }
  assert.deepEqual(deadlockBench({strategy:'unknown'},NaN),deadlockBench());
});

test('实验图用真实终态给出占用和等待方向，既有静态资源也有逐步绘制层', () => {
  const initial = deadlockVisual({},deadlockBench());
  assert.match(initial,/assets\/bench-deadlockBench\.jpg/);
  assert.match(initial,/两项任务准备申请锁/);
  assert.equal((initial.match(/<polygon /g) || []).length,0);
  const blocked = deadlockVisual({},deadlockBench({},4));
  assert.match(blocked,/R1 由 A 持有，R2 由 B 持有，A 等待 B 持有的 R2，B 等待 A 持有的 R1/);
  assert.equal((blocked.match(/<polygon /g) || []).length,4);
  assert.match(blocked,/死锁/);
  for (const strategy of ['ordered','release']) {
    const complete = deadlockVisual({},framesFor(strategy).at(-1));
    assert.match(complete,/全部完成/);
    assert.equal((complete.match(/<polygon /g) || []).length,0);
    assert.doesNotMatch(complete,/undefined|NaN/);
  }
});

test('窄屏保留锁具图和四节点等待环', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis,'matchMedia');
  try {
    Object.defineProperty(globalThis,'matchMedia',{configurable:true,value:query => ({matches:query.includes('760px')})});
    const svg = deadlockVisual({},deadlockBench({},4));
    assert.match(svg,/viewBox="0 0 464 580"/);
    assert.match(svg,/viewBox="0 180 360 300"/);
    assert.match(svg,/translate\(-316,110\)/);
    assert.equal((svg.match(/<polygon /g) || []).length,4);
  } finally {
    if (original) Object.defineProperty(globalThis,'matchMedia',original);
    else delete globalThis.matchMedia;
  }
});
