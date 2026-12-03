import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareKmeansStarts, decodeKmeansConfig, encodeKmeansConfig, kmeansBounds, kmeansDatasets, kmeansTrace,
} from '../src/tools/kmeans-trace.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, actual + ' differs from ' + expected);
const distance = (point, center) => (point.x - center.x) ** 2 + (point.y - center.y) ** 2;
const labelsByColumn = split => Array.from({length:9},(_,index)=>Number(index >= split));

test('默认初始、分配和更新帧逐项核对距离、分组、质心与 SSE', () => {
  const {points,frames,summary} = kmeansTrace();
  const [initial,assigned,updated] = frames;
  assert.deepEqual(frames.map(frame=>[frame.phase,frame.iteration]),[
    ['initial',0],['assignment',1],['update',1],['assignment',2],['update',2],
  ]);
  assert.deepEqual(initial.centers,[{x:-8,y:-1},{x:6,y:3}]);
  assert.equal(initial.previousCenters,null);
  assert.equal(initial.labels,null);
  assert.equal(initial.loss,null);
  assert.equal(initial.errors,null);
  assert.equal(initial.clusterErrors,null);
  assert.deepEqual(assigned.distances[1],[2,250]);
  assert.deepEqual(assigned.labels,[0,0,0,0,0,0,1,1,1,1,1,1]);
  assert.deepEqual(assigned.counts,[6,6]);
  assert.deepEqual(assigned.clusterErrors,[18,29]);
  assert.equal(assigned.loss,47);
  assert.deepEqual(updated.previousCenters,assigned.centers);
  assert.deepEqual(updated.centers,[{x:-8,y:-2/3},{x:7.5,y:10/3}]);
  assert.deepEqual(updated.labels,assigned.labels);
  assert.notEqual(updated.labels,assigned.labels);
  close(updated.loss,193/6);
  close(updated.loss,updated.errors.reduce((sum,error)=>sum+error,0));
  for (const [index,point] of points.entries()) {
    close(updated.errors[index],distance(point,updated.centers[updated.labels[index]]));
  }
  assert.equal(summary.stop,'settled');
  assert.equal(summary.iterations,2);
  assert.deepEqual(summary.centers,frames.at(-1).centers);
});

test('同一批三串数据的两种初始位置得到不同且稳定的真实局部解', () => {
  const {a,b,plans} = compareKmeansStarts({dataset:'starts',k:2});
  assert.equal(a.stop,'settled');
  assert.equal(b.stop,'settled');
  assert.deepEqual(a.labels,labelsByColumn(6));
  assert.deepEqual(b.labels,labelsByColumn(3));
  assert.deepEqual(a.centers,[{x:-8.5,y:0},{x:5,y:0}]);
  assert.deepEqual(b.centers,[{x:-12,y:0},{x:0,y:0}]);
  assert.equal(a.loss,79.5);
  assert.equal(b.loss,156);
  assert.deepEqual(a.counts,[6,3]);
  assert.deepEqual(b.counts,[3,6]);
  assert.deepEqual(plans.a.points,plans.b.points);
  assert.equal(plans.a.summary,a);
  assert.equal(plans.b.summary,b);
  const withFar = kmeansTrace({dataset:'far'});
  assert.deepEqual(withFar.points.slice(0,-1),kmeansDatasets.clear.points);
  assert.deepEqual(withFar.points.at(-1),{id:'M',x:17,y:14});
  assert.ok(withFar.summary.loss>kmeansTrace().summary.loss);
});

test('平局选择较小组号，更新保持空簇中心与原分配直到下一次分配', () => {
  const plain = kmeansTrace({dataset:'ties',start:'a'});
  assert.deepEqual(plain.frames[1].distances[3],[36,36]);
  assert.deepEqual(plain.frames[1].ties[3],[0,1]);
  assert.equal(plain.frames[1].labels[3],0);
  const other = kmeansTrace({dataset:'ties',start:'b'});
  const [,assigned,updated,reassigned] = other.frames;
  assert.deepEqual(assigned.counts,[7,0]);
  assert.deepEqual(assigned.empty,[1]);
  assert.deepEqual(assigned.ties,other.points.map(()=>[0,1]));
  assert.deepEqual(updated.centers[1],assigned.centers[1]);
  assert.deepEqual(updated.labels,assigned.labels);
  assert.equal(updated.clusterErrors[1],0);
  assert.ok(updated.distances[0][1]<updated.distances[0][0]);
  assert.equal(updated.labels[0],0);
  assert.equal(reassigned.labels[0],1);
  assert.deepEqual(kmeansTrace({dataset:'ties',k:3}).frames[1].ties[3],[0,1,2]);
});

test('几何平局用整数交叉乘识别，均值的小数显示差异不会改变 A 优先', () => {
  const points = [[-4,3],[-2,0],[2,0],[-2,2],[-1,2],[-1,3]].map(([x,y],index)=>({id:'P'+index,x,y}));
  const plan = kmeansTrace({points, seedIds:['P0','P1']});
  const update = plan.frames.find(frame=>frame.phase==='update' && frame.iteration===2);
  assert.notEqual(distance(points[4],update.centers[0]),distance(points[4],update.centers[1]));
  assert.deepEqual(update.distances[4],[20/9,20/9]);
  assert.deepEqual(update.ties[4],[0,1]);
  const following = plan.frames[plan.frames.indexOf(update)+1];
  assert.equal(following.labels[4],0);
});

test('每个分配和均值更新只降低或保持同一批数据的平方误差', () => {
  for(const dataset of Object.keys(kmeansDatasets)) for(const k of [2,3]) for(const start of ['a','b']) {
    const {frames,points,summary} = kmeansTrace({dataset,k,start});
    let previous = Infinity;
    for(const frame of frames.slice(1)) {
      assert.ok(frame.loss<=previous+1e-10);
      assert.equal(frame.counts.reduce((sum,count)=>sum+count,0),points.length);
      close(frame.loss,frame.clusterErrors.reduce((sum,error)=>sum+error,0));
      previous = frame.loss;
    }
    assert.equal(summary.loss,frames.at(-1).loss);
  }
  const capped = kmeansTrace({maxIterations:1});
  assert.equal(capped.frames.length,3);
  assert.equal(capped.summary.stop,'max');
  assert.equal(capped.summary.iterations,1);
  const constant = kmeansTrace({points:[{id:'P0',x:0,y:0},{id:'P1',x:0,y:0}],maxIterations:1});
  assert.equal(constant.summary.stop,'settled');
  assert.deepEqual(constant.summary.empty,[1]);
});

test('编辑点保留显式种子，另一组使用同一批点并有确定的替代起点', () => {
  const points = Object.freeze([
    {id:'P0',x:-18,y:18},{id:'P1',x:0,y:0},{id:'P2',x:5,y:5},{id:'P3',x:18,y:-18},
  ].map(Object.freeze));
  const input = Object.freeze({dataset:'starts',k:2,start:'b',points,seedIds:Object.freeze(['P2','P0'])});
  const comparison = compareKmeansStarts(input);
  assert.deepEqual(comparison.plans.a.config.seedIds,['P0','P1']);
  assert.deepEqual(comparison.plans.b.config.seedIds,['P2','P0']);
  assert.deepEqual(comparison.plans.a.config.points,points);
  assert.deepEqual(comparison.plans.b.config.points,points);
  assert.notEqual(comparison.plans.b.config.points,points);
  assert.deepEqual(kmeansTrace({...input,seedIds:undefined}).config.seedIds,['P3','P2']);
});

test('回放编码短而确定，保留编辑点、种子、顺序与停止上限', () => {
  const points = Array.from({length:kmeansBounds.maxPoints},(_,index)=>({id:'Point_'+(10+index),x:-18,y:18-index}));
  const cases = [
    {},
    {dataset:'starts',k:2,start:'b'},
    {dataset:'ties',k:3,start:'b',maxIterations:20},
    {points,k:3,start:'a',seedIds:['Point_23','Point_21','Point_11'],maxIterations:1},
  ];
  for(const config of cases) {
    const token = encodeKmeansConfig(config);
    assert.ok(token && token.length<2400);
    assert.doesNotMatch(token,/[\/?#]/u);
    assert.deepEqual(decodeKmeansConfig(token),kmeansTrace(config).config);
    assert.deepEqual(kmeansTrace(decodeKmeansConfig(token)),kmeansTrace(config));
    assert.equal(encodeKmeansConfig(decodeKmeansConfig(token)),token);
  }
});

test('拒绝越界点、非法或重复 ID、缺失种子和非规范回放', () => {
  const samples = [{id:'A',x:0,y:0},{id:'B',x:2,y:2}];
  for (const value of [
    null,[],{dataset:'constructor'},{dataset:'unknown'},{k:1},{k:4},{start:'c'}, {maxIterations:0},{maxIterations:21},
    {points:[]},{points:samples,k:3},{points:Array.from({length:25},(_,i)=>({id:'P'+i,x:0,y:0}))},
    {points:[samples[0],samples[0]]},{points:[samples[0],{id:'invalid name',x:2,y:2}]},
    {points:[samples[0],{id:'B',x:2.5,y:2}]},{points:[samples[0],{id:'B',x:19,y:2}]},
    {points:samples,seedIds:['A','unknown']},{points:samples,seedIds:['A','A']},{points:samples,seedIds:['A',,]},
  ]) {
    assert.equal(kmeansTrace(value),null);
    assert.equal(encodeKmeansConfig(value),null);
    assert.equal(compareKmeansStarts(value),null);
  }
  const shortest = encodeKmeansConfig({});
  const alternate = encodeURIComponent(JSON.stringify([1,'clear',2,'a',12,kmeansDatasets.clear.points.map(({id,x,y})=>[id,x,y]),['A','G']]));
  for (const token of ['',null,shortest+'%20',shortest.toLowerCase(),'%E0','%5B%5D','/'.repeat(3000),alternate]) {
    assert.equal(decodeKmeansConfig(token),null);
  }
});
