import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {checkedTopology,firstTopologyMismatch,topologyExample,topologyReport} from '../assets/topology-acceptance/model.mjs';
import {createTopologyArchive} from '../src/tools/topology-project-download.js';

test('默认主备、直连、本地、无路由、TTL 六种读数',()=>{
  const report=topologyReport();
  assert.equal(report.passed,6);
  assert.equal(report.flows[0].actual.steps[0].prefix,'198.51.100.0/25');
  assert.deepEqual(report.flows.slice(0,2).map(item=>item.actual.path[1]),['R2','R3']);
  assert.deepEqual(report.flows.map(item=>item.actual.remaining),[3,3,5,0,6,1]);
});
test('断链不使用更短前缀，显式主表重配才改变本流',()=>{
  const input=structuredClone(topologyExample);
  input.links['R1–R2']=false;
  const report=topologyReport(input);
  assert.equal(report.passed,4);
  assert.equal(report.flows[0].actual.status,'link-down');
  assert.equal(report.flows[0].actual.remaining,6);
  assert.deepEqual(report.flows[0].mismatch,{field:'path',index:1,expected:'R2',actual:null});
  assert.equal(report.flows[1].passed,true);
  input.routes.primary[1].next='R3';
  assert.deepEqual(topologyReport(input).flows[0].mismatch,{field:'path',index:1,expected:'R2',actual:'R3'});
});
test('只接受文档地址，路由自环或重复拒绝，交付后的比较首差可复现',()=>{
  const input=structuredClone(topologyExample);
  input.flows[0].destination='8.8.8.8';
  assert.throws(()=>checkedTopology(input),/文档地址/u);
  input.flows[0].destination='198.51.100.42';
  input.routes.primary[1].prefix='198.51.100.0/24';
  assert.throws(()=>checkedTopology(input),/重复/u);
  assert.deepEqual(firstTopologyMismatch({path:['R4'],status:'delivered',remaining:1},{path:['R4'],status:'no-route',remaining:0}),
    {field:'status',expected:'delivered',actual:'no-route'});
});
test('可运行 ZIP 包含作者两版路由、流、报告和回环入口',async()=>{
  const input=structuredClone(topologyExample);
  input.flows[0].label='核对第一跳';
  const archive=await createTopologyArchive(input,{fetch:async url=>new Response(await readFile(url))});
  const bytes=Buffer.from(await archive.arrayBuffer()),entries=new Map();
  let offset=0;
  while(bytes.readUInt32LE(offset)===0x04034b50){
    const length=bytes.readUInt16LE(offset+26);
    const from=offset+30+length+bytes.readUInt16LE(offset+28);
    const to=from+bytes.readUInt32LE(offset+18);
    entries.set(bytes.toString('utf8',offset+30,offset+30+length),bytes.toString('utf8',from,to));
    offset=to;
  }
  const get=name=>entries.get('shiji-topology-acceptance/'+name);
  assert.equal(entries.size,11);
  assert.deepEqual(JSON.parse(get('topology.json')),input);
  assert.match(JSON.parse(get('package.json')).scripts.report,/report\.json/u);
  assert.match(get('index.html'),/topology-project\.css/u);
});
