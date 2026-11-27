import test from 'node:test';
import assert from 'node:assert/strict';
import { knowledge, edges, courses, questions } from '../src/content/index.js';
import { buildPathway } from '../src/tools/pathway.js';

test('共有先修只列一次，完成的章节有错题时优先复核', () => {
  const index = new Map([['a',[]],['b',['a']],['c',['a']],['d',['b','c']]].map(([id,prerequisites]) =>
    [id,{id,prerequisites,courseId:'c',chapterId:id}]));
  const done = new Set(['c/a','c/b','c/c','c/d']);
  const plan = buildPathway(index,'d',done,new Set(['b']));
  assert.deepEqual(plan.steps.map(s=>s.node.id), ['a','b','c','d']);
  assert.deepEqual(plan.steps[0].requiredBy,['b','c']);
  assert.equal(plan.next.node.id,'b');
  assert.equal(plan.finished,3);
  assert.equal(buildPathway(index,'d',done).next,null);
  assert.throws(()=>buildPathway(index,'missing'));
  index.get('a').prerequisites=['d'];
  assert.throws(()=>buildPathway(index,'d'),/循环/);
});

test('全量章节、节点与先修视图相符，每条目标路径均可拓扑排序', () => {
  const index = new Map(knowledge.map(n=>[n.id,n]));
  const chapters = new Set(courses.flatMap(c=>c.chapters.map(h=>c.id+'/'+h.id)));
  const covered = new Set(knowledge.map(n=>n.courseId+'/'+n.chapterId));
  assert.deepEqual(covered,chapters);
  const linked = new Set(edges.filter(e=>e.type==='前置').map(e=>e.from+'/'+e.to));
  assert.deepEqual(new Set(knowledge.flatMap(n=>n.prerequisites.map(p=>p+'/'+n.id))),linked);
  assert.ok(questions.every(q=>index.has(q.concept)));
  for(const goal of knowledge) {
    const {steps}=buildPathway(index,goal.id);
    const emitted=new Set();
    for(const {node} of steps) {
      assert.ok(node.prerequisites.every(id=>emitted.has(id)),node.label);
      emitted.add(node.id);
    }
    assert.equal(steps.at(-1).node.id,goal.id);
  }
});
