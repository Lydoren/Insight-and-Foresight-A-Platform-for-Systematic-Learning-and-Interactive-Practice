import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {topologyExample,topologyReport} from './model.mjs';

const fixture=JSON.parse(await readFile(new URL('../../topology.json',import.meta.url),'utf8'));
const find=(report,id)=>report.flows.find(result=>result.flow.id===id);

test('默认六流核对最长前缀、主备、直连、本地交付、无路由和 TTL',()=>{
  const report=topologyReport(topologyExample);
  assert.equal(report.passed,6);
  assert.equal(find(report,'F1').actual.steps[0].prefix,'198.51.100.0/25');
  assert.deepEqual(find(report,'F1').actual.path,['R1','R2','R4','198.51.100.42']);
  assert.equal(find(report,'F2').actual.path[1],'R3');
  assert.equal(find(report,'F3').actual.remaining,5);
  assert.equal(find(report,'F4').actual.remaining,0);
  assert.equal(find(report,'F5').actual.status,'no-route');
  assert.equal(find(report,'F6').actual.remaining,1);
});

test('主链路失效不跳到更短前缀或备用表',()=>{
  const testCase=structuredClone(topologyExample);
  testCase.links['R1–R2']=false;
  const report=topologyReport(testCase);
  const stopped=find(report,'F1');
  assert.equal(stopped.actual.status,'link-down');
  assert.equal(stopped.actual.remaining,6);
  assert.deepEqual(stopped.mismatch,{field:'path',index:1,expected:'R2',actual:null});
  assert.equal(find(report,'F2').passed,true);
});

test('锁定作者拓扑与用例，报告第一处差异',()=>{
  const report=topologyReport(fixture);
  const first=report.flows.find(flow=>!flow.passed);
  assert.equal(report.passed,report.total,first?first.flow.id+' '+JSON.stringify(first.mismatch):'全部通过');
});
