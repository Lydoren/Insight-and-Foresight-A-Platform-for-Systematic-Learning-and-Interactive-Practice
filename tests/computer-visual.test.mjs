import test from 'node:test';
import assert from 'node:assert/strict';
import { labDefinitions } from '../src/labs/index.js';
import { knowledge } from '../src/content/index.js';
import { computerCurriculumCourseIds, computerKnowledgeIds, computerLabIds } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments, computerVisualTopics, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { cacheAddress, textBytes, toHex } from '../src/labs/computer-observation-models.js';
import { traversalScenarios, weightedTraversalScenario } from '../src/labs/traversal-comparison.js';
import { traversalComparison } from '../src/components/traversal-comparison.js';

test('UTF-8 timeline writes one Unicode scalar per frame and preserves original bytes',()=>{
  assert.deepEqual(textBytes({},0).bytes,[]);
  assert.equal(textBytes({},0).currentWidth,null);
  assert.deepEqual(textBytes({},1).bytes,[0x41]);
  assert.deepEqual(textBytes({},2).bytes,[0x41,0xe6,0xb1,0x89]);
  const result=textBytes({},3);
  assert.deepEqual(result.bytes,[0x41,0xe6,0xb1,0x89,0xf0,0x9f,0x98,0x80]);
  assert.deepEqual(result.groups.map(group=>[group.start,group.bytes.length]),[[0,1],[1,3],[4,4]]);
  assert.equal(toHex(result.active.codePoint,4),'1F600');
  assert.equal(result.roundTrip,true);
});

test('composed and combining forms keep distinct byte streams despite similar glyphs',()=>{
  const accent=textBytes({sample:'accent'},99);
  assert.equal(accent.totalSteps,3);
  assert.deepEqual(accent.groups.map(group=>group.codePoint),[0xe9,0x65,0x301]);
  assert.deepEqual(accent.bytes,[0xc3,0xa9,0x65,0xcc,0x81]);
  assert.equal(accent.checks[0].pass,true);
  assert.deepEqual(textBytes({sample:'unknown'},-1).bytes,[]);
  assert.equal(textBytes({sample:'ascii'},99).byteCount,7);
});

test('direct-mapped cache shows empty, fill, hit, and replacement without exposing future steps',()=>{
  const cold=cacheAddress({},-1);
  assert.deepEqual(cold.rows,[null,null,null,null]);
  assert.equal(cold.hitRate,null);
  assert.deepEqual(cacheAddress({},2).history.map(item=>item.outcome),['fill','hit']);
  assert.deepEqual(cacheAddress({},5).active,{address:4,tag:0,row:1,offset:0,start:4,hit:false,outcome:'fill'});
  const conflicting=cacheAddress({workload:'stride',lineBytes:4},8);
  assert.deepEqual(conflicting.history.map(item=>item.tag),[0,1,0,1,0,1,0,1]);
  assert.deepEqual(conflicting.history.map(item=>item.outcome),['fill',...Array(7).fill('replace')]);
  assert.equal(conflicting.hits,0);
  assert.equal(conflicting.misses,8);
  assert.equal(conflicting.hitRate,0);
  const wider=cacheAddress({workload:'stride',lineBytes:8},8);
  assert.deepEqual(wider.rows,[{tag:0,start:0},null,{tag:0,start:16},null]);
  assert.equal(wider.hits,6);
  assert.equal(wider.hitRate,.75);
});

test('cache index and offset reconstruct the original address for all selectable settings',()=>{
  for(const lineBytes of [2,4,8]) for(const workload of ['sequential','reuse','stride']) {
    const result=cacheAddress({lineBytes,workload},12);
    for(const {address,row,offset,tag} of result.history) {
      assert.equal(address, (tag*4+row)*lineBytes+offset);
      assert.ok(offset<lineBytes&&row<4);
    }
    assert.equal(result.checks[0].pass,true);
    assert.equal(result.misses+result.hits,result.totalSteps);
  }
});

test('computing showcase exposes only computing and selected related workspaces with proof-linked routes',()=>{
  const demos=availableComputerExperiments();
  assert.equal(new Set(demos.map(item=>item.id)).size,demos.length);
  assert.deepEqual(new Set(demos.map(item=>item.id)),new Set([...computerLabIds,'spatial-computing','usability-lab']));
  assert.deepEqual(demos.filter(item=>labDefinitions[item.id]?.subject==='cs').map(item=>item.id).sort(),
    Object.keys(labDefinitions).filter(id=>labDefinitions[id].subject==='cs').sort());
  assert.ok(!demos.some(item=>['pendulum','pistonProcesses','filmInterference'].includes(item.id)));
  assert.equal(demos.find(item=>item.id==='priorShift')?.topic,'build');
  const nodeIds=new Set(knowledge.map(item=>item.id));
  const topics=new Set(computerVisualTopics.map(item=>item.id));
  for(const demo of demos) {
    assert.ok(topics.has(demo.topic));
    assert.ok(nodeIds.has(demo.concept),demo.id);
    assert.ok(computerKnowledgeIds.has(demo.concept),demo.id);
    assert.equal(demo.observation,computerLabIds.has(demo.id)
      ? '#/experiments/'+demo.id+'/from/'+demo.concept : '#/'+demo.id);
    assert.ok(demo.chapter.startsWith('#/learn/'));
    const courseId=demo.chapter.split('/')[2];
    assert.ok(computerCurriculumCourseIds.has(courseId),demo.id);
    assert.equal(demo.practice,'#/practice/concept/'+demo.concept);
  }
});

test('catalog searches topic names, descriptions and chapter links while applying the selected filter',()=>{
  const demos=availableComputerExperiments();
  assert.ok(filterComputerExperiments(demos,'algorithm','二分').some(item=>item.id==='binary'));
  assert.ok(filterComputerExperiments(demos,'math','变换 图形学').some(item=>item.id==='matrix'));
  assert.equal(filterComputerExperiments(demos,'math','pendulum').length,0);
  assert.deepEqual(filterComputerExperiments(demos,'all','   '),demos);
  assert.deepEqual(filterComputerExperiments(demos,'start','ＵＴＦ−８').map(item=>item.id),['textBytes']);
  assert.ok(filterComputerExperiments(demos,'algorithm','BFS 图搜索').some(item=>item.id==='bfs'));
  assert.ok(filterComputerExperiments(demos,'build','SQL EXPLAIN').some(item=>item.id==='queryPlan'));
  assert.ok(filterComputerExperiments(demos,'math','taylor').some(item=>item.id==='taylor'));
  assert.deepEqual(filterComputerExperiments(demos,'build','3D 正交').map(item=>item.id),['spatial-computing']);
});

test('算法目录可用优先队列、二叉堆和下沉查找稳定派单实验', () => {
  const demos = availableComputerExperiments();
  const dispatch = demos.find(item => item.id === 'priorityQueue');
  assert.equal(dispatch.topic, 'algorithm');
  assert.equal(dispatch.chapter, '#/learn/cs-trees/cs-trees-5');
  assert.equal(dispatch.observation, '#/experiments/priorityQueue/from/n-cs-trees-5');
  assert.equal(dispatch.practice, '#/practice/concept/n-cs-trees-5');
  for (const query of ['优先队列', '二叉堆', '下沉', 'priority queue', 'binary heap']) {
    assert.ok(filterComputerExperiments(demos, 'algorithm', query).some(item => item.id === 'priorityQueue'), query);
  }
  assert.ok(!filterComputerExperiments(demos, 'systems', '二叉堆').some(item => item.id === 'priorityQueue'));
  assert.ok(filterComputerExperiments(demos, 'algorithm', '最小堆').some(item => item.id === 'heap'));
});

test('synchronized graph search shows the next candidate, edge crossed, and checked target paths',()=>{
  const [shorter,tie,unreachable]=traversalScenarios;
  assert.deepEqual(shorter.breadth.at(-1).path,['A','C','F']);
  assert.deepEqual(shorter.depth.at(-1).path,['A','B','D','E','C','F']);
  assert.deepEqual(tie.breadth.at(-1).path,['A','B','D','F']);
  assert.deepEqual(tie.depth.at(-1).path,tie.breadth.at(-1).path);
  assert.ok(tie.depth.length<tie.breadth.length);
  for(const frames of [unreachable.breadth,unreachable.depth]) {
    assert.equal(frames.at(-1).done,true);
    assert.deepEqual(frames.at(-1).path,[]);
    assert.ok(!frames.at(-1).visited.includes('F'));
  }
  for(const scenario of traversalScenarios) for(const frames of [scenario.breadth,scenario.depth]) {
    for(let index=1;index<frames.length;index++) {
      const frame=frames[index];
      assert.equal(frame.current,frames[index-1].pending[0]);
      assert.equal(frame.visited.length,index);
      assert.equal(new Set(frame.pending).size,frame.pending.length);
      assert.ok(frame.pending.every(node=>!frame.visited.includes(node)));
      if(frame.via) assert.ok(scenario.edges.includes([frame.current,frame.via].sort().join('')));
      assert.equal(frame.done,index===frames.length-1);
    }
  }
});

test('the paired graph activity uses one map and offers both traversal and weighted cases',()=>{
  const markup=traversalComparison(availableComputerExperiments());
  assert.match(markup,/图搜索对照台/);
  assert.match(markup,/href="#\/experiments\/bfs\/from\//);
  assert.match(markup,/href="#\/experiments\/dfs\/from\//);
  assert.match(markup,/data-traversal-panel="breadth"/);
  assert.match(markup,/data-traversal-panel="depth"/);
  assert.equal([...markup.matchAll(/class="cv-traversal-graph"/g)].length,1);
  for(const scenario of traversalScenarios) assert.ok(markup.includes('value="'+scenario.id+'"'));
  assert.match(markup,/value="weighted"/);
  assert.match(markup,/data-traversal-weight type="range" min="0" max="9"/);
  assert.ok(markup.indexOf('用这张图写代码') < markup.indexOf('data-traversal-graph'));
  assert.match(markup,/#\/code\/graph-route-bfs\/trace\/shorter-0/);
  assert.match(markup,/#\/code\/graph-route-traversal\/trace\/shorter-0/);
});

test('an adjustable edge separates fewest edges from minimum cost, including ties and zero weight',()=>{
  const pathCost = (path,scene)=>path.slice(1).reduce((sum,next,index)=>
    sum+scene.weights[[path[index],next].sort().join('')],0);
  for(let weight=0;weight<=9;weight++) {
    const scene=weightedTraversalScenario(weight);
    assert.equal(scene.weights.AB,weight);
    assert.deepEqual(scene.breadth.at(-1).path,['A','B','E']);
    assert.equal(pathCost(scene.breadth.at(-1).path,scene),weight+6);
    assert.equal(pathCost(scene.weighted.at(-1).path,scene),Math.min(weight+6,7));
    assert.equal(scene.correct,weight===0?0:weight===1?2:1);
    assert.match(scene.input.input,new RegExp('A-B:'+weight));
    for(const frame of scene.weighted) {
      assert.ok(frame.pending.every(node=>!frame.visited.includes(node)));
      for(const [index,node] of frame.pending.entries()) {
        if(index>0) assert.ok(frame.distances[frame.pending[index-1]]<=frame.distances[node]);
      }
    }
  }
  assert.equal(weightedTraversalScenario(NaN).weights.AB,9);
  assert.equal(weightedTraversalScenario(-4).weights.AB,0);
});
