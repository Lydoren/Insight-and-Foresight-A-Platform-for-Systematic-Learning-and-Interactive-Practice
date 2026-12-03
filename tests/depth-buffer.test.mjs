import test from 'node:test';
import assert from 'node:assert/strict';
import { depthBufferCases, depthBufferPlan, replayDepthBuffer,
  encodeDepthBufferConfig, decodeDepthBufferConfig } from '../src/tools/depth-buffer.js';

const plan=(scene,rule,order)=>depthBufferPlan({scene,rule,order});
const colour=(id,depth)=>({id,depth});
const fragment=(x,y,id,n,d=1)=>({x,y,id,depth:[n,d]});
const visible=trace=>trace.result.pixels.filter(Boolean);
const cell=(trace,x,y)=>trace.result.pixels[y*8+x];

test('左上规则使屏幕内的像素中心正好各产生一份片元，两面按绘制顺序扫描',()=>{
  const trace=plan('layers','less','BA');
  assert.deepEqual(trace.triangles,[
    {id:'A',vertices:[[1,1,2],[7,1,2],[1,7,2]]},
    {id:'B',vertices:[[1,1,6],[7,1,6],[1,7,6]]},
  ]);
  assert.equal(trace.input.width,8);
  assert.equal(trace.input.height,8);
  const expected=Array.from({length:64},(_,i)=>({x:i%8,y:Math.floor(i/8)}))
    .filter(({x,y})=>x>=1&&y>=1&&x+y<=6);
  assert.equal(expected.length,15);
  assert.deepEqual(trace.input.fragments,[
    ...expected.map(({x,y})=>fragment(x,y,'B',6)),...expected.map(({x,y})=>fragment(x,y,'A',2)),
  ]);
  assert.equal(trace.input.fragments.some(({x,y})=>x+y===7),false);
});

test('不同深度的两层得到同一画面，绘制顺序改变写入和拒绝次数',()=>{
  const AB=plan('layers','less','AB');
  const BA=plan('layers','less','BA');
  assert.deepEqual(AB.result.pixels,BA.result.pixels);
  assert.deepEqual(visible(AB),Array.from({length:15},()=>colour('A',[2,1])));
  assert.deepEqual([AB.result.passed,AB.result.rejected],[15,15]);
  assert.deepEqual([BA.result.passed,BA.result.rejected],[30,0]);
  assert.deepEqual(AB.attempts[15],{
    ...fragment(1,1,'B',6),old:colour('A',[2,1]),after:colour('A',[2,1]),passed:false,tie:false,
  });
  assert.deepEqual(BA.attempts[15],{
    ...fragment(1,1,'A',2),old:colour('B',[6,1]),after:colour('A',[2,1]),passed:true,tie:false,
  });
});

test('交叉表面的已覆盖中心可按横坐标独立复算深度和赢家',()=>{
  const AB=plan('cross','less','AB');
  const BA=plan('cross','less','BA');
  assert.deepEqual(AB.result.pixels,BA.result.pixels);
  for(const {x,y,id,depth} of AB.input.fragments) {
    const want=id==='A'?[2*x+3,2]:[17-2*x,2];
    assert.deepEqual(depth,want);
    const expected=x<=3?'A':'B';
    const visibleDepth=expected==='A'?[2*x+3,2]:[17-2*x,2];
    assert.deepEqual(cell(AB,x,y),colour(expected,visibleDepth));
  }
  assert.deepEqual([visible(AB).filter(pixel=>pixel.id==='A').length,visible(AB).filter(pixel=>pixel.id==='B').length],
    [12,3]);
  assert.ok(AB.attempts.every(attempt=>!attempt.tie));
  assert.deepEqual([AB.result.passed,AB.result.rejected,BA.result.passed,BA.result.rejected],[18,12,27,3]);
});

test('严格小于和小于等于分别保留平局中的先绘制和后绘制图元',()=>{
  for(const order of ['AB','BA']) {
    const less=plan('ties','less',order);
    const lequal=plan('ties','lequal',order);
    assert.deepEqual(visible(less),Array.from({length:15},()=>colour(order[0],[4,1])));
    assert.deepEqual(visible(lequal),Array.from({length:15},()=>colour(order[1],[4,1])));
    assert.ok(less.attempts.slice(0,15).every(attempt=>!attempt.tie&&attempt.passed));
    assert.ok(less.attempts.slice(15).every(attempt=>attempt.tie&&!attempt.passed));
    assert.ok(lequal.attempts.slice(15).every(attempt=>attempt.tie&&attempt.passed));
    assert.deepEqual([less.result.passed,less.result.rejected,lequal.result.passed,lequal.result.rejected],[15,15,30,0]);
  }
});

test('关闭深度测试时后到片元覆盖颜色，且缓冲仍无深度',()=>{
  for(const order of ['AB','BA']) {
    const trace=plan('layers','off',order);
    assert.deepEqual(visible(trace),Array.from({length:15},()=>colour(order[1],null)));
    assert.ok(trace.attempts.every(record=>record.passed&&!record.tie&&record.after.depth===null));
    assert.ok(trace.attempts.slice(15).every(record=>record.old.depth===null));
    assert.deepEqual([trace.result.passed,trace.result.rejected],[30,0]);
  }
});

test('等值分数统一约分，零深度可写入，远端片元不能覆盖近端',()=>{
  const fragments=[fragment(1,0,'near',1,2),fragment(1,0,'equal',2,4),fragment(1,0,'far',2,3),
    fragment(0,1,'zero',0,8),fragment(0,1,'again',1,1000000)];
  for(const [rule,id] of [['less','near'],['lequal','equal']]) {
    const trace=replayDepthBuffer({width:2,height:2,rule,fragments});
    assert.deepEqual(trace.pixels,[null,colour(id,[1,2]),colour('zero',[0,1]),null]);
    assert.deepEqual(trace.attempts[1].depth,[1,2]);
    assert.equal(trace.attempts[1].tie,true);
    assert.equal(trace.attempts[2].passed,false);
    assert.equal(trace.attempts[4].passed,false);
  }
  const close=replayDepthBuffer({width:1,height:1,rule:'less',fragments:[
    fragment(0,0,'first',999999,1000000),fragment(0,0,'second',999998,999999),
  ]});
  assert.deepEqual(close.pixels,[colour('second',[999998,999999])]);
  assert.deepEqual([close.passed,close.rejected],[2,0]);
});

test('起点和两组 8 个扫描行均与片元前缀逐帧一致',()=>{
  const trace=plan('cross','less','BA');
  assert.equal(trace.frames.length,17);
  assert.deepEqual(trace.frames[0],{id:null,row:null,count:0,pixels:Array(64).fill(null),passed:0,rejected:0});
  assert.deepEqual(trace.frames.slice(1).map(({id,row})=>[id,row]),
    ['B','A'].flatMap(id=>Array.from({length:8},(_,row)=>[id,row])));
  assert.deepEqual(trace.frames.map(frame=>frame.count),[0,0,5,9,12,14,15,15,15,15,20,24,27,29,30,30,30]);
  for(const {count,pixels,passed,rejected} of trace.frames) {
    const prefix=replayDepthBuffer({...trace.input,fragments:trace.input.fragments.slice(0,count)});
    assert.deepEqual({pixels,passed,rejected},{pixels:prefix.pixels,passed:prefix.passed,rejected:prefix.rejected});
  }
  trace.frames[2].pixels[9].depth[0]=999;
  trace.attempts[0].after.depth[0]=999;
  trace.frames[16].pixels[9].id='Changed';
  assert.deepEqual(trace.frames[3].pixels[9],colour('B',[15,2]));
  assert.deepEqual(trace.result.pixels[9],colour('A',[5,2]));
  assert.deepEqual(trace.input.fragments[0].depth,[15,2]);
});

test('拒绝界外像素、无效分数与超量片元，并允许空画布',()=>{
  const input={width:2,height:2,rule:'less'};
  for(const bad of [fragment(-1,0,'A',1),fragment(0,2,'A',1),fragment(0.5,0,'A',1),
    fragment(0,0,'',1),fragment(0,0,'A\n',1),fragment(0,0,'A',-1),fragment(0,0,'A',1,0),
    fragment(0,0,'A',1,1000001),fragment(0,0,'A',1000001,1),fragment(0,0,'A',1.5),
    {...fragment(0,0,'A',1),depth:[1,2,3]},null]) assert.equal(replayDepthBuffer({...input,fragments:[bad]}),null);
  assert.equal(replayDepthBuffer({...input,width:0,fragments:[]}),null);
  assert.equal(replayDepthBuffer({...input,height:17,fragments:[]}),null);
  assert.equal(replayDepthBuffer({...input,rule:'lt',fragments:[]}),null);
  assert.equal(replayDepthBuffer({...input,fragments:Array(1)}),null);
  assert.equal(replayDepthBuffer({...input,fragments:Array(513).fill(fragment(0,0,'A',1))}),null);
  assert.equal(replayDepthBuffer({...input,fragments:Array(512).fill(fragment(0,0,'A',1))}).attempts.length,512);
  assert.deepEqual(replayDepthBuffer({...input,fragments:[]}),{pixels:[null,null,null,null],passed:0,rejected:0,attempts:[]});
});

test('紧凑回放配置规范编码默认和自定三角形顶点',()=>{
  assert.deepEqual(Object.keys(depthBufferCases),['layers','cross','ties']);
  for(const scene of Object.keys(depthBufferCases)) {
    const config={scene,rule:'lequal',order:'BA'};
    const short=encodeDepthBufferConfig(config);
    assert.equal(short,scene+'.lequal.BA');
    assert.deepEqual(decodeDepthBufferConfig(short),{...config,depths:depthBufferCases[scene].depths});
  }
  const override={scene:'cross',rule:'lequal',order:'BA',depths:[[0,5,10],[10,5,0]]};
  const custom=encodeDepthBufferConfig(override);
  assert.equal(custom,'cross.lequal.BA.0-5-10-10-5-0');
  assert.deepEqual(decodeDepthBufferConfig(custom),override);
  assert.deepEqual(depthBufferPlan(decodeDepthBufferConfig(custom)),depthBufferPlan(override));
  for(const bad of [null,'cross.less.AB/1','cross.less.ab','cross.less.AB.2-8-2-8-2-8',
    'cross.less.AB.02-5-10-10-5-0','cross.less.AB.17-8-2-8-2-8','cross.less.AB.1-2','ties.off.BA\n']) {
    assert.equal(decodeDepthBufferConfig(bad),null);
  }
  assert.equal(encodeDepthBufferConfig({...override,depths:[[0,5,17],[10,5,0]]}),null);
  assert.equal(depthBufferPlan({...override,depths:[Array(3),[10,5,0]]}),null);
});
