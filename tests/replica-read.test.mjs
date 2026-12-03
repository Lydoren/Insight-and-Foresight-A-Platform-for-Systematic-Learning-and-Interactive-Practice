import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeReplicaReadConfig, encodeReplicaReadConfig, replicaReadCases, replicaReadPlan,
  replicaReadPolicies, replicaReadTrace } from '../src/tools/replica-read.js';

const replica = (applied,online=true) => ({applied,online});
const initial = (committed,X=replica(committed),Y=replica(committed)) => ({committed,replicas:{X,Y}});
const read = (at,preferred) => ({at,kind:'read',preferred});
const apply = (at,replica,version) => ({at,kind:'apply',replica,version});
const commit = (at,version,own) => ({at,kind:'commit',version,own});
const online = (at,replica,online) => ({at,kind:'online',replica,online});
const result = (at,preferred,status,replica,version,required) => ({at,preferred,status,replica,version,required});
const plan = (scenario,policy) => replicaReadPlan({scenario,policy});
const totals = (served,stale,ownMiss,regression,rerouted,wait,unavailable) =>
  ({served,stale,ownMiss,regression,rerouted,wait,unavailable});

test('提交推进日志，副本应用后读取才可满足己写版本', () => {
  const nearby=plan('lag','nearby');
  const own=plan('lag','own');
  assert.deepEqual(own.frames[1],{
    at:1,event:commit(1,32,true),committed:32,replicas:{X:replica(31),Y:replica(31)},
    lastWrite:32,lastRead:null,read:null,summary:totals(0,0,0,0,0,0,0),
  });
  assert.deepEqual(nearby.reads,[
    result(2,'X','read','X',31,null),result(4,'X','read','X',31,null),result(6,'X','read','X',32,null),
  ]);
  assert.deepEqual(nearby.summary,totals(3,2,2,0,0,0,0));
  assert.deepEqual(own.reads,[
    result(2,'X','wait',null,null,32),result(4,'X','read','Y',32,32),result(6,'X','read','X',32,32),
  ]);
  assert.deepEqual(own.summary,totals(2,0,0,0,1,1,0));
  assert.deepEqual(plan('lag','session').reads,own.reads);
});

test('对方写入不推进己写版本，但成功读取较高版本会升高单调读下限', () => {
  const own=plan('switch','own');
  const session=plan('switch','session');
  assert.equal(own.frames.find(frame=>frame.at===6).lastWrite,32);
  assert.deepEqual(own.reads.slice(-2),[
    result(8,'Y','read','Y',33,32),result(9,'X','read','X',32,32),
  ]);
  assert.deepEqual(session.reads.slice(-2),[
    result(8,'Y','read','Y',33,32),result(9,'X','read','Y',33,33),
  ]);
  assert.equal(own.frames.at(-1).lastRead,33);
  assert.equal(own.summary.regression,1);
  assert.equal(session.summary.regression,0);
});

test('落后的在线副本触发等待，两台离线为不可用，恢复后可复用原会话版本', () => {
  const trace=plan('offline','session');
  assert.deepEqual(trace.reads.slice(-4),[
    result(11,'X','wait',null,null,33),result(13,'X','read','X',33,33),
    result(15,'X','unavailable',null,null,33),result(17,'X','read','X',33,33),
  ]);
  const waiting=trace.frames.find(frame=>frame.at===11);
  assert.deepEqual(waiting.replicas,{X:replica(32),Y:replica(33,false)});
  assert.equal(waiting.lastRead,33);
  assert.deepEqual(trace.summary,totals(5,0,0,0,2,2,1));
  assert.deepEqual(plan('offline','nearby').summary,totals(7,4,2,2,0,0,1));
  assert.deepEqual(plan('offline','own').summary,totals(6,2,0,2,1,1,1));
});

test('首选达到会话下限即用，较新副本不会被默默替换为默认首选', () => {
  const source={initial:initial(1),events:[
    read(0,'X'),commit(1,2,false),apply(1,'Y',2),read(1,'X'),online(2,'X',false),read(2,'X'),
  ]};
  const session=replicaReadTrace({policy:'session',...source});
  assert.deepEqual(session.reads,[
    result(0,'X','read','X',1,null),result(1,'X','read','X',1,1),result(2,'X','read','Y',2,1),
  ]);
  assert.deepEqual(session.summary,totals(3,1,0,0,1,0,0));
  assert.equal(session.frames.at(-1).lastWrite,null);
  assert.equal(replicaReadTrace({policy:'own',...source}).reads.at(-1).required,null);
});

test('同秒严格按输入顺序，版本零与空会话下限可区分', () => {
  const events=[read(0,'X'),commit(0,1,true),read(0,'X'),apply(0,'Y',1),read(0,'X'),apply(0,'Y',1),online(0,'Y',true)];
  const session=replicaReadTrace({policy:'session',initial:initial(0),events});
  assert.deepEqual(session.frames.slice(1).map(frame=>frame.event),events);
  assert.deepEqual(session.reads,[
    result(0,'X','read','X',0,null),result(0,'X','wait',null,null,1),result(0,'X','read','Y',1,1),
  ]);
  const noWrite=replicaReadTrace({policy:'session',initial:initial(0),events:[read(0,'X'),read(0,'Y')]});
  assert.equal(noWrite.reads[1].required,0);
});

test('读取、网络切换和应用只修改各自状态，历史快照与输入彼此独立', () => {
  const source={scenario:'custom',policy:'session',initial:initial(31),events:[
    commit(1,32,true),commit(2,33,false),apply(2,'X',33),read(2,'X'),online(2,'X',false),read(2,'X'),
  ]};
  const trace=replicaReadPlan(source);
  assert.equal(trace.reads.at(-1).status,'wait');
  assert.equal(trace.frames.at(-1).lastRead,33);
  trace.frames[0].replicas.X.applied=5;
  trace.frames[1].event.version=6;
  trace.frames[4].read.version=7;
  trace.frames[4].summary.served=8;
  assert.deepEqual(trace.input.initial.replicas.X,replica(31));
  assert.equal(trace.input.events[0].version,32);
  assert.equal(trace.reads[0].version,33);
  assert.equal(trace.frames[5].summary.served,1);
  assert.equal(source.initial.replicas.X.applied,31);
});

test('拒绝非法初始版本、离线应用、倒序、非法提交和超出 24 步的输入', () => {
  const seed=initial(31);
  const run=(events,starting=seed)=>replicaReadTrace({policy:'own',initial:starting,events});
  for(const events of [
    [commit(0,33,true)],[commit(0,31,true)],[commit(0,32,1)],
    [apply(0,'X',32)],[apply(0,'X',30)],[online(0,'X',false),apply(0,'X',31)],[apply(0,'Z',31)],
    [online(0,'X',1)],[read(0,'Z')],[read(1,'X'),read(0,'Y')],[read('0','X')],[read(1.5,'X')],
    [read(-1,'X')],[read(Number.MAX_SAFE_INTEGER+1,'X')],[read(Infinity,'X')],Array(1),
    Array.from({length:25},(_,at)=>read(at,'X')),
  ]) assert.equal(run(events),null);
  for(const invalid of [initial(-1),initial(10000),initial(31,replica(32)),initial(31,replica(31,1)),
    {committed:31,replicas:{X:replica(31)}}]) assert.equal(run([],invalid),null);
  assert.equal(run([commit(0,10000,true)],initial(9999)),null);
  assert.equal(run([read(Number.MAX_SAFE_INTEGER,'Y')]).reads[0].at,Number.MAX_SAFE_INTEGER);
  assert.equal(run(Array.from({length:24},(_,at)=>read(at,'X'))).frames.length,25);
  assert.equal(replicaReadTrace({initial:seed,policy:'constructor',events:[]}),null);
});

test('命名与自定义回放地址为规范等价编码，触发时不丢任何帧', () => {
  assert.deepEqual(Object.keys(replicaReadCases),['lag','switch','offline']);
  assert.deepEqual(Object.keys(replicaReadPolicies),['nearby','own','session']);
  for (const scenario of Object.keys(replicaReadCases)) {
    for (const policy of Object.keys(replicaReadPolicies)) {
      const config={scenario,policy};
      const token=encodeReplicaReadConfig(config);
      assert.equal(token,scenario+'.'+policy);
      assert.deepEqual(decodeReplicaReadConfig(token),config);
    }
  }
  const config={scenario:'custom',policy:'session',initial:initial(0),events:[
    read(0,'Y'),commit(1,1,true),apply(1,'Y',1),read(1,'X'),online(1,'X',false),
  ]};
  const token=encodeReplicaReadConfig(config);
  assert.match(token,/^custom\.%7B/u);
  assert.doesNotMatch(token,/[/#]/u);
  assert.deepEqual(decodeReplicaReadConfig(token),config);
  assert.deepEqual(replicaReadPlan(config),replicaReadPlan(decodeReplicaReadConfig(token)));
  for(const invalid of [null,'prototype.session','lag.constructor','lag.session/2','lag.session\n','custom.%ZZ',
    'custom.'+encodeURIComponent(JSON.stringify(config)),token.replace('%7B','%7b'),'a'.repeat(8193)]) {
    assert.equal(decodeReplicaReadConfig(invalid),null);
  }
  assert.equal(encodeReplicaReadConfig({...config,events:[commit(0,2,true)]}),null);
  assert.equal(replicaReadPlan({scenario:'constructor',policy:'nearby'}),null);
});
