import assert from 'node:assert/strict';
import test from 'node:test';
import { parseTransactionSchedule, simulateTransactions, transactionReplayScenarios } from '../src/tools/transaction-replay.js';

const preset = id => transactionReplayScenarios.find(item => item.id === id);
const values = frame => frame.rows.map(row => row.versions.at(-1).value);
const run = (schedule, initial, mode, baseVersion = 0) => simulateTransactions({ schedule, initial, baseVersion }, { mode });

test('操作解析限定两事务、已有行和有界整数，并保留原行号', () => {
  assert.deepEqual(parseTransactionSchedule('Ｔ１　ＢＥＧＩＮ\r\nt1 add stock -3\nT2 RESERVE stock 4 3', { stock:5 }), {
    actions: [
      { tx:'T1', type:'begin' },
      { tx:'T1', type:'add', key:'stock', amount:-3 },
      { tx:'T2', type:'reserve', key:'stock', amount:4, expectedVersion:3 },
    ],
    error:null,
  });
  assert.equal(parseTransactionSchedule('T1 BEGIN\n'.repeat(24), { stock:5 }).actions.length,24);
  for (const text of ['T3 BEGIN','T1 READ missing','T1 READ constructor','T1 READ stock extra','T1 SET stock',
    'T1 RESERVE stock 0 3','T1 RESERVE stock 4 -1','T1 SET stock 1e2','T1 ADD stock 0x2',
    'T1 SET stock 1000000','T1 BEGIN\n'.repeat(25)]) {
    const result = parseTransactionSchedule(text, { stock:5 });
    assert.deepEqual(result.actions,[]);
    assert.equal(typeof result.error,'string');
  }
  assert.match(parseTransactionSchedule('T1 BEGIN\n\nT2 SET stock', { stock:5 }).error,/第 3 行/u);
  assert.deepEqual(parseTransactionSchedule('\n', { stock:5 }), { actions:[], error:null });
});

test('第一条普通操作固定快照，提交前后复读和自读遵循可见性', () => {
  assert.equal(transactionReplayScenarios[0].id,'repeat-read');
  const rc = simulateTransactions(preset('repeat-read'));
  const si = simulateTransactions(preset('repeat-read'),{mode:'snapshot'});
  assert.equal(si[0].event,null);
  assert.deepEqual(si[0].rows[0].versions,[{ commit:0, value:5, tx:null }]);
  assert.equal(si[1].transactions[0].snapshot,null);
  assert.equal(si[2].transactions[0].snapshot,0);
  assert.deepEqual([rc[2].event.value,rc[5].event.value,rc[8].event.value],[5,5,2]);
  assert.deepEqual([si[2].event.value,si[5].event.value,si[8].event.value],[5,5,5]);
  assert.deepEqual(si[6].transactions[1].reads,[{key:'stock',value:2,commit:null,source:'own',snapshot:0}]);
  assert.equal(rc[8].event.snapshot,1);
  assert.equal(rc[8].transactions[0].snapshot,null);
  assert.deepEqual(si[7].rows[0].versions,[{ commit:0,value:5,tx:null },{ commit:1,value:2,tx:'T2' }]);
  assert.equal(si.at(-1).clock,1);

  const beforeFirstRead = run('T1 BEGIN\nT2 BEGIN\nT2 SET stock 2\nT2 COMMIT\nT1 READ stock', {stock:5},'snapshot');
  assert.equal(beforeFirstRead[4].transactions[0].snapshot,null);
  assert.equal(beforeFirstRead[5].transactions[0].snapshot,1);
  assert.equal(beforeFirstRead[5].event.value,2);
});

test('过期版本和库存不足不会发布回执，快照同一行更新冲突终止事务', () => {
  for (const mode of ['read-committed','snapshot']) {
    const frames = simulateTransactions(preset('reservation'),{mode});
    assert.deepEqual(values(frames[5]),[5]);
    assert.deepEqual(frames[5].receipts,[]);
    assert.equal(frames[5].transactions[0].writes[0].value,2);
    assert.deepEqual(frames[6].receipts,[{ tx:'T1',key:'stock',quantity:3,commit:4 }]);
    assert.equal(frames[7].event.kind,mode === 'snapshot' ? 'conflict' : 'rejected');
    assert.equal(frames[7].transactions[1].status,mode === 'snapshot' ? 'aborted' : 'active');
    assert.equal(frames[10].event.value,2);
    assert.equal(frames[10].event.commit,4);
    assert.equal(frames[11].event.kind,'rejected');
    assert.match(frames[11].event.message,/库存不足/u);
    assert.equal(frames.at(-1).clock,4);
    assert.deepEqual(values(frames.at(-1)),[2]);
    assert.deepEqual(frames.at(-1).receipts,frames[6].receipts);
  }
});

test('修改两行使用同一个原子提交版本，回滚前后别人都读不到草稿', () => {
  const frames = simulateTransactions(preset('rollback'),{mode:'snapshot'});
  assert.equal(frames[4].event.value,7);
  assert.deepEqual(frames[3].transactions[0].writes,[{key:'balanceA',value:7},{key:'balanceB',value:8}]);
  assert.deepEqual(frames[8].transactions[0].writes,[]);
  assert.equal(frames[8].transactions[0].status,'rolled-back');
  assert.equal(frames[8].transactions[0].published,null);
  assert.deepEqual(frames.at(-1).transactions[1].reads.map(row=>row.value),[10,5,10,5]);
  assert.deepEqual(values(frames.at(-1)),[10,5]);
  assert.equal(frames.at(-1).clock,0);

  const committed = run('T1 BEGIN\nT1 ADD A -3\nT1 ADD B 3\nT1 COMMIT',{A:10,B:5},'read-committed',9);
  assert.deepEqual(values(committed[3]),[10,5]);
  assert.deepEqual(committed[4].rows.map(row=>row.versions.at(-1)),[
    {tx:'T1',commit:10,value:7}, {tx:'T1',commit:10,value:8},
  ]);
});

test('被草稿占用的写入明确停下，释放后必须在记录中重试', () => {
  const schedule = 'T1 BEGIN\nT1 SET stock 2\nT2 BEGIN\nT2 ADD stock 1\nT1 COMMIT\nT2 ADD stock 1\nT2 COMMIT';
  const rc = run(schedule,{stock:5},'read-committed');
  assert.equal(rc[4].event.kind,'locked');
  assert.deepEqual(rc[4].transactions[1].writes,[]);
  assert.deepEqual(values(rc[5]),[2]);
  assert.equal(rc[6].event.value,3);
  assert.deepEqual(values(rc.at(-1)),[3]);

  const si = run(schedule,{stock:5},'snapshot');
  assert.equal(si[4].event.kind,'locked');
  assert.equal(si[6].event.kind,'conflict');
  assert.equal(si[7].event.kind,'rejected');
  assert.deepEqual(values(si.at(-1)),[2]);
});

test('冲突撤销其他行的草稿、行占用和待提交回执', () => {
  const frames = run([
    'T1 BEGIN','T1 READ A','T1 RESERVE stock 1 3',
    'T2 BEGIN','T2 SET A 2','T2 COMMIT','T1 ADD A 1',
    'T2 BEGIN','T2 RESERVE stock 2 3','T2 COMMIT',
  ].join('\n'),{stock:5,A:1},'snapshot',3);
  assert.equal(frames[7].event.kind,'conflict');
  assert.equal(frames[7].transactions[0].status,'aborted');
  assert.equal(frames[7].transactions[0].published,null);
  assert.deepEqual(frames[7].transactions[0].writes,[]);
  assert.deepEqual(frames[7].receipts,[]);
  assert.equal(frames[9].event.kind,'write');
  assert.deepEqual(values(frames.at(-1)),[3,2]);
  assert.deepEqual(frames.at(-1).receipts,[{tx:'T2',key:'stock',quantity:2,commit:5}]);
});

test('写不同的行可以同时提交，稳定快照不能保护跨行规则', () => {
  const last = simulateTransactions(preset('write-skew'),{mode:'snapshot'}).at(-1);
  assert.deepEqual(last.transactions.map(({status,snapshot,reads})=>[status,snapshot,reads.map(x=>x.value)]),[
    ['committed',0,[1,1]], ['committed',0,[1,1]],
  ]);
  assert.deepEqual(values(last),[0,0]);
  assert.deepEqual(last.rows.map(row=>row.versions.at(-1).commit),[1,2]);
});

test('同一会话的发布版本仅指当前一轮写提交', () => {
  const frames = run([
    'T1 BEGIN','T1 SET A 20','T1 COMMIT',
    'T1 BEGIN','T1 SET B 50','T1 COMMIT',
    'T1 BEGIN','T1 READ A','T1 COMMIT',
  ].join('\n'),{A:10,B:5},'snapshot');
  assert.deepEqual(frames.map(frame => frame.transactions[0].published),[
    null,null,null,1,null,null,2,null,null,null,
  ]);
  assert.deepEqual(frames.at(-1).rows.map(row => row.versions.at(-1).commit),[1,2]);
  assert.equal(frames.at(-1).clock,2);
  assert.ok(frames.every(frame => frame.transactions[1].published === null));
});

test('执行时仍约束超界计算，重放和所有已返回快照各自独立', () => {
  const bounded = run('T1 BEGIN\nT1 ADD stock 1\nT1 COMMIT',{stock:999999},'read-committed');
  assert.equal(bounded[2].event.kind,'rejected');
  assert.equal(bounded.at(-1).clock,0);
  assert.deepEqual(values(bounded.at(-1)),[999999]);

  const scenario = preset('reservation');
  const {actions} = parseTransactionSchedule(scenario.schedule,scenario.initial);
  const frames = simulateTransactions(scenario,{actions});
  const expected = structuredClone(frames);
  frames[6].action.type = 'unknown';
  frames[6].rows[0].versions[0].value = 99;
  frames[6].transactions[0].reads[0].value = 99;
  frames[6].receipts[0].commit = 0;
  assert.equal(actions[5].type,'commit');
  assert.deepEqual(frames.slice(7),expected.slice(7));
  assert.deepEqual(simulateTransactions(scenario,{actions}),expected);
});
