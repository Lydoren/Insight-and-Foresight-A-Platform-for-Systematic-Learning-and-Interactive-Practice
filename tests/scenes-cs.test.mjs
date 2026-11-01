import test from 'node:test';
import assert from 'node:assert/strict';
import { csScene } from '../src/labs/scenes-cs.js';
import { advancedModels, DFS_EDGES } from '../src/labs/advanced-models.js';
import { advancedDefinitions, defaultParameters } from '../src/labs/advanced-config.js';
import { extensionModels, BFS_EDGES } from '../src/labs/extension-models.js';
import { extensionDefinitions } from '../src/labs/extension-config.js';
import { binarySearchSteps, sortSteps } from '../src/labs/simulations.js';

const config={...advancedDefinitions,...extensionDefinitions};
const ids=['binary','sort','sliding','knapsack','gates','dfs','retry','lru','stack','bfs','hash','scheduler'];
const parameters=id=>id==='binary'?{target:23}:id==='sort'?{algorithm:'bubble'}:defaultParameters(config[id]);
function result(id,p,step=0) {
  if(id==='binary')return binarySearchSteps([3,8,12,17,23,31,42,56],p.target)[step];
  if(id==='sort')return sortSteps([7,3,6,2,8,1,5,4],p.algorithm)[step];
  return advancedModels[id]?advancedModels[id](p,step):extensionModels[id](p);
}
function assertValid(source,id) {
  assert.match(source,new RegExp(`class="lab-scene cs-scene" data-scene="${id}"`));
  assert.match(source,/viewBox="0 0 840 500"/);
  assert.match(source,/<title>[^<]+<\/title>/);
  assert.doesNotMatch(source,/(?:NaN|undefined|Infinity)/);
  assert.doesNotMatch(source,/<(?:script|foreignObject|image)\b/i);
  const defined=[...source.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(defined).size,defined.length);
  for(const [,id] of source.matchAll(/url\(#([^)]*)\)/g))assert.ok(defined.includes(id),`undefined SVG reference ${id}`);
}

test('all twelve scenes render defaults and parameter boundaries without mutating model snapshots',()=>{
  for(const id of ids){
    const base=parameters(id),cases=[base];
    for(const [key,,min,max] of config[id]?.fields||[])cases.push({...base,[key]:min},{...base,[key]:max});
    if(config[id]?.select)for(const [value] of config[id].select[2])cases.push({...base,[config[id].select[0]]:value});
    for(const p of cases){const first=result(id,p),last=advancedModels[id]?result(id,p,first.totalSteps):first;for(const r of [first,last]){const saved=JSON.stringify({p,r});assertValid(csScene(id,p,r),id);assert.equal(JSON.stringify({p,r}),saved);}}
  }
  assert.equal(csScene('unsupported'),null);
});

test('binary scene preserves comparison-before-update bounds and missing-target termination',()=>{
  const frames=binarySearchSteps([3,8,12,17,23,31,42,56],23),frame=frames[2];
  const source=csScene('binary',{target:23},frame);
  assert.match(source,/当前查找区间 \[4, 7\]/);
  assert.match(source,/data-index="5" data-value="31" data-state="current"/);
  assert.match(source,/下一步将右边界移到 4/);
  const missing=binarySearchSteps([3,8,12,17,23,31,42,56],57).at(-1);
  assert.match(csScene('binary',{target:57},missing),/low &gt; high/);
  assert.match(csScene('binary',{},{result:frames.at(-1),parameters:{target:23}}),/找到目标：索引 4/);
});

test('DFS and BFS draw exactly their real model edges, including the distinct graph structures',()=>{
  for(const [id,edges] of [['dfs',DFS_EDGES],['bfs',BFS_EDGES]]){
    const p=parameters(id),r=result(id,p,id==='dfs'?3:0),source=csScene(id,p,r);
    const actual=[...source.matchAll(/data-edge="([A-F]-[A-F])"/g)].map(m=>m[1]).sort();
    const expected=edges.map(([a,b])=>`${String.fromCharCode(65+a)}-${String.fromCharCode(65+b)}`).sort();
    assert.deepEqual(actual,expected);
  }
  const unseen=csScene('bfs',{step:3,target:5},extensionModels.bfs({step:3,target:5}));
  assert.doesNotMatch(unseen,/data-shortest-path="true"/);
  const finished=csScene('bfs',{step:6,target:5},extensionModels.bfs({step:6,target:5}));
  assert.equal([...finished.matchAll(/data-shortest-path="true"/g)].length,2);
  assert.match(finished,/A → C → F/);
});

test('sliding-window history never renders future windows and knapsack never reveals future DP rows',()=>{
  const s=advancedModels.sliding({size:3},4),source=csScene('sliding',{size:3},s);
  assert.match(source,/12 − 1 \+ 5 = 16/);
  assert.deepEqual([...source.matchAll(/data-index="(\d+)" data-value="\d+" data-in-window="true"/g)].map(m=>Number(m[1])),[4,5,6]);
  const partial=csScene('knapsack',{capacity:7},advancedModels.knapsack({capacity:7},2));
  assert.match(partial,/data-cell="3,7" data-value=""/);
  assert.match(partial,/data-cell="2,7" data-value="7"/);
  const complete=csScene('knapsack',{capacity:7},advancedModels.knapsack({capacity:7},4));
  assert.match(complete,/当前选择：相机 \+ 电脑 = 7 kg \/ 10 分/);
});

test('protocol scene shows only occurred events and exact millisecond timing geometry',()=>{
  const p={rtt:100,timeout:400,lost:2},r=advancedModels.retry(p,6),source=csScene('retry',p,r);
  assert.match(source,/发送3次，确认2包，重传1次/);
  assert.doesNotMatch(source,/data-event="(?:send|retry|ack)-[34]"/);
  // Domain is 0..800 mapped to y=69..429. Loss at 150ms is y=136.5.
  assert.match(source,/M613 129\.5l14 14m-14 0l14-14/);
  // Timeout starts at first packet-2 send (100ms), not its later loss event.
  assert.match(source,/M174 114h-9V294h9/);
  assert.match(csScene('retry',p,advancedModels.retry(p,0)),/准备发送第 1 个数据包/);
});

test('cache, stack and queue empty states keep absence distinct from a value',()=>{
  const empty=csScene('lru',{capacity:3},advancedModels.lru({capacity:3},0));
  assert.match(empty,/最近到最久空/);
  const cache=csScene('lru',{capacity:3},advancedModels.lru({capacity:3},5));
  assert.deepEqual([...cache.matchAll(/data-cache-slot="\d+" data-value="(\d+)"/g)].map(m=>Number(m[1])),[4,1,3]);
  assert.match(cache,/淘汰 2/);
  for(const mode of ['stack','queue']){
    const p={count:2,removals:8,mode},source=csScene('stack',p,extensionModels.stack(p));
    assert.match(source,/下一项—，空操作6次/);
    assert.match(source,/没有产生值/);
  }
});

test('hash chains preserve all keys once and scheduling bars retain every exact interval',()=>{
  const hash=csScene('hash',{capacity:7},extensionModels.hash({capacity:7}));
  assert.match(hash,/data-bucket="0" data-values="14,28"/);
  assert.match(hash,/data-bucket="1" data-values=""/);
  const values=[...hash.matchAll(/data-values="([\d,]*)"/g)].flatMap(m=>m[1]?m[1].split(',').map(Number):[]).sort((a,b)=>a-b);
  assert.deepEqual(values,[12,14,25,28,37,41]);
  const p={quantum:2,mode:'round-robin'},r=extensionModels.scheduler(p),source=csScene('scheduler',p,r);
  const slices=[...source.matchAll(/data-process="P(\d+)" data-start="(\d+)" data-end="(\d+)"/g)].map(m=>[Number(m[1]),Number(m[2]),Number(m[3])]);
  assert.deepEqual(slices,[[1,0,2],[2,2,4],[3,4,6],[1,6,8],[3,8,10],[3,10,11]]);
  assert.match(source,/平均等待4，切换4次，总用时11/);
  const fcfs=csScene('scheduler',{quantum:6,mode:'fcfs'},extensionModels.scheduler({quantum:6,mode:'fcfs'}));
  assert.match(fcfs,/本策略不使用时间片/);
});
