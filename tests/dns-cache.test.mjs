import test from 'node:test';
import assert from 'node:assert/strict';
import { dnsCacheCases, dnsCacheDomain, dnsCachePlan, dnsCacheTrace, decodeDnsCacheConfig, encodeDnsCacheConfig } from '../src/tools/dns-cache.js';

const oldAddress = '192.0.2.10';
const newAddress = '198.51.100.20';
const query = (at,resolver) => ({at,kind:'query',resolver});
const publish = (at,address,ttl) => ({at,kind:'publish',address,ttl});
const answer = (at,resolver,address,source,ttl) => ({at,resolver,address,source,ttl});
const stored = (address,storedAt,expiresAt) => ({address,storedAt,expiresAt});
const planFor = id => dnsCachePlan(dnsCacheCases[id].config);
const atSecond = (list,at) => list.filter(entry=>entry.at===at);

test('切换时降 TTL 的旧缓存保持 300 与 420 秒的原始到期时间', () => {
  const plan = planFor('late');
  assert.equal(dnsCacheDomain,'lab.example.test');
  assert.equal(plan.overlapUntil,420);
  assert.deepEqual(plan.frames[0],{at:0,event:null,authority:{address:oldAddress,ttl:300},
    caches:{A:null,B:null},answer:null,expired:false});
  const cutover = atSecond(plan.frames,180);
  assert.deepEqual(cutover.map(frame=>frame.event.kind),['publish','query','query']);
  assert.deepEqual(cutover[0].authority,{address:newAddress,ttl:60});
  assert.deepEqual(cutover[0].caches,{A:stored(oldAddress,0,300),B:stored(oldAddress,120,420)});
  assert.deepEqual(atSecond(plan.answers,180),[
    answer(180,'A',oldAddress,'cache',120),answer(180,'B',oldAddress,'cache',240),
  ]);
  assert.deepEqual(atSecond(plan.answers,300),[
    answer(300,'A',newAddress,'authority',60),answer(300,'B',oldAddress,'cache',120),
  ]);
  assert.deepEqual(atSecond(plan.answers,420),[
    answer(420,'A',newAddress,'authority',60),answer(420,'B',newAddress,'authority',60),
  ]);
  assert.deepEqual(atSecond(plan.frames,300).map(frame=>frame.expired),[true,false]);
  assert.deepEqual(atSecond(plan.frames,420).map(frame=>frame.expired),[true,true]);
});

test('提前降 TTL 只影响新的存入，B 到期当秒更新而 A 仍用原快照', () => {
  const plan = planFor('early');
  const lower = atSecond(plan.frames,60)[0];
  assert.deepEqual(lower.event,publish(60,oldAddress,60));
  assert.deepEqual(lower.caches,{A:stored(oldAddress,0,300),B:null});
  assert.deepEqual(atSecond(plan.frames,120)[0].caches.B,stored(oldAddress,120,180));
  assert.deepEqual(atSecond(plan.answers,180),[
    answer(180,'A',oldAddress,'cache',120),answer(180,'B',newAddress,'authority',60),
  ]);
  assert.equal(atSecond(plan.frames,180).at(-1).expired,true);
  assert.equal(plan.overlapUntil,300);
});

test('同秒依原始顺序完成查找和发布，零 TTL 权威答复无缓存条目', () => {
  const source = {initial:{address:oldAddress,ttl:0},
    events:[query(0,'A'),publish(0,newAddress,0),query(0,'A'),query(0,'B')]};
  const {frames,answers} = dnsCacheTrace(source);
  assert.deepEqual(answers,[answer(0,'A',oldAddress,'authority',0),answer(0,'A',newAddress,'authority',0),
    answer(0,'B',newAddress,'authority',0)]);
  for (const frame of frames) {
    assert.deepEqual(frame.caches,{A:null,B:null});
    assert.equal(frame.expired,false);
  }
  const zero = planFor('zero');
  assert.equal(zero.overlapUntil,180);
  assert.ok(zero.answers.every(row=>row.source==='authority'&&row.ttl===0));
  assert.deepEqual(atSecond(zero.answers,180).map(row=>row.address),[newAddress,newAddress]);
});

test('命中不续期，另一解析器的过期条目保留为可解释快照', () => {
  const {frames,answers} = dnsCacheTrace({initial:{address:oldAddress,ttl:4},
    events:[query(0,'A'),query(1,'B'),query(3,'A'),publish(4,newAddress,0),query(5,'B'),query(6,'A'),query(6,'A')]});
  assert.deepEqual(answers.slice(2),[
    answer(3,'A',oldAddress,'cache',1),answer(5,'B',newAddress,'authority',0),
    answer(6,'A',newAddress,'authority',0),answer(6,'A',newAddress,'authority',0),
  ]);
  assert.deepEqual(frames[5].caches,{A:stored(oldAddress,0,4),B:null});
  assert.equal(frames[5].expired,true);
  assert.equal(frames[6].expired,true);
  assert.equal(frames[7].expired,false);
  assert.deepEqual(frames[7].caches,{A:null,B:null});
});

test('快照和原始输入互相独立，回答读数可以单独复核', () => {
  const initial = Object.freeze({address:oldAddress,ttl:3});
  const events = Object.freeze([Object.freeze(query(0,'A')),Object.freeze(publish(1,newAddress,0)),Object.freeze(query(2,'A'))]);
  const trace = dnsCacheTrace({initial,events});
  assert.deepEqual(trace.answers,[answer(0,'A',oldAddress,'authority',3),answer(2,'A',oldAddress,'cache',1)]);
  trace.frames[1].caches.A.expiresAt = 999;
  trace.frames[1].event.at = 8;
  trace.frames[1].authority.ttl = 333;
  trace.frames[1].answer.ttl = 998;
  assert.equal(trace.frames[2].caches.A.expiresAt,3);
  assert.equal(trace.frames[0].authority.ttl,3);
  assert.equal(trace.answers[0].ttl,3);
  assert.equal(initial.ttl,3);
  assert.equal(events[0].at,0);
});

test('自定义切换避开重复观测，并探测新的旧缓存到期边界', () => {
  const earliest = dnsCachePlan({scenario:'late',oldTtl:1,newTtl:1,cutoverAt:121});
  assert.deepEqual(atSecond(earliest.input.events,120),[query(120,'B'),query(120,'A')]);
  assert.equal(earliest.overlapUntil,121);
  assert.deepEqual(atSecond(earliest.frames,121).slice(1).map(frame=>frame.expired),[true,true]);
  const latest = dnsCachePlan({scenario:'late',oldTtl:600,newTtl:300,cutoverAt:900});
  assert.equal(latest.overlapUntil,1499);
  assert.deepEqual(atSecond(latest.answers,1499),[
    answer(1499,'A',newAddress,'authority',300),answer(1499,'B',newAddress,'authority',300),
  ]);
  assert.deepEqual(atSecond(latest.frames,900).map(frame=>frame.event.kind),['publish','query','query']);
  const zeroLatest = dnsCachePlan({scenario:'zero',oldTtl:0,newTtl:0,cutoverAt:900});
  assert.deepEqual(atSecond(zeroLatest.answers,901),[
    answer(901,'A',newAddress,'authority',0),answer(901,'B',newAddress,'authority',0),
  ]);
});

test('拒绝非法时间、未知事件、越界 TTL 和非文档地址', () => {
  const initial = {address:oldAddress,ttl:60};
  for (const events of [
    [query(2,'A'),query(1,'B')],[query(-1,'A')],[query(0.5,'A')],[query('0','A')],
    [query(NaN,'B')],[query(Infinity,'B')],[query(Number.MAX_SAFE_INTEGER+1,'A')],
    [query(Number.MAX_SAFE_INTEGER,'A')],[query(0,'C')],[{at:0,kind:'refresh'}],[undefined],Array(1),
    [publish(0,'8.8.8.8',1)],[publish(0,'192.0.2.256',1)],[publish(0,newAddress,-1)],
    [publish(0,newAddress,2**31)],[publish(0,newAddress,2.5)],[publish(0,newAddress,'60')],
  ]) assert.equal(dnsCacheTrace({initial,events}),null);
  for (const address of ['198.51.100.01','192.0.2.1\n','203.0.114.1','2001:db8::1']) {
    assert.equal(dnsCacheTrace({initial:{address,ttl:1},events:[]}),null);
  }
  assert.equal(dnsCacheTrace({initial:{address:'203.0.113.255',ttl:2**31-1},events:[]}).frames.length,1);
  assert.deepEqual(dnsCacheTrace({initial:{address:oldAddress,ttl:0},events:[query(Number.MAX_SAFE_INTEGER,'A')]}).answers,
    [answer(Number.MAX_SAFE_INTEGER,'A',oldAddress,'authority',0)]);
});

test('回放参数短链完整复现配置，越界与非规范写法均拒绝', () => {
  for (const config of [...Object.values(dnsCacheCases).map(item=>item.config),
    {scenario:'early',oldTtl:600,cutoverAt:900,newTtl:0}]) {
    const token = encodeDnsCacheConfig(config);
    assert.match(token,/^[A-Za-z0-9.]+$/u);
    assert.deepEqual(decodeDnsCacheConfig(token),config);
    assert.deepEqual(dnsCachePlan(decodeDnsCacheConfig(token)),dnsCachePlan(config));
  }
  for (const token of [null,[], 'late/300/180/60','late.300.0180.60','late.300.180.060','late.300.120.60',
    'late.601.180.60','late.300.901.60','late.300.180.601','late.300.180.-1','constructor.300.180.60',
    'early.300.180.60/', 'early.300.180.60\n']) assert.equal(decodeDnsCacheConfig(token),null);
  assert.equal(encodeDnsCacheConfig({scenario:'late',oldTtl:'300',cutoverAt:180,newTtl:60}),null);
  assert.equal(dnsCachePlan({scenario:'late',oldTtl:300,cutoverAt:180,newTtl:601}),null);
});
