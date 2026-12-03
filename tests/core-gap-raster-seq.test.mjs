import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, questions } from '../src/content/index.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

const chapterIds = [
  'cs-graphics-triangle-rasterization','cs-graphics-depth-and-color','cs-ai-foundations-heuristic-search','cs-sequences-2',
  'data-experiment-design-decision-rules','data-survey-estimation-cluster-design',
  'data-seasonal-forecasting-smooth-or-difference','data-prediction-intervals-coverage-and-width',
];
const chapters=Object.fromEntries(courses.flatMap(course=>course.chapters.map(chapter=>[chapter.id,{course,chapter}])));
const answer=(id,i)=>{
  const question=chapters[id].chapter.topics.at(-1).questions[i];
  return question.choices[question.answer];
};

test('计算机和数据科学的八个深入单元都可搜索、定位并进入先修',()=>{
  const index=buildSearchIndex({courses,knowledge,questions,projects:[],labs:{}});
  for (const id of chapterIds) {
    const {chapter,course}=chapters[id];
    const unit=chapter.topics.at(-1);
    assert.equal(unit.readingBefore.length,2);
    for(const record of unit.readingBefore){
      const [, , routeCourse, routeChapter,subUnit]=record.href.split('/');
      const anchor=chapters[routeChapter];
      assert.ok(anchor?.course.id===routeCourse);
      if(subUnit) assert.ok(anchor.chapter.topics.some(item=>item.id===subUnit));
    }
    const node=knowledge.find(item=>item.id===chapter.concepts[0]);
    assert.ok(node.topics.some(item=>item.id===unit.id));
    assert.ok(searchIndex(index,unit.title).some(item=>item.href===`#/learn/${course.id}/${id}/${unit.id}`));
    const linked=questions.filter(item=>item.id.startsWith('q-'+unit.id+'-'));
    assert.equal(linked.length,3);
    assert.ok(linked.every(item=>item.concept===node.id));
    assert.ok(unit.body.length>=4 && unit.steps.length>=5);
  }
});

test('矩形对角线独立枚举满足唯一归属，透视坐标通过射线权重复算',()=>{
  const id=chapterIds[0], perspective=chapterIds[1];
  const point=[2.5,3.5];
  assert.equal(Number(answer(id,0)),4*(point[1]-1));
  const grid=Array.from({length:4},(_,x)=>Array.from({length:4},(_,y)=>[x+1.5,y+1.5])).flat();
  assert.equal(Number(answer(id,2)),grid.filter(([x,y])=>x+y===6).length);
  assert.equal(answer(id,1),'只纳入其中一片');
  const corrected=[.25,.25,.5].map((weight,i)=>weight/[1,1,2][i]);
  const normalized=corrected.map(weight=>weight/corrected.reduce((sum,x)=>sum+x,0));
  assert.ok(Math.abs(normalized[1]+normalized[2]-2/3)<1e-12);
  assert.equal(answer(perspective,0),'2/3');
  assert.equal(answer(perspective,1),'两者相同');
  assert.equal(Number(answer(perspective,2)),8);
});

test('最短路独立穷举，摊还写入独立按容量计数',()=>{
  const id=chapterIds[2], arrays=chapterIds[3];
  const paths=[[3,3],[1,1,3]].map(parts=>parts.reduce((sum,cost)=>sum+cost,0));
  assert.equal(Number(answer(id,1)),Math.min(...paths));
  assert.equal(answer(id,0),'4>1+0');
  assert.equal(answer(id,2),'按已知路径代价 g 最小优先');
  let capacity=1,copies=0;
  for(let length=0;length<9;length++){
    if(length===capacity){copies+=capacity;capacity*=2;}
    if(length===4) assert.equal(Number(answer(arrays,1)),length+1+copies);
  }
  assert.equal(Number(answer(arrays,0)),copies);
  assert.match(answer(arrays,2),/总成本有线性上界/);
});

test('两次查看的重叠误报和整群问卷方差独立验算',()=>{
  const id=chapterIds[4], group=chapterIds[5];
  const counts=new Array(4).fill(0);
  for(let sequence=0;sequence<256;sequence++){
    const text=sequence.toString(2).padStart(8,'0');
    const a=text.slice(0,4)==='1111';
    const b=text.replaceAll('0','').length>=7;
    if(a)counts[0]++;
    if(b)counts[1]++;
    if(a&&b)counts[2]++;
    if(a||b)counts[3]++;
  }
  assert.deepEqual(counts,[16,9,5,20]);
  assert.equal(Number(answer(id,0)),counts[2]);
  assert.equal(Number(answer(id,1)),counts[3]);
  assert.match(answer(id,2),/无可达边界/);
  const variance=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>i===j?1:.2))
    .flat().reduce((sum,value)=>sum+value,0);
  const effect=variance/5;
  assert.equal(Number(answer(group,0)),+effect.toFixed(1));
  assert.equal(Number(answer(group,1)),+(100/effect).toFixed(1));
  assert.equal(answer(group,2),'√1.8');
});

test('残差时序和同时覆盖率通过独立配对复算',()=>{
  const [serial,band]=chapterIds.slice(6);
  const series=[1,-1,1,-1];
  const fixed=series.reduce((sum,value)=>sum+value*value,0);
  const rho=lag=>series.slice(lag).reduce((sum,value,i)=>sum+value*series[i],0)/fixed;
  assert.equal(rho(1),-.75);
  assert.equal(rho(2),.5);
  assert.equal(answer(serial,0),'−3/4');
  assert.equal(answer(serial,1),'1/2');
  assert.match(answer(serial,2),/未定义/);
  const maxima=[[1,5],[2,3],[4,1],[3,2]].map(row=>Math.max(...row)).sort((a,b)=>a-b);
  assert.equal(answer(band,0),'('+maxima.join(',')+')');
  assert.ok(Math.ceil((maxima.length+1)*.9)>maxima.length);
  assert.match(answer(band,1),/没有排到所需秩/);
  const both=Array.from({length:10},(_,i)=>i).filter(i=>![0,1,2].includes(i)).length;
  assert.equal(answer(band,2),(100*both/10)+'%');
});
