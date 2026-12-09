import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packetRouteTrace as exercise } from '../src/content/coding-packet-route-trace.js';
import {
  comparePacketRoutes,formatPacketEditor,isDocumentPacketAddress,packetIPv4,packetPrefix,packetPreset,packetRouteCodingHref,
  packetRouteEvidence,packetRouteReplayHref,packetRouteResult,parsePacketEditor,readPacketRouteReplay,tracePacketRoute,validatePacketConfig,
} from '../src/labs/packet-route.js';
import { labCaseFor } from '../src/tools/coding-workspace-trace.js';

test('无符号地址的最长匹配由每个路由器独立选择，等长项保持表序', () => {
  const normal=packetPreset('normal');
  const {frames,result}=tracePacketRoute(normal);
  assert.equal(packetIPv4('255.255.255.255'),4294967295);
  assert.deepEqual(packetPrefix('198.51.100.42/32'),{bits:32,lower:3325256746,upper:3325256746});
  assert.deepEqual(packetPrefix('0.0.0.0/0'),{bits:0,lower:0,upper:4294967295});
  assert.equal(frames[1].winner.prefix,'198.51.100.0/25');
  assert.deepEqual(frames[1].candidates.map(({match})=>match),[true,true,true,false]);
  assert.equal(comparePacketRoutes([['198.51.100.0/25','R4'],['198.51.100.0/25','R2']],normal.destination).winner.next,'R4');
  assert.deepEqual(frames.slice(1).map(({router,via,ttlBefore,ttlAfter})=>[router,via,ttlBefore,ttlAfter]),
    [['R1','R2',6,5],['R2','R3',5,4],['R3','direct',4,3]]);
  assert.deepEqual(result,{path:['R1','R2','R3'],status:'delivered',ttl:3});
});

test('断链、无路由、直连前 TTL 耗尽和两台路由器间循环有不同的可核对结果', () => {
  const broken=tracePacketRoute(packetPreset('link-down'));
  const absent=tracePacketRoute(packetPreset('no-route'));
  assert.deepEqual(broken.result,{path:['R1','R2'],status:'link-down',ttl:5});
  assert.equal(broken.frames.at(-1).via,'R3');
  assert.deepEqual(absent.result,{path:['R1','R2'],status:'no-route',ttl:5});
  assert.equal(absent.frames.at(-1).winner,null);
  assert.deepEqual(tracePacketRoute({...packetPreset('normal'),ttl:3}).result,{path:['R1','R2','R3'],status:'ttl-expired',ttl:0});
  assert.deepEqual(tracePacketRoute(packetPreset('loop')).result,{path:['R1','R2','R1','R2'],status:'ttl-expired',ttl:0});
  assert.deepEqual(packetRouteResult({...packetPreset('normal'),start:'R3',ttl:2}),{path:['R3'],status:'delivered',ttl:1});
  assert.deepEqual(packetRouteResult({...packetPreset('link-down'),start:'R2',ttl:1}),{path:['R2'],status:'link-down',ttl:1});
});

test('文档地址、规范网段、无向链路与可编辑同长表序均能严格回放', () => {
  const config=packetPreset('normal');
  const raw=formatPacketEditor(config.routes);
  assert.deepEqual(parsePacketEditor(raw).routes,config.routes);
  assert.ok(parsePacketEditor('R1 8.8.8.0/24 R2').error);
  assert.ok(parsePacketEditor('R1 198.51.100.2/24 R2').error);
  assert.ok(parsePacketEditor('R4 203.0.113.0/24 R4').error);
  assert.equal(isDocumentPacketAddress('198.51.100.256'),false);
  assert.equal(isDocumentPacketAddress('198.51.100.01'),false);
  assert.equal(isDocumentPacketAddress('203.0.113.42'),true);
  assert.equal(validatePacketConfig({...config,destination:'127.0.0.1'}),null);
  const reversed=config.links.map(link=>[...link].reverse()).reverse();
  assert.deepEqual(validatePacketConfig({...config,links:reversed}),config);
  assert.equal(validatePacketConfig({...config,links:[...config.links,['R2','R1']]}),null);
  assert.deepEqual(packetRouteResult({...config,destination:'198.51.100.128'}),{path:['R1','R4','R3'],status:'delivered',ttl:3});
});

test('代码题十组读数可从模型独立复算；导出和精确码桥保留同一帧与最终结果', () => {
  for(const row of exercise.cases) assert.deepEqual(packetRouteResult(row.input),row.expected,row.label);
  const config=packetPreset('loop'),step=2;
  const replay=packetRouteReplayHref(config,step);
  const lesson=packetRouteCodingHref(config,step);
  const token=lesson.split('/').at(-1);
  assert.deepEqual(readPacketRouteReplay(token),{parameters:{config},step});
  assert.equal(readPacketRouteReplay(token.replace(/\.2$/u,'.5')),null);
  assert.equal(readPacketRouteReplay(token.replace(/^v1/u,'v2')),null);
  assert.equal(readPacketRouteReplay(token.replace(/\.2$/u,'.02')),null);
  const coding=labCaseFor('packet-route-trace',token);
  assert.deepEqual(coding.input,config);
  assert.equal(coding.replay.href,replay);
  const record=packetRouteEvidence(config,step);
  assert.equal(record.replay,replay);
  assert.equal(record.hops.length,2);
  assert.deepEqual(record.observed,{path:['R1','R2'],status:'forward',ttl:2});
  assert.deepEqual(record.result,coding.expected);
});
