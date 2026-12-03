import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,knowledge,questions} from '../src/content/index.js';
import {matchKnowledgeNodes} from '../src/tools/knowledge-search.js';
import {buildSearchIndex,searchIndex} from '../src/tools/search-index.js';
import {units as stats} from '../src/content/core-gap-data.js';
import {units as auth} from '../src/content/message-authentication.js';

test('所有深入单元都有章节锚点、图谱入口、直接搜索结果与独立练习',()=>{
  const topics=courses.flatMap(c=>c.chapters.flatMap(ch=>(ch.topics||[]).map(unit=>({c,ch,unit}))));
  const entries=buildSearchIndex({courses,knowledge,questions,projects:[],labs:{}});
  assert.equal(topics.length,96);
  assert.equal(new Set(topics.map(x=>x.unit.id)).size,topics.length);
  for (const {c,ch,unit} of topics) {
    const list=matchKnowledgeNodes(knowledge,courses,{query:unit.title});
    assert.ok(list.find(n=>n.chapterId===ch.id)?.topics.some(t=>t.id===unit.id));
    assert.ok(searchIndex(entries,unit.title).some(item=>item.href==='#/learn/'+c.id+'/'+ch.id+'/'+unit.id));
    const linked=questions.filter(q=>q.id.startsWith('q-'+unit.id+'-'));
    assert.equal(linked.length,3);
    assert.ok(linked.every(q=>q.concept===ch.concepts[0]&&q.explanation&&q.choices[q.answer]));
  }
});
test('统计推导按完整配对、列联表边际、随机分配和组内组间平方和独立复算',()=>{
  const [paired,table,permutation,anova]=stats;
  const ans=(u,i)=>u.questions[i].choices[u.questions[i].answer];
  const d=[1,2,3,4,5], mean=d.reduce((s,x)=>s+x)/d.length;
  const se=Math.sqrt(d.reduce((s,x)=>s+(x-mean)**2,0)/4/5);
  assert.ok(Math.abs(Number(ans(paired,0))-se)<.001);
  assert.equal(40*30/120,Number(ans(table,0)));
  const x=[1,2,3,4,5,6],diff=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<5;j++)for(let k=j+1;k<6;k++){
    const s=x[i]+x[j]+x[k];
    diff.push(Math.abs(s/3-(21-s)/3));
  }
  assert.equal(diff.length,Number(ans(permutation,0)));
  assert.equal(diff.filter(v=>v>=3).length/diff.length,Number(ans(permutation,1)));
  const rows=[[1,2,3],[3,4,5],[5,6,7]], means=rows.map(row=>row.reduce((s,x)=>s+x)/row.length);
  const between=means.reduce((s,m)=>s+3*(m-4)**2,0);
  const within=rows.flatMap((row,i)=>row.map(x=>(x-means[i])**2)).reduce((s,x)=>s+x);
  assert.equal((between/2)/(within/6),Number(ans(anova,1)));
  assert.equal(auth[0].questions.length,3);
});
