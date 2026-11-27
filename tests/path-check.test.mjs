import test from 'node:test';
import assert from 'node:assert/strict';
import {knowledge,questions} from '../src/content/index.js';
import {buildPathway} from '../src/tools/pathway.js';
import {selectPathQuestions,reviewFrontier,restoreCheck} from '../src/tools/path-check.js';

const index=new Map(knowledge.map(n=>[n.id,n]));
const bank=Map.groupBy(questions,q=>q.concept);
test('每个目标均可抽测，题目仅来自其先修闭包和目标章，每轮保留目标',()=>{
  for (const n of knowledge) {
    const {steps}=buildPathway(index,n.id);
    const ranks=new Map(steps.map(({node},i)=>[node.id,i]));
    for(const round of [0,1,8]){
      const items=selectPathQuestions(steps,bank,round);
      assert.equal(items.at(-1).concept,n.id);
      assert.equal(items.length,Math.min(5,steps.length));
      assert.equal(new Set(items.map(q=>q.concept)).size,items.length);
      assert.ok(items.every((q,i)=>ranks.has(q.concept)&&(!i||ranks.get(q.concept)>ranks.get(items[i-1].concept))));
    }
  }
});
test('跨未抽查中间节点追溯，在两个独立错点汇合时分别给出起点',()=>{
  const steps=[['a',[]],['b',['a']],['c',[]],['d',['b','c']]].map(([id,prerequisites])=>({node:{id,prerequisites}}));
  const items=['a','c','d'].map(concept=>({concept,answer:0}));
  assert.deepEqual(reviewFrontier(steps,items,[1,-1,1]).map(n=>n.id),['a','c']);
  assert.deepEqual(reviewFrontier(steps,items,[0,0,1]).map(n=>n.id),['d']);
  assert.deepEqual(reviewFrontier(steps,items,[0,0,0]),[]);
});
test('刷新恢复有效提交和解析页；题目变化或损坏记录从头开始',()=>{
  const items=[{id:'x',choices:['1','2']},{id:'y',choices:['3','4']}];
  const saved={items:['x','y'],answers:[-1],variant:0,position:0};
  assert.deepEqual(restoreCheck(saved,items,0).answers,[-1]);
  for(const changed of [{items:['x','z']},{answers:[9]},{position:2},{variant:1}]){
    assert.equal(restoreCheck({...saved,...changed},items,0).answers.length,0);
  }
});
