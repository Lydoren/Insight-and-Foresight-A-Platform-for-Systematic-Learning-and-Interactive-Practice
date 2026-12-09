import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {batchDefaultScenario} from './model.mjs';
import {runNativeBatch} from './sqlite.mjs';

const scenario=JSON.parse(await readFile(new URL('../../scenario.json',import.meta.url),'utf8'));
const compact=wal=>[wal.oldBegin.remaining,wal.oldAfterRelease.remaining,wal.writerPending.remaining,wal.oldAfterFinish.remaining,wal.fresh.remaining];

test('真实 SQLite UNIQUE 在扣库以后失败，局部回滚后继续并实现 WAL 旧读者隔离',async()=>{
  const report=await runNativeBatch(batchDefaultScenario);
  assert.deepEqual(report.result,{remaining:1,receipts:[{id:'A',quantity:3},{id:'C',quantity:1}],status:'committed'});
  assert.deepEqual(report.frames.filter(step=>step.index===1).map(step=>[step.phase,step.outcome,step.remaining]),[
    ['savepoint','opened',2],['update','deducted',1],['receipt','duplicate',1],['rollback-item','item-restored',2],['release-item','item-released',2],
  ]);
  assert.deepEqual(compact(report.wal),[5,5,1,5,1]);
  assert.equal(report.wal.mode,'wal');
  assert.equal(report.wal.releaseKeptOuter,true);
  assert.deepEqual(report.wal.oldAfterFinish.receipts,[]);
  assert.equal(report.wal.fresh.receipts.length,2);
  assert.equal(report.match,true);
});

test('真实外层回滚恢复全部库存，跳过剩余项，后开读事务也无回执',async()=>{
  const input={...batchDefaultScenario.input,policy:'all-or-nothing'};
  const report=await runNativeBatch({input});
  assert.deepEqual(report.result,{remaining:5,receipts:[],status:'rolled-back'});
  assert.ok(report.frames.every(step=>step.index!==2));
  assert.deepEqual(compact(report.wal),[5,5,2,5,5]);
  assert.equal(report.match,true);
});

test('库存不足时没有插入回执，数量可以刚好扣到零',async()=>{
  const report=await runNativeBatch({input:{initial:2,policy:'continue',requests:[
    {id:'A',quantity:2},{id:'A',quantity:1},{id:'B',quantity:1},
  ]}});
  assert.equal(report.result.remaining,0);
  assert.equal(report.result.receipts.length,1);
  assert.equal(report.frames.find(step=>step.index===1&&step.phase==='update').outcome,'insufficient');
  assert.ok(report.frames.every(step=>step.index!==1||step.phase!=='receipt'));
  assert.ok(Object.values(report.invariants).every(Boolean));
});

test('作者批次用真 SQLite 与预览逐步对照，核对可选断言',async()=>{
  const report=await runNativeBatch(scenario);
  assert.equal(report.match,true,JSON.stringify(report.disagreement));
  assert.ok(Object.values(report.invariants).every(Boolean));
  if(report.assertion)assert.equal(report.assertion.passed,true,'实际库存或回执与作者预期不同');
});
