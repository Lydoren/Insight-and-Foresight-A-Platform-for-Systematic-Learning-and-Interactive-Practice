import test from 'node:test';
import assert from 'node:assert/strict';
import { algorithmTraces,firstStableTie,knapsackCell,readTraceInput,readTraceLink,traceLink,traceModes } from '../src/tools/algorithm-workbench.js';
import { courses,questions,knowledge } from '../src/content/index.js';
import { buildSearchIndex,searchIndex } from '../src/tools/search-index.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerGraphNodes, computerGraphEdges } from '../src/content/computer-roadmap.js';

const run=(mode,input,extra)=>algorithmTraces(mode,readTraceInput(mode,input,extra));
const end=pair=>pair.map(frames=>frames.at(-1));

test('线性与左边界二分遍历所有小有序样本，保持首位、负数、缺失及候选边界',()=>{
  for(let mask=0;mask<81;mask++){
    const values=Array.from({length:4},(_,i)=>Math.floor(mask/(3**i))%3-1).sort((a,b)=>a-b);
    for(const wanted of [-2,-1,0,1,2]){
      const position=values.indexOf(wanted),expected=position<0?'未找到':'下标 '+position;
      const pair=run('search',values.join(','),String(wanted));
      assert.deepEqual(end(pair).map(f=>f.result),[expected,expected]);
      assert.ok(pair[1].every(f=>f.low<=f.high&&f.high<=values.length));
    }
  }
  assert.throws(()=>readTraceInput('search','2,1','1'),/非递减/);
  assert.throws(()=>readTraceInput('sort','1,,2'),/分隔符/);
});

test('查找区间收拢时，空数组未命中且无需读取元素',()=>{
  const input=readTraceInput('search','','-5');
  assert.deepEqual(input,{values:[],target:-5,input:'',extra:'-5'});
  const pair=algorithmTraces('search',input);
  assert.ok(pair.every(frames=>frames.every(frame=>frame.low===0&&frame.high===0)));
  assert.deepEqual(end(pair).map(frame=>[frame.result,frame.counts[0][1]]),[['未找到',0],['未找到',0]]);
  const route=traceLink('search',input,1);
  assert.deepEqual(readTraceLink('search',route.split('/').at(-1)),{input,step:1});
  assert.throws(()=>readTraceInput('sort',''),/至少需要一个/u);
});

test('两种排序按原序处理等值元素，历史帧不被后续写回改变',()=>{
  for(let mask=0;mask<81;mask++){
    const values=Array.from({length:4},(_,i)=>Math.floor(mask/(3**i))%3);
    const expected=values.map((value,index)=>({value,index})).sort((a,b)=>a.value-b.value||a.index-b.index);
    for(const frames of run('sort',values.join(','))) {
      assert.deepEqual(frames.at(-1).values,expected);
      assert.deepEqual(frames[0].values.map(x=>x.value),values);
      assert.ok(frames.every(frame=>new Set(frame.values.map(x=>x.index)).size===values.length));
    }
  }
});

test('稳定性预测跟随自定义重复项，比较的是条目的原位置',()=>{
  const input=readTraceInput('sort','7, -2, 7, -2, 7');
  const tie=firstStableTie(input.values);
  assert.deepEqual(tie,{value:7,first:0,second:2});
  for(const frames of algorithmTraces('sort',input)) {
    assert.deepEqual(frames.at(-1).values.filter(item=>item.value===tie.value).map(item=>item.index),[0,2,4]);
  }
  assert.equal(firstStableTie([5,2,1]),null);
});

test('图上最少边与最少费用可得不同路径，零权与不可达边界有效',()=>{
  const pair=end(run('path',traceModes.path.example[0]));
  assert.deepEqual(pair[0].path,['A','B','E']);
  assert.match(pair[0].result,/权重 15/);
  assert.deepEqual(pair[1].path,['A','C','D','E']);
  assert.match(pair[1].result,/权重 7/);
  assert.match(end(run('path','A-E:0'))[1].result,/权重 0/);
  assert.deepEqual(end(run('path','A-B:3,C-E:1')).map(f=>f.result),['目标不可达','目标不可达']);
  assert.throws(()=>readTraceInput('path','A-E:3, E-A:1'),/只填写一次/);
});

test('带权图的逐边帧保留计算前的值，并用当前距离排列候选',()=>{
  const [breadth,weighted]=run('path','A-B:9,A-C:1,C-B:2,B-E:3,C-E:20');
  const frame=weighted.find(step=>step.active==='C'&&step.edgeCheck?.next==='B');
  assert.deepEqual(frame.edgeCheck,{
    next:'B',base:1,stepCost:2,candidate:3,oldDistance:9,improved:true,
  });
  assert.equal(frame.distances.B,3);
  assert.deepEqual(frame.frontier,['B']);
  const finish=weighted.find(step=>step.active==='B'&&step.edgeCheck?.next==='E');
  assert.equal(finish.edgeCheck.oldDistance,21);
  assert.equal(finish.edgeCheck.candidate,6);
  assert.equal(weighted.at(-1).distances.E,6);
  const breadthFirst=breadth.find(step=>step.edgeCheck?.next==='B');
  assert.equal(breadthFirst.edgeCheck.stepCost,1);
  assert.equal(breadth.at(-1).distances.E,2);

  const ordered=weighted.find(step=>step.active==='A'&&step.frontier.length===2);
  assert.deepEqual(ordered.frontier,['C','B']);
  for(const step of [...breadth,...weighted]) {
    const check=step.edgeCheck;
    if(!check)continue;
    assert.equal(step.distances[check.next],check.improved?check.candidate:check.oldDistance);
  }
});

test('背包两种过程与小规模独立组合运算一致，零容量不重复选取同一件',()=>{
  for(let cap=0;cap<=12;cap++){
    const [a,b]=end(run('knapsack','2:3, 3:4, 4:6, 5:7',String(cap)));
    const pairs=[[0,0],[2,3],[3,4],[4,6],[5,7],[5,7],[6,9],[7,10],[7,10],[8,11],[9,13],[9,13],[10,14],[11,16],[12,17],[14,20]];
    const best=Math.max(...pairs.filter(([weight])=>weight<=cap).map(([,value])=>value));
    assert.equal(a.best,best);assert.equal(b.best,best);
    assert.equal(new Set(b.bestIndexes).size,b.bestIndexes.length);
  }
});

test('容量格解释使用上一行，涵盖放不下、等值与选择此件的情况',()=>{
  const input=readTraceInput('knapsack','2:3, 2:3, 1:2','4');
  const frames=algorithmTraces('knapsack',input)[1];
  assert.deepEqual(knapsackCell(frames[1].row,input.items[1],1),{remaining:-1,keep:0,take:null,choice:'keep'});
  assert.deepEqual(knapsackCell(frames[1].row,input.items[1],2),{remaining:0,keep:3,take:3,choice:'tie'});
  assert.deepEqual(knapsackCell(frames[1].row,input.items[1],4),{remaining:2,keep:3,take:6,choice:'take'});
  for(const frame of frames.filter(frame=>frame.previous)) for(let capacity=0;capacity<=input.capacity;capacity++) {
    const cell=knapsackCell(frame.previous,input.items[frame.index],capacity);
    assert.equal(frame.row[capacity],Math.max(cell.keep,cell.take??-Infinity));
  }
  const link=traceLink('knapsack',input,2,1);
  assert.deepEqual(readTraceLink('knapsack',link.split('/').at(-1)),{input,step:2,inspectedCapacity:1});
  const invalid=encodeURIComponent(JSON.stringify([input.input,input.extra,2,6]));
  assert.equal(readTraceLink('knapsack',invalid),null);
});

test('关键帧链接精确恢复规范化输入，搜索直达四种实验，课程相互可达',()=>{
  const index=buildSearchIndex({courses,questions,knowledge,projects:[],labs:{},traceModes});
  for(const [id,item] of Object.entries(traceModes)){
    const input=readTraceInput(id,...item.example);
    const route=traceLink(id,input,2);
    assert.deepEqual(readTraceLink(id,route.split('/').at(-1)),{input,step:2});
    assert.ok(searchIndex(index,item.title,'traces').some(entry=>entry.href==='#/algorithm-workbench/'+id));
    assert.ok(courses.find(c=>c.id===item.course)?.chapters.some(h=>h.id===item.chapter));
    assert.ok((item.companionChapters || []).every(chapterId => courses.some(course => course.chapters.some(chapter => chapter.id === chapterId))));
  }
  assert.equal(readTraceLink('search','%u003c'),null);
  assert.equal(readTraceLink('search',encodeURIComponent(JSON.stringify(['2,1','1',1]))),null);
});

test('算法策略的六章先修、背包实验和解题入口相互贯通', () => {
  const course = courses.find(entry => entry.id === traceModes.knapsack.course);
  assert.deepEqual(course.chapters.map(chapter => chapter.id), [
    'enumeration-baseline', 'divide-and-merge', 'greedy-exchange', 'knapsack-table', 'rolling-capacity', 'verify-and-report',
  ].map(slug => course.id + '-' + slug));
  for (const [index, chapter] of course.chapters.entries()) {
    const node = computerGraphNodes.find(entry => entry.chapterId === chapter.id);
    assert.ok(node);
    if (index) assert.ok(node.prerequisites.includes(course.chapters[index - 1].concepts[0]));
    assert.equal(questions.filter(entry => entry.chapterId === chapter.id).length, 2);
  }
  assert.ok(computerGraphEdges.some(edge => edge.from === 'n-cs-algorithm-design-rolling-capacity'
    && edge.to === 'n-cs-complexity-polynomial-in-bits' && edge.type === '应用'));
  const table = course.chapters.find(entry => entry.id === traceModes.knapsack.chapter);
  assert.equal(table.simulation, 'knapsack');
  const review = chapterActionLinks(course, course.chapters[4], { scope: 'computer' });
  assert.deepEqual(review.labs.map(entry => entry.id), ['knapsack']);
  assert.deepEqual(review.code.map(entry => entry.id), ['knapsack-capacity-limit']);
});

test('限重编码题用独立子集验算，能定位正序更新重复选择的反例', () => {
  const exercise = codingExercises.find(entry => entry.id === 'knapsack-capacity-limit');
  for (const { input: { items, capacity }, expected, label } of exercise.cases) {
    const subsets = items.reduce((all, item) => [
      ...all, ...all.map(([weight, value]) => [weight + item.weight, value + item.value]),
    ], [[0,0]]);
    assert.equal(Math.max(...subsets.filter(([weight]) => weight <= capacity).map(([, value]) => value)), expected, label);
  }
  const sample = exercise.cases.find(entry => entry.label === '一件工具只能选一次');
  const { weight, value } = sample.input.items[0];
  const row = Array(sample.input.capacity + 1).fill(0);
  for (let c = weight; c < row.length; c++) row[c] = Math.max(row[c], row[c - weight] + value);
  assert.equal(row.at(-1), 10);
  assert.equal(sample.expected, 5);
});
