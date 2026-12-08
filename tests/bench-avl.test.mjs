import test from 'node:test';
import assert from 'node:assert/strict';
import {
  definitions,models,visuals,avlNodeReadings,avlPresets,avlReplayHref,parseAvlSequence,readAvlReplay,traceAvlSequence,
} from '../src/labs/bench-avl.js';

const calculate=models.avlRotation;
function inspect(node,low=-Infinity,high=Infinity){
  if(!node)return {keys:[],height:-1,maxBalance:0,cacheCorrect:true};
  assert(node.key>low&&node.key<high,'global search-tree order');
  const left=inspect(node.left,low,node.key),right=inspect(node.right,node.key,high),height=1+Math.max(left.height,right.height);
  return {keys:[...left.keys,node.key,...right.keys],height,maxBalance:Math.max(Math.abs(left.height-right.height),left.maxBalance,right.maxBalance),
    cacheCorrect:left.cacheCorrect&&right.cacheCorrect&&height===node.height};
}
const final=p=>calculate(p,calculate(p).totalSteps);
const cases=[['ll',10,[['right',30]],20,1,2],['rr',30,[['left',10]],20,1,2],
  ['lr',20,[['left',10],['right',30]],20,1,2],['rl',20,[['right',30],['left',10]],20,1,2],
  ['middle',5,[['right',40]],20,2,3],['ascending',7,[['left',5]],4,2,6]];

test('六个真实插入场景独立验证旋转方向、顺序、最终根与AVL/BST高度',()=>{
  for(const [scenario,key,rotations,root,height,plainHeight] of cases){
    const r=final({scenario,key}),verified=inspect(r.tree);
    assert.deepEqual(r.rotationLog.map(item=>[item.direction,item.pivot]),rotations,scenario);
    assert.equal(r.rootKey,root);assert.equal(r.height,height);assert.equal(verified.height,height);
    assert.equal(r.plainHeight,plainHeight);assert.equal(inspect(r.plainTree).height,plainHeight);
    assert(verified.cacheCorrect&&verified.maxBalance<=1);assert(r.checks.every(check=>check.pass));
  }
});

test('LR轨迹显示真实失衡和两次独立旋转，帧结果不偷渡未来旋转',()=>{
  const parameters={scenario:'lr',key:20},total=calculate(parameters).totalSteps;
  const frames=Array.from({length:total+1},(_,i)=>calculate(parameters,i));
  assert.deepEqual(frames.map(r=>r.phase),['start','compare','compare','insert','height','height','imbalance','rotate','rotate','complete']);
  assert.deepEqual(frames[1].path,[30]);assert.deepEqual(frames[2].path,[30,10]);
  assert.equal(frames[0].comparisons,0);assert.equal(frames[2].inserted,false);
  assert.deepEqual(frames[2].inorder,[10,30]);assert.deepEqual(frames[3].inorder,[10,20,30]);
  assert.equal(frames[3].cacheCorrect,false);assert.equal(frames[6].maxBalance,2);
  assert.equal(frames[7].rootKey,30);assert.equal(frames[7].tree.left.key,20);assert.equal(frames[7].tree.left.left.key,10);
  assert.equal(frames[7].rotations,1);assert.equal(frames[7].rotationLog.length,1);
  assert.equal(frames[8].rootKey,20);assert.equal(frames[8].rotations,2);
  for(const r of frames){assert(r.checks.every(check=>check.pass));assert.equal(inspect(r.tree).height,r.height);}
});

test('六键单旋保住非空中间子树且记录先旧根后新根的真实高度',()=>{
  const parameters={scenario:'middle',key:5},total=calculate(parameters).totalSteps;
  const rotate=Array.from({length:total+1},(_,i)=>calculate(parameters,i)).find(r=>r.phase==='rotate');
  assert.deepEqual(rotate.rotation.middle,[30]);assert.equal(rotate.rotation.oldHeight,3);
  assert.equal(rotate.rotation.demotedHeight,1);assert.equal(rotate.rotation.promotedHeight,2);
  assert.equal(rotate.tree.right.key,40);assert.equal(rotate.tree.right.left.key,30);
  assert.deepEqual(inspect(rotate.tree).keys,[5,10,20,30,40,50]);
  assert.equal(rotate.rotation.before.key,40);assert.equal(rotate.rotation.before.left.right.key,30);
});

test('已有键不增加节点或制造旋转；无须旋转的新键也沿祖先更新高度',()=>{
  for(const scenario of ['ll','rr','lr','rl','middle','ascending']){
    const initial=calculate({scenario}),r=final({scenario,key:initial.input[0]});
    assert(r.duplicate);assert(!r.inserted);assert.equal(r.rotations,0);
    assert.equal(r.nodeCount,initial.nodeCount);assert.deepEqual(r.inorder,initial.inorder);
  }
  const r=final({scenario:'middle',key:45});assert.equal(r.rotations,0);assert.equal(r.height,2);
  assert(inspect(r.tree).cacheCorrect);assert(r.inorder.includes(45));
});

test('全部六场景×70输入的每一帧键集合不丢失，最后有序、平衡、缓存准确',()=>{
  let count=0;
  for(const scenario of ['ll','rr','lr','rl','middle','ascending'])for(let key=1;key<=70;key++){
    const p={scenario,key},total=calculate(p).totalSteps;
    for(let step=0;step<=total;step++){
      const r=calculate(p,step),v=inspect(r.tree);
      assert.deepEqual(v.keys,[...new Set(r.input.concat(r.inserted?[key]:[]))].sort((a,b)=>a-b));
      assert.equal(r.height,v.height);assert.equal(r.maxBalance,v.maxBalance);assert(r.checks.every(check=>check.pass));
      if(step===total){assert(v.cacheCorrect);assert(v.maxBalance<=1);assert(r.rotations<=2);}
    }count++;
  }assert.equal(count,420);
});

test('模型输入与帧边界确定，调用不修改参数，读数可独立序列化',()=>{
  const p=Object.freeze({scenario:'lr',key:20}),initial=calculate(p),r=final(p);
  assert.deepEqual(calculate(p,-100),initial);assert.deepEqual(calculate(p,1e6),r);
  assert.deepEqual(calculate({scenario:'unknown',key:NaN},NaN),initial);
  assert.equal(final({key:1000}).key,70);assert.equal(final({key:-5}).key,1);
  assert.equal(final({key:20.7}).key,21);assert.equal(initial.phase,'start');
  const readback=JSON.parse(JSON.stringify(r));assert.deepEqual(readback,r);
  assert.deepEqual(calculate(p,4),calculate(p,4));
  assert.equal(definitions.avlRotation.courseId,'cs-trees');assert.equal(definitions.avlRotation.chapterId,'cs-trees-2');
  for(const [metric] of definitions.avlRotation.metrics)assert(Number.isFinite(r[metric]));
});

test('每帧图形只展示当前真实节点、步骤与旋转，图像具有替代说明且没有无效数字',()=>{
  for(const [scenario,key] of cases){
    const p={scenario,key},total=calculate(p).totalSteps;
    for(let step=0;step<=total;step++){
      const r=calculate(p,step),svg=visuals.avlRotation(p,r);
      assert(svg.startsWith('<svg'));assert(svg.includes('role="img"'));assert(svg.includes('aria-label="AVL插入第'+step));
      assert(!svg.includes('NaN')&&!svg.includes('undefined')&&!svg.includes('Infinity'));
      if(['rotate','complete'].includes(r.phase))assert(!svg.includes('stroke="#b18a4a"'),'a changed edge is not the historical search path');
      const shown=[...svg.matchAll(/data-avl-key="(\d+)"/g)].map(match=>Number(match[1])).sort((a,b)=>a-b);
      assert.deepEqual(shown,r.inorder);
      if(r.rotation?.middle.length)assert(svg.includes('中间子树 [30] 接回旧根左侧'));
    }
  }
});

test('完全自定义序列从空树启动，双旋前中后分别可寻址并报告真实高度', () => {
  const {frames,operations}=traceAvlSequence([30,10,20,20,-4]);
  assert.equal(frames[0].tree,null);
  assert.equal(frames[0].height,-1);
  assert.deepEqual(operations.map(({rotationCase})=>rotationCase),['none','none','LR','none','none']);
  const {start,end}=operations[2];
  assert.deepEqual(frames.slice(start,end+1).map(({phase})=>phase),[
    'start','compare','compare','insert','height','height','imbalance','rotate','rotate','complete',
  ]);
  assert.deepEqual(frames[start].inorder,[10,30]);
  assert.equal(frames[start+6].maxBalance,2);
  assert.equal(avlNodeReadings(frames[start+6].tree).get(30).bf,2);
  assert.equal(frames[start+7].tree.key,30);
  assert.equal(frames[start+8].tree.key,20);
  assert.equal(frames[end].totalRotations,2);
  assert.equal(frames[operations[3].end].duplicate,true);
  assert.deepEqual(frames.at(-1).inorder,[-4,10,20,30]);
});

test('全序列的四种旋转、保留中间子树与普通 BST 树高符合独立验证', () => {
  for (const {id,keys} of avlPresets) {
    const {frames,operations}=traceAvlSequence(keys);
    const {start,end,rotationCase}=operations.at(-1);
    const single = cases.find(([scenario])=>scenario===id);
    assert.deepEqual(frames[end].rotationLog.map(({direction,pivot})=>[direction,pivot]),single[2]);
    assert.equal(frames[end].height,single[4]);
    assert.equal(frames[end].plainHeight,single[5]);
    if (['ll','rr','lr','rl'].includes(id)) assert.equal(rotationCase,id.toUpperCase());
    if (id==='middle') {
      const moved=frames.slice(start,end).find(({rotation})=>rotation?.middle.length);
      assert.deepEqual(moved.rotation.middle,[30]);
      assert.equal(moved.tree.right.left.key,30);
    }
    for (const frame of frames) {
      const observed=inspect(frame.tree);
      const seen=keys.slice(0,frame.index+Number(frame.inserted));
      const unique=[...new Set(seen)].sort((a,b)=>a-b);
      assert.equal(frame.ordered,true);
      assert.equal(frame.keysPreserved,true);
      assert.deepEqual(observed.keys,unique);
      assert.equal(frame.cacheCorrect,observed.cacheCorrect);
      assert.equal(frame.maxBalance,observed.maxBalance);
      if(frame.phase==='complete') assert.ok(observed.cacheCorrect&&observed.maxBalance<=1);
    }
  }
});

test('输入边界、重复值、中文分隔与逐帧回放参数能往返', () => {
  assert.deepEqual(parseAvlSequence('　30，−4、 ３０  0，+1　'),{keys:[30,-4,30,0,1]});
  assert.deepEqual(parseAvlSequence('-000'),{keys:[0]});
  for (const text of ['', '1.2, 3', '1,,3', '1e2', '1000', 'a', '1,2,3,4,5,6,7,8,9,10,11']) {
    assert.ok(parseAvlSequence(text).error,text);
  }
  assert.equal(traceAvlSequence([1,1.5]),null);
  const keys=[30,-4,30,0,1],frame=11;
  const token=avlReplayHref(keys,frame).split('/').at(-2);
  assert.deepEqual(readAvlReplay(token),{keys});
  assert.deepEqual(traceAvlSequence(readAvlReplay(token).keys).frames[frame],traceAvlSequence(keys).frames[frame]);
  for (const invalid of ['v1.030', 'v1.-0', 'v1.1000', 'v1.1__5', 'v2.1_5','v1.1_2_3_4_5_6_7_8_9_10_11']) {
    assert.equal(readAvlReplay(invalid),null);
  }
});
