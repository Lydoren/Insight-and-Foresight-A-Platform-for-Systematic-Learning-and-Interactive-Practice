import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verifyBatchSavepoint as exercise } from '../src/content/coding-verify-batch-savepoint.js';
import {
  batchDefaultInput,batchSavepointCodingHref,batchSavepointReplayHref,batchSavepointStatements,
  readBatchSavepointReplay,traceBatchSavepoint,validateBatchSavepoint,
} from '../src/labs/batch-savepoint.js';
import { labCaseFor } from '../src/tools/coding-workspace-trace.js';

test('SQLite 保存点的默认逐帧参考区分重复前的暂扣、局部恢复、RELEASE 和外层提交', () => {
  const {frames,result}=traceBatchSavepoint(batchDefaultInput);
  assert.deepEqual(frames.slice(6,10).map(frame=>[frame.phase,frame.outcome,frame.remaining,frame.committedRemaining]),[
    ['update','deducted',1,5],['receipt','duplicate',1,5],['rollback-item','item-restored',2,5],['release-item','item-released',2,5],
  ]);
  assert.deepEqual(frames[8].receipts,[{id:'A',quantity:3}]);
  assert.deepEqual(frames[8].committedReceipts,[]);
  assert.equal(batchSavepointStatements[frames[8].phase],'ROLLBACK TO request_item');
  assert.equal(frames[9].committedReceipts.length,0);
  assert.equal(frames[14].phase,'commit');
  assert.deepEqual(result,{remaining:1,receipts:[{id:'A',quantity:3},{id:'C',quantity:1}],status:'committed'});
  assert.deepEqual(frames[14].committedReceipts,result.receipts);
});

test('整批回滚与数量不足遵循顺序，失败后未执行的请求没有事件', () => {
  const all=traceBatchSavepoint({...batchDefaultInput,policy:'all-or-nothing'});
  assert.equal(all.frames.at(-1).phase,'rollback-batch');
  assert.equal(all.frames.some(frame=>frame.index===2),false);
  assert.deepEqual(all.result,{remaining:5,receipts:[],status:'rolled-back'});
  const insufficient=traceBatchSavepoint({initial:5,policy:'continue',requests:[
    {id:'A',quantity:3},{id:'A',quantity:3},{id:'a',quantity:1},
  ]});
  const second=insufficient.frames.filter(frame=>frame.index===1);
  assert.deepEqual(second.map(frame=>frame.phase),['savepoint','update','rollback-item','release-item']);
  assert.equal(second[1].outcome,'insufficient');
  assert.equal(second[1].changedRows,0);
  assert.deepEqual(insufficient.result,{remaining:1,receipts:[{id:'A',quantity:3},{id:'a',quantity:1}],status:'committed'});
});

test('课内全部用例符合解析协议，空批次和非法批次的边界清楚', () => {
  for (const sample of exercise.cases) assert.deepEqual(traceBatchSavepoint(sample.input)?.result,sample.expected,sample.label);
  const empty=traceBatchSavepoint({...batchDefaultInput,requests:[]});
  assert.deepEqual(empty.frames.map(frame=>frame.phase),['begin','commit']);
  for(const changes of [{initial:-1},{initial:5.5},{policy:'rollback'},{requests:[{id:'1-A',quantity:1}]},
    {requests:[{id:'A',quantity:0}]},{requests:[{id:'A',quantity:true}]},{requests:Array(9).fill({id:'A',quantity:1})}]) {
    assert.equal(validateBatchSavepoint({...batchDefaultInput,...changes}),null);
  }
});

test('精确码桥保留失败帧和原请求顺序，回放拒绝不可到达帧', () => {
  const href=batchSavepointReplayHref(batchDefaultInput,8);
  const code=batchSavepointCodingHref(batchDefaultInput,8);
  const id=code.split('/').at(-1);
  assert.deepEqual(readBatchSavepointReplay(id),{parameters:{input:batchDefaultInput},step:8});
  assert.equal(readBatchSavepointReplay(id.replace(/\.8$/u,'.15')),null);
  assert.equal(readBatchSavepointReplay(id.replace(/\.8$/u,'.08')),null);
  assert.equal(labCaseFor('verify-batch-savepoint',id).replay.href,href);
  assert.deepEqual(labCaseFor('verify-batch-savepoint',id).expected,traceBatchSavepoint(batchDefaultInput).result);
});
