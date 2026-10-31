import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, questions, knowledge } from '../src/content/index.js';
import { questionFigure } from '../src/components/question-figure.js';
import { buildAdvancedQuestions } from '../src/content/advanced-questions.js';
const q=(chapter,n=1)=>{const found=questions.find(q=>q.id===`qa-${chapter}-${n}`);assert.ok(found,chapter);return found;};
const answer=(chapter,n=1)=>{const item=q(chapter,n);return item.choices[item.answer];};
const number=(chapter,n=1)=>Number.parseFloat(answer(chapter,n).replace('−','-'));

test('240章每章至少2题，新增题ID和题干唯一、节点与课程有效',()=>{
  assert.ok(questions.length>=480);
  assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
  for(const c of courses)for(const ch of c.chapters){const items=questions.filter(q=>q.chapterId===ch.id);assert.ok(items.length>=2,ch.id);for(const item of items){assert.equal(item.courseId,c.id);assert.equal(item.subject,c.subject);assert.ok(knowledge.some(n=>n.id===item.concept&&n.chapterId===ch.id));}}
  const advanced=questions.filter(q=>q.id.startsWith('qa-'));
  assert.equal(advanced.length,217);assert.equal(new Set(advanced.map(q=>q.prompt)).size,advanced.length);
  for(const item of advanced){assert.equal(item.choices.length,4);assert.equal(new Set(item.choices).size,4);assert.ok(Number.isInteger(item.answer)&&item.answer>=0&&item.answer<4);assert.ok(item.explanation.length>10,item.id);}
});

test('新增数学题独立核算反推、误差、积分、三角、欧拉和概率',()=>{
  assert.equal(number('math-basics-transfer'),(27-12)/3);
  assert.equal(number('math-calculus-transfer'),2+3*4);
  assert.equal(number('math-calculus-transfer',2),2*3);
  assert.ok(Math.abs(number('math-probability-transfer')-.8**2)<1e-12);
  assert.equal(number('math-modeling-application'),(2+1+3)/3);
  assert.equal(number('trig-angle',2),3*2);
  assert.equal(number('trig-wave',2),1/.25);
  assert.equal(number('trig-phase',2),(Math.PI/2)/(2*Math.PI*2));
  assert.equal(number('ode-euler'),1+.1*2);
  assert.equal(number('ode-euler',2),1.2+.1*2*1.2);
  assert.equal(number('bisection-method'),8/2**3);
  assert.equal(number('numerical-integral'),3*(2-0));
  assert.equal(number('fixed-iteration'),1-.25*(2*(1-3)));
  assert.equal(number('math-probability-application'),90/(90+900*.1)*100);
});

test('新增计算机题按状态空间、连接和访存独立核算',()=>{
  assert.equal(number('cs-data-transfer'),2*3);
  assert.ok(Math.abs(number('cs-systems-transfer')-(.9*1+.1*11))<1e-12);
  assert.equal(number('digital-binary'),Number.parseInt('1011',2));
  assert.equal(number('digital-binary',2),2**4);
  assert.equal(number('digital-overflow'),(15+1)%16);
  assert.equal(number('digital-overflow',2),2**8-1);
  assert.equal(number('network-packets'),8000/2e6*1000);
  assert.equal(number('cs-data-application'),(2*60+3*80)/5);
  assert.equal(answer('digital-adder'),'S=0,C=1');
});

test('新增物理题核算单位、磁场、材料和能量，不混用量纲',()=>{
  assert.equal(number('physics-motion-transfer'),5*2);
  assert.equal(number('physics-circuits-transfer'),2000*100e-6);
  assert.equal(number('physics-engineering-transfer'),2**3);
  assert.equal(number('fields-electric'),.006/(2e-6));
  assert.equal(number('fields-potential'),2*(4-10));
  assert.equal(number('fields-force'),2*3*4);
  assert.ok(Math.abs(number('fields-induction')-.6/.2)<1e-12);
  assert.equal(number('materials-stress'),1000/100);
  assert.equal(number('materials-strain'),.002/2);
  assert.equal(number('materials-elastic'),200e9*.001/1e6);
  assert.equal(number('materials-bending'),2**3);
  assert.equal(number('materials-thermal'),1e-5*2*50);
  assert.equal(number('materials-safety'),200/50);
  assert.equal(number('physics-waves-application'),340*.5/2);
  assert.equal(number('fluids-buoyancy'),1000*10*.003);
});

test('新增数据题核对权重、分母、误差与成本',()=>{
  assert.equal(number('data-quality-transfer'),(60*3+90)/4);
  assert.equal(number('data-clustering-transfer'),(2+3+4+100)/4);
  assert.equal(number('collection-random'),20/100);
  assert.equal(number('collection-stratified'),.75*40+.25*80);
  assert.equal(number('collection-nonresponse'),120/200*100);
  assert.equal(number('validation-baseline'),(10-8)/10*100);
  assert.equal(number('validation-metrics'),2*10+5);
  assert.equal(number('clustering-kmeans'),(1+5+9)/3);
  assert.equal(number('causal-adjustment'),.5*2+.5*6);
});

test('新版图示使用题目自己的数值，旧同章图不会误套新题',()=>{
  assert.equal(questionFigure(q('numerical-integral')),'','常量题不能套旧题y=x图');
  assert.equal(questionFigure(q('clustering-distance')),'','特征选择题不能套坐标距离图');
  const cluster=questionFigure(q('clustering-kmeans'));
  for(const x of [120,300,480])assert.ok(cluster.includes(`cx="${x}"`));
  const digits=questionFigure(q('digital-binary'));
  assert.match(digits,/二进制1011/);assert.match(digits,/× 8/);assert.match(digits,/× 1/);
  const dots=questionFigure(questions.find(q=>q.id==='qx-confusion-matrix-1'));
  assert.equal((dots.match(/<i class="false">/g)||[]).length,4);
  assert.equal((dots.match(/<i class="">/g)||[]).length,16);
  assert.doesNotMatch(questionFigure(q('ode-euler')),/1\.2/,'首次更新图不提前展示答案');
});

test('新题生成拒绝缺失章节和ID冲突，而不是静默丢题',()=>{
  assert.throws(()=>buildAdvancedQuestions([],[]),/Unknown advanced question chapter/);
  assert.throws(()=>buildAdvancedQuestions(courses,[q('math-basics-transfer')]),/Duplicate question/);
});

test('作答筛选保持快照顺序，搜索不从答案中泄漏结果',async()=>{
  const beforeDocument=globalThis.document;
  globalThis.document={querySelector:()=>null};
  try {
    const {view,state}=await import('../src/core/context.js');
    const {questionList}=await import('../src/pages/practice.js');
    const oldView={...view},oldAnswers=state.answers;
    try {
      const first=q('digital-overflow',2),second=q('digital-binary');
      state.answers={};
      Object.assign(view,{practiceSubject:'cs',practiceConcept:null,practiceCourse:null,practiceMode:'all',practiceStatus:'unanswered',practiceSearch:'',practiceFilterIds:[first.id,second.id]});
      const before=questionList().map(q=>q.id);
      state.answers[first.id]={correct:true,choice:first.answer};
      assert.deepEqual(questionList().map(q=>q.id),before,'作答不能让队列当前项跳走');
      Object.assign(view,{practiceStatus:'all',practiceSearch:'无符号 最大值'});
      assert.ok(questionList().some(q=>q.id===first.id));
      view.practiceSearch='255';
      assert.ok(!questionList().some(q=>q.id===first.id),'仅存在于答案的词不应匹配');
      view.practiceSearch='<script>alert(1)</script>';
      const {practice}=await import('../src/pages/practice.js');
      const html=practice();assert.ok(!html.includes('<script>alert(1)</script>'));assert.match(html,/&lt;script&gt;/);
    } finally {state.answers=oldAnswers;for(const key of Object.keys(view))delete view[key];Object.assign(view,oldView);}
  } finally {globalThis.document=beforeDocument;}
});
