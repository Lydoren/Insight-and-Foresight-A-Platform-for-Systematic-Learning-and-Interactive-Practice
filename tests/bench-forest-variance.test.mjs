import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, questions } from '../src/content/index.js';
import { matchKnowledgeNodes } from '../src/tools/knowledge-search.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';
import { kruskalForestDefinition, kruskalForest, kruskalForestVisual } from '../src/labs/bench-kruskal-forest.js';
import { onlineVarianceDefinition, onlineVariance, onlineVarianceVisual } from '../src/labs/bench-online-variance.js';

const anchors = [
  ['cs-graph-algorithms-minimum-spanning-tree', 1],
  ['cs-graph-algorithms-floyd-warshall', 1],
  ['cs-computability-regular-recognition', 1],
  ['data-pipeline-partition-aggregate', 1],
  ['data-pipeline-partition-aggregate', 2],
  ['probability-calibration', 1],
];

const chapterFor = id => courses.find(course=>course.chapters.some(chapter=>chapter.id===id));
const lessonFor = (id, index) => chapterFor(id).chapters.find(chapter=>chapter.id===id).topics[index-1];
const answer = (id,index,number) => {
  const q=lessonFor(id,index).questions[number];
  return q.choices[q.answer];
};
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-10, `${a} ≠ ${b}`);

test('六个深入单元可从图谱和章节进入，18 道题与真实概念对应',()=>{
  const index=buildSearchIndex({courses,knowledge,questions,projects:[],labs:{}});
  for (const [id,number] of anchors) {
    const course=chapterFor(id);
    const chapter=course.chapters.find(chapter=>chapter.id===id);
    const lesson=lessonFor(id,number);
    const href='#/learn/'+course.id+'/'+id+'/'+lesson.id;
    assert.ok(lesson.readingBefore.length);
    assert.ok(lesson.readingBefore.every(item=>courses.some(course=>course.chapters.some(chapter=>item.href.startsWith('#/learn/'+course.id+'/'+chapter.id)))));
    assert.equal(questions.filter(q=>q.id.startsWith('q-'+lesson.id+'-')&&q.chapterId===id&&q.concept===chapter.concepts[0]).length,3);
    assert.ok(matchKnowledgeNodes(knowledge,courses,{query:lesson.title}).some(n=>n.chapterId===id&&n.topics?.some(t=>t.id===lesson.id)));
    assert.ok(searchIndex(index,lesson.title).some(item=>item.href===href));
  }
});

test('手算候选边的成环、最短路下一跳及字符串前缀题',()=>{
  const graph='cs-graph-algorithms-minimum-spanning-tree';
  assert.equal(answer(graph,1,0),'2 条，3 组');
  assert.equal(Number(answer(graph,1,1)),1+2+4+6);
  assert.equal(answer(graph,1,2),'2 组，总费用 '+(1+2+4));

  const floyd='cs-graph-algorithms-floyd-warshall';
  const nodes=['A','B','C','D'];
  const direct={AD:17,AB:4,BD:10,BC:2,CD:3};
  function routes(current,target,allowed,visited=new Set()) {
    if (current===target) return [[0,[current]]];
    if (visited.has(current)) return [];
    return nodes.filter(node=>Object.hasOwn(direct,current+node)&&(node===target||allowed.includes(node))).flatMap(node=>
      routes(node,target,allowed,new Set([...visited,current])).map(([cost,seq])=>[cost+direct[current+node],[current,...seq]]));
  }
  const [interim]=routes('A','D',['B']).sort((a,b)=>a[0]-b[0]);
  const [last]=routes('A','D',['B','C']).sort((a,b)=>a[0]-b[0]);
  assert.equal(interim[0],Number(answer(floyd,1,0)));
  assert.equal(last[0],9);
  assert.equal(last[1][1],answer(floyd,1,1));
  assert.deepEqual(last[1],nodes);

  const kmp='cs-computability-regular-recognition';
  const word='ABABA';
  const prefix=Math.max(...Array.from({length:word.length},(_,i)=>i).filter(i=>word.startsWith(word.slice(word.length-i))));
  assert.equal(prefix,Number(answer(kmp,1,0)));
  const pattern='AAA', text='AAAAA';
  const matches=Array.from({length:text.length-pattern.length+1},(_,i)=>i).filter(i=>text.slice(i,i+pattern.length)===pattern);
  assert.equal(answer(kmp,1,2),'{'+matches.join(',')+'}');
});

test('方差递推、分片合并及保序校准的题目独立计算',()=>{
  const variance='data-pipeline-partition-aggregate';
  const centered=(slice,denominator)=> {
    const mean=slice.reduce((total,x)=>total+x,0)/slice.length;
    return slice.reduce((total,x)=>total+(x-mean)**2,0)/denominator;
  };
  assert.equal(Number(answer(variance,1,0)),centered([2,4],1));
  near(centered([2,4,4],2),4/3);
  assert.equal(answer(variance,1,1),'4/3');
  near(centered([2,4,4,6,8],4),Number(answer(variance,2,1)));
  assert.equal(Number(answer(variance,2,0)),(2+4+4+6+8)/5);
  const merged=[...Array.from({length:20},(_,i)=>+(i<12)),1,0,0,0,0];
  near(merged.reduce((total,v)=>total+v,0)/merged.length,Number(answer('probability-calibration',1,0)));
});

function reachable(edges,from) {
  const seen=new Set([from]),stack=[from];
  while (stack.length) {
    const v=stack.pop();
    for (const [a,b] of edges) {
      const next=a===v?b:b===v?a:-1;
      if(next>=0&&!seen.has(next)){seen.add(next);stack.push(next);}
    }
  }
  return [...seen].sort((a,b)=>a-b).join('');
}

test('Kruskal 固定场景均给出穷举最低费用，逐帧独立且成环不加边',()=>{
  for (const [scenario] of kruskalForestDefinition.select[2]) {
    const final=kruskalForest({scenario},100);
    const queue=final.queue;
    const connected=Array.from({length:5},(_,i)=>reachable(queue,i));
    const weights=[];
    for(let mask=0;mask<2**queue.length;mask++){
      const candidates=queue.filter((_,i)=>mask&(1<<i));
      if(candidates.length!==5-new Set(connected).size) continue;
      if (connected.every((group,i)=>group===reachable(candidates,i))) {
        weights.push(candidates.reduce((sum,edge)=>sum+edge[2],0));
      }
    }
    assert.equal(final.weight,Math.min(...weights),scenario);
    assert.equal(final.selectedCount+final.components,5);
    assert.equal(final.selected.length+final.skipped.length,queue.length);
    for (let s=0;s<=final.totalSteps;s++){
      const model=kruskalForest({scenario},s);
      assert.equal(model.selectedCount+model.components,5);
      assert.equal(model.weight,model.selected.reduce((sum,edge)=>sum+edge[2],0));
    }
  }
  const params={scenario:'standard'};
  assert.equal(kruskalForest(params,7).phase,'candidate');
  assert.deepEqual(kruskalForest(params,8).representatives,['A','A']);
  assert.equal(kruskalForest(params,9).phase,'skip');
  assert.equal(kruskalForest(params,9).weight,3);
  assert.equal(kruskalForest({scenario:'disconnected'},100).components,2);
  kruskalForest(params,0).queue[0][2]=400;
  assert.equal(kruskalForest(params,100).weight,13);
});

test('逐笔递推与精确中心差一致，保留大基准消去的负值及空状态',()=>{
  const options=onlineVarianceDefinition.select[2];
  for (const [baseline] of options) {
    const all=onlineVariance({baseline,count:12},99);
    for(let s=0;s<=12;s++){
      const state=onlineVariance({baseline,count:12},s);
      assert.deepEqual(state.history,all.history.slice(0,s));
      if (s<2) {
        assert.equal(state.stable,null);
        assert.equal(state.direct,null);
      } else {
        const pivot=s*state.history.reduce((sum,p)=>sum+p.centered**2,0)-state.history.reduce((sum,p)=>sum+p.centered,0)**2;
        near(state.stable,pivot/(s*(s-1)));
      }
    }
  }
  assert.equal(onlineVariance({baseline:'zero',count:4},100).step,4);
  near(onlineVariance({baseline:'zero'},3).stable,4/3);
  assert.equal(onlineVariance({baseline:'billion'},3).direct,0);
  assert.ok(onlineVariance({baseline:'billion'},11).direct<0);
  assert.equal(onlineVariance({baseline:'zero'},3).stable,onlineVariance({baseline:'billion'},3).stable);
});

test('四种条件图均从计算状态渲染真实读数',()=>{
  for (const [scenario] of kruskalForestDefinition.select[2]) {
    for(const frame of [0,1,2,3,12,100]) {
      const m=kruskalForest({scenario},frame);
      const svg=kruskalForestVisual({},m);
      assert.match(svg,/role="img"/);
      assert.match(svg,/bench-kruskalForest\.jpg/);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
    }
  }
  for (const [baseline] of onlineVarianceDefinition.select[2]) {
    for(const frame of [0,1,2,3,4,12]) {
      const m=onlineVariance({baseline},frame);
      const svg=onlineVarianceVisual({},m);
      assert.match(svg,/role="img"/);
      assert.match(svg,/bench-onlineVariance\.jpg/);
      assert.doesNotMatch(svg,/undefined|NaN|Infinity/);
    }
  }
});
