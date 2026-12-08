import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,knowledge,questions,edges} from '../src/content/index.js';
import {learningSystems,courseDependencies,coursePosition} from '../src/content/course-system.js';
import {coursePaths,stageCourseIds} from '../src/content/course-paths.js';
import * as base from '../src/content/base.js';
import * as physics from '../src/content/physics.js';
import * as data from '../src/content/data.js';
import {expandCurriculum} from '../src/content/curriculum-extension.js';

test('四体系各四个明确阶段覆盖全部课程一次，建议前置始终位于课程之前',()=>{
  const visited=[];
  for(const [subject,system] of Object.entries(learningSystems)){
    assert.equal(system.stages.length,4);assert.ok(system.entry.length>=2);assert.ok(system.outcome.length>20);
    assert.deepEqual(coursePaths[subject].stages.map(stageCourseIds),system.stages.map(stage=>stage.courseIds));
    const ids=system.stages.flatMap(stage=>stage.courseIds);assert.equal(ids.length,({ math: 36, cs: 56, physics: 33, data: 35 })[subject]);
    for(const id of ids){
      const course=courses.find(c=>c.id===id);assert.equal(course?.subject,subject);visited.push(id);
      assert.ok(course.summary.length>20);assert.ok(course.outcome.length>10);
      for(const before of courseDependencies[id])assert.ok(ids.indexOf(before)>=0&&ids.indexOf(before)<ids.indexOf(id),id+'先修顺序错误');
      assert.ok(coursePosition(id).stage.courseIds.includes(id));
    }
  }
  assert.equal(new Set(visited).size,courses.length);assert.equal(coursePosition('missing'),null);
});

test('同科课程之间的知识先修沿推荐顺序前进', () => {
  const order = new Map(courses.map((course, index) => [course.id, index]));
  const nodes = new Map(knowledge.map(node => [node.id, node]));
  for (const edge of edges.filter(edge => edge.type === '前置')) {
    const from = nodes.get(edge.from), to = nodes.get(edge.to);
    if (from.subject !== to.subject || from.courseId === to.courseId) continue;
    assert.ok(order.get(from.courseId) < order.get(to.courseId), edge.from + ' → ' + edge.to);
  }
});

test('每门课的后续章节都能回到本课前面学过的概念', () => {
  const sourcesByTarget = new Map();
  for (const edge of edges) {
    const sources = sourcesByTarget.get(edge.to) || [];
    sources.push(edge.from);
    sourcesByTarget.set(edge.to, sources);
  }
  for (const course of courses) {
    const prior = new Set();
    for (const [index, chapter] of course.chapters.entries()) {
      const id = chapter.concepts[0];
      if (index !== 0) assert.ok(sourcesByTarget.get(id)?.some(source => prior.has(source)), chapter.id);
      prior.add(id);
    }
  }
});

test('原32门160章节及知识ID保持可达，新章有先修说明且跨阶段先修引用可达',()=>{
  const series=[base,physics,data];const prior=expandCurriculum(series.flatMap(s=>s.courses),series.flatMap(s=>s.knowledge),series.flatMap(s=>s.edges));
  const byId=new Map(courses.map(c=>[c.id,c]));
  for(const original of prior.courses){for(const chapter of original.chapters){const current=byId.get(original.id)?.chapters.find(c=>c.id===chapter.id);assert.ok(current);assert.deepEqual(current.concepts,chapter.concepts);}}
  const order=new Map(courses.map((c,i)=>[c.id,i])), nodes=new Map(knowledge.map(n=>[n.id,n]));
  const added=knowledge.filter(n=>n.id.startsWith('a-'));assert.equal(added.length,81);
  for(const node of added){assert.ok(node.prerequisites.length);for(const id of node.prerequisites){const p=nodes.get(id);assert.ok(p);assert.ok(order.has(p.courseId),node.chapterId+'需要不可达课程'+p.chapterId);}}
});

test('新章节关键例题按单位和定义验算，边界与误区明确',()=>{
  const chapters=new Map(courses.flatMap(c=>c.chapters.map(ch=>[ch.id,ch])));
  const steps=id=>chapters.get(id).depth.steps.join('');
  assert.match(steps('materials-stress'),new RegExp(String(1000/(100*1e-6))));
  assert.match(steps('materials-thermal'),new RegExp((12e-6*2*50*1000).toFixed(1)+'毫米'));
  assert.match(steps('network-packets'),/8毫秒/);assert.equal(1000*8/1e6*1000,8);
  assert.match(steps('ode-euler'),/0.25/);assert.equal((1-.5)**2,.25);
  assert.match(steps('collection-stratified'),/66/);assert.equal(.8*60+.2*90,66);
  assert.match(steps('fields-induction'),/3伏/);assert.ok(Math.abs(-10*(.04-.1)/.2-3)<1e-12);
  assert.match(steps('digital-overflow'),/0000/);assert.equal((15+1)%16,0);
  assert.match(chapters.get('materials-safety').depth.mistake,/安全承诺/);
  assert.match(chapters.get('validation-folds').body.join(''),/同一对象|同一人/);
  assert.match(chapters.get('cs-algorithms-transfer').body.join(''),/成本相同/);
});

test('每章至少两道实际绑定练习',()=>{
  for(const course of courses)for(const chapter of course.chapters){assert.ok(questions.filter(q=>q.chapterId===chapter.id&&q.courseId===course.id).length>=2,chapter.id);}
});

test('四科只有明确入门课无需先修，课内前置也必须先于使用章节', () => {
  const entryCourses = ['cs-computer-use', 'data-quality', 'math-basics', 'physics-measurement'];
  assert.deepEqual(courses.filter(course => courseDependencies[course.id].length === 0).map(course => course.id).sort(), entryCourses);
  const nodes = new Map(knowledge.map(node => [node.id, node]));
  const chapterPositions = new Map(courses.flatMap(course => course.chapters.map((chapter, index) => [chapter.id, index])));
  for (const edge of edges.filter(edge => edge.type === '前置')) {
    const from = nodes.get(edge.from), to = nodes.get(edge.to);
    if (from.courseId !== to.courseId) continue;
    assert.ok(chapterPositions.get(from.chapterId) < chapterPositions.get(to.chapterId), edge.from + ' → ' + edge.to);
  }
});

test('偏导、期望、模态和误差修正具有具体补学入口，拓展理论不误作入门门槛', () => {
  assert.ok(courseDependencies['math-complex-analysis'].includes('math-multivariable'));
  assert.ok(courseDependencies['data-measurement-error'].includes('data-regression'));
  assert.equal(coursePosition('data-measurement-error').stage.id, 'prediction');
  const pairs = [
    ['n-math-multivariable-gradient-direction', 'n-math-complex-analysis-cauchy-riemann'],
    ['n-math-random-variables-expectation-variance', 'n-cs-information-coding-entropy-and-length'],
    ['n-math-multivariable-gradient-direction', 'n-physics-analytical-mechanics-lagrangian-equation'],
    ['n-math-local-approximation-quadratic-correction', 'n-physics-analytical-mechanics-linearized-oscillation'],
    ['n-math-spectral-eigenbasis', 'n-physics-vibration-modes-modal-superposition'],
    ['d-regression-fit', 'n-data-measurement-error-reliability-and-slope'],
  ];
  const byId = new Map(knowledge.map(node => [node.id, node]));
  for (const [from, to] of pairs) {
    assert.ok(byId.get(to)?.prerequisites.includes(from), from + ' → ' + to);
    assert.ok(edges.some(edge => edge.from === from && edge.to === to && edge.type === '前置' && edge.explanation.length > 25));
  }
  assert.ok(!edges.some(edge => byId.get(edge.from)?.courseId === 'math-measure'
    && byId.get(edge.to)?.courseId === 'data-statistical-models' && edge.type === '前置'));
  assert.ok(edges.some(edge => byId.get(edge.from)?.courseId === 'math-measure'
    && byId.get(edge.to)?.courseId === 'data-statistical-models' && edge.type === '应用'));
});
