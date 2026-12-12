import test from 'node:test';
import assert from 'node:assert/strict';
import { integral,descent,stack,bfs,hash,scheduler,projectile,lens,cooling,histogram,confidence,outlier,confusion,extensionModels,CLASSIFICATION_DATA } from '../src/labs/extension-models.js';
import { extensionDefinitions } from '../src/labs/extension-config.js';
import { extensionVisual } from '../src/labs/extension.js';
import { labDefinitions } from '../src/labs/index.js';
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);

test('四学科实验按预期分布且第一轮扩展可渲染',()=>{
  assert.equal(Object.keys(labDefinitions).length, 186);
  for (const [subject,count] of Object.entries({math:40, cs:69, physics:38, data:39})) assert.equal(Object.values(labDefinitions).filter(x=>x.subject===subject).length,count,subject);
  for(const [type,config] of Object.entries(extensionDefinitions)){
    const p=Object.fromEntries(config.fields.map(([key,,,,,value])=>[key,value]));if(config.select)p[config.select[0]]=config.select[3];
    const r=extensionModels[type](p),html=extensionVisual(type,p,r);
    assert.ok(html.length>100,type);assert.doesNotMatch(html,/NaN|undefined|Infinity/,type);
    for(const [key] of config.metrics)assert.notEqual(r[key],undefined,`${type}.${key}`);
  }
});
test('积分与独立求和相同，中点近似误差更小且随细分收敛',()=>{
  const left=integral({upper:2,count:8}),mid=integral({upper:2,count:8,method:'middle'}),right=integral({upper:2,count:8,method:'right'});
  near(left.approximate,2.1875);near(left.exact,8/3);assert.ok(left.approximate<left.exact&&right.approximate>right.exact);
  assert.ok(mid.error<left.error);assert.ok(integral({count:16}).error<left.error);
  assert.throws(()=>integral({count:0}));assert.throws(()=>integral({method:'bogus'}));
});
test('梯度下降收敛、振荡和发散与解析式一致',()=>{
  near(descent({start:-3,rate:.2,steps:8}).x,3-6*.6**8);
  near(descent({start:-3,rate:1,steps:2}).x,-3);
  assert.ok(descent({rate:1.1}).loss>descent({rate:1.1,steps:0}).loss);
  assert.throws(()=>descent({steps:1.5}));
});
test('栈与队列的取出顺序不同且空操作不会制造元素',()=>{
  assert.deepEqual(stack().removed,[5,4]);assert.deepEqual(stack({mode:'queue'}).removed,[1,2]);
  const empty=stack({count:2,removals:5});assert.equal(empty.size,0);assert.equal(empty.next,null);assert.equal(empty.emptyOperations,3);
});
test('BFS 最短路径、起点等于目标和步骤快照正确',()=>{
  assert.equal(bfs({step:0}).distance,null);assert.deepEqual(bfs({target:5,step:6}).path,[0,2,5]);
  assert.deepEqual(bfs({start:4,target:4,step:1}).path,[4]);assert.equal(bfs({start:4,target:4,step:1}).distance,0);
  const frame=bfs({step:2});assert.equal(new Set(frame.discovered).size,frame.discovered.length);
  assert.ok(frame.queue.every(n=>!frame.visited.includes(n)));
});
test('哈希链保存所有键，冲突数等于键数减非空桶数',()=>{
  for(let capacity=3;capacity<=13;capacity++){const r=hash({capacity});assert.equal(r.buckets.flat().length,6);assert.equal(r.collisions,6-r.buckets.filter(b=>b.length).length);r.buckets.forEach((b,i)=>b.forEach(v=>assert.equal(v%capacity,i)));}
});
test('调度完整消耗服务时间且可独立核算等待时间',()=>{
  const rr=scheduler({quantum:2}),fcfs=scheduler({mode:'fcfs'});
  assert.deepEqual(rr.completion,[8,4,11]);assert.deepEqual(rr.waiting,[4,2,6]);near(rr.meanWaiting,4);
  assert.deepEqual(fcfs.waiting,[0,4,6]);assert.equal(rr.duration,11);
  assert.equal(rr.switches,4);assert.equal(fcfs.switches,2); // P1,P2,P3,P1,P3,P3: the final adjacent P3 slices are not a switch.
  for(let i=1;i<rr.timeline.length;i++)assert.equal(rr.timeline[i].start,rr.timeline[i-1].end);
});
test('抛体互余角射程相同，45度最大，落地高度为0',()=>{
  near(projectile({angle:30}).range,projectile({angle:60}).range);
  assert.ok(projectile().range>projectile({angle:30}).range);near(projectile({fraction:1}).position.y,0);
  near(projectile().range,400/9.8);near(projectile().height,100/9.8);
  assert.throws(()=>projectile({gravity:0}));
});
test('薄透镜处理2f实像、焦点不成像和焦内虚像',()=>{
  const twice=lens({focal:15,distance:30});near(twice.imageDistance,30);near(twice.magnification,-1);
  assert.equal(lens({focal:15,distance:15}).imageDistance,null);
  const virtual=lens({focal:15,distance:10});near(virtual.imageDistance,-30);near(virtual.magnification,3);assert.equal(virtual.real,false);
});
test('虚像图的两条反向延长线确实相交于像，焦点处光线平行',()=>{
  const parseLines=html=>[...html.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" ([^>]+)\/>/g)].map(m=>({x1:+m[1],y1:+m[2],x2:+m[3],y2:+m[4],style:m[5]}));
  const p={focal:15,distance:10},r=lens(p),html=extensionVisual('lens',p,r);
  const extensions=parseLines(html).filter(l=>l.style.includes('stroke-dasharray'));
  assert.equal(extensions.length,2);near(extensions[0].x2,extensions[1].x2);near(extensions[0].y2,extensions[1].y2);
  // The image is upright and lies to the left of both lens and object.
  assert.ok(extensions[0].x2<350&&extensions[0].y2<145);
  const focal={focal:15,distance:15},parallel=parseLines(extensionVisual('lens',focal,lens(focal))).filter(l=>l.style.includes('stroke-width="2"')&&l.x2>350);
  assert.equal(parallel.length,2);near((parallel[0].y2-parallel[0].y1)/(parallel[0].x2-parallel[0].x1),(parallel[1].y2-parallel[1].y1)/(parallel[1].x2-parallel[1].x1));
});
test('冷却初始条件、温差半衰期和稳定环境满足解析解',()=>{
  near(cooling({time:0}).temperature,90);const rate=.05;
  near(cooling({rate,time:Math.log(2)/rate}).temperature,55);
  near(cooling({initial:20,ambient:20}).temperature,20);
});
test('直方图每种分箱都完整计入最大值和全部观测',()=>{
  for(let bins=2;bins<=12;bins++){const r=histogram({bins});assert.equal(r.counts.reduce((a,b)=>a+b,0),24);assert.ok(r.counts.at(-1)>0);}
});
test('已知总体标准差的置信区间，四倍样本量使宽度减半',()=>{
  const a=confidence(),b=confidence({count:100});near(a.lower,50-1.959963984540054*2);near(a.width,2*b.width);
  assert.ok(confidence({level:99}).width>a.width);assert.throws(()=>confidence({sigma:0}));
});
test('离群观测对均值影响大于中位数，偶数中位数用中间两项',()=>{
  const r=outlier({value:100});near(r.mean,25);near(r.median,10.5);near(r.meanShift,15);near(r.medianShift,.5);
});
test('混淆矩阵与独立逐条分类一致，空预测正例时精确率未定义',()=>{
  const r=confusion();assert.deepEqual([r.tp,r.fp,r.tn,r.fn],[5,1,5,1]);near(r.accuracy,10/12);
  for(const threshold of [0,.3,.5,.8,1]){const r=confusion({threshold});assert.equal(r.tp+r.fp+r.tn+r.fn,CLASSIFICATION_DATA.length);assert.equal(r.tp,CLASSIFICATION_DATA.filter(([score,label])=>score>=threshold&&label===1).length);}
  assert.equal(confusion({threshold:1}).precision,null);assert.equal(confusion({threshold:0}).recall,1);
});
test('所有控制器端点与下拉选项产生有限、安全可渲染的结果',()=>{
  for(const [type,config] of Object.entries(extensionDefinitions)){
    const defaults=Object.fromEntries(config.fields.map(([key,,,,,value])=>[key,value]));if(config.select)defaults[config.select[0]]=config.select[3];
    const candidates=config.fields.flatMap(([key,,min,max])=>[{...defaults,[key]:min},{...defaults,[key]:max}]);
    if(config.select)candidates.push(...config.select[2].map(([value])=>({...defaults,[config.select[0]]:value})));
    for(const p of candidates){const r=extensionModels[type](p);assert.doesNotMatch(extensionVisual(type,p,r),/NaN|undefined|Infinity/,type);}
  }
});
