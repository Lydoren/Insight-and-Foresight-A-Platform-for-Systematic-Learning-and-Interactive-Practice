import {courseArt} from '../src/components/course-art.js';
import { questionContexts } from '../src/content/curriculum-nov-contexts.js';
import { curriculumCases } from '../src/content/curriculum-nov-cases.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {courses,questions,knowledge,edges} from '../src/content/index.js';
import {learningSystems,courseDependencies} from '../src/content/course-system.js';
import {newCurriculumCourses,newCurriculumQuestions,curriculumTransferTasks} from '../src/content/curriculum-202611.js';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { auditSensorLog, parseSensorCsv, sensorDefaultConfig, sensorExampleCsv } from '../src/tools/sensor-log.js';
import { studyMinutesPlan } from '../src/tools/study-minutes-trace.js';
const ids=new Set(courses.map(c=>c.id));
test('每门课程都有唯一路线位置，先修在前且没有环',()=>{
 const route=Object.values(learningSystems).flatMap(s=>s.stages.flatMap(t=>t.courseIds));
 assert.equal(route.length,ids.size);assert.equal(new Set(route).size,route.length);
 const positions = new Map(route.map((id, index) => [id, index]));
 for (const course of courses) {
  assert.ok(positions.has(course.id));
  assert.deepEqual(course.prerequisiteCourseIds, courseDependencies[course.id]);
  for (const prior of course.prerequisiteCourseIds) assert.ok(positions.get(prior) < positions.get(course.id), prior + ' → ' + course.id);
 }
 const done=new Set(),active=new Set();function visit(id){assert.ok(ids.has(id));assert.ok(!active.has(id),'cycle '+id);if(done.has(id))return;active.add(id);for(const p of courseDependencies[id]||[])visit(p);active.delete(id);done.add(id);}for(const id of ids)visit(id);
});
test('new curriculum covers 12 courses and 72 useful chapters',()=>{
 assert.equal(newCurriculumCourses.length,12);assert.equal(newCurriculumCourses.flatMap(c=>c.chapters).length,72);
 for(const c of newCurriculumCourses){assert.equal(c.chapters.length,6);for(const ch of c.chapters){assert.ok(ch.body.join('').length>70);assert.ok(ch.formula);assert.ok(ch.depth.steps.length>=3);assert.ok(ch.depth.mistake);assert.ok(ch.depth.transfer);}}
});
test('216 questions have resolvable chapter, concept, unique options and valid answer',()=>{
 const chapters=new Map(courses.flatMap(c=>c.chapters.map(ch=>[ch.id,ch]))),nodes=new Set(knowledge.map(n=>n.id));assert.equal(newCurriculumQuestions().length,216);
 assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
 for(const q of newCurriculumQuestions()){assert.ok(chapters.has(q.chapterId));assert.ok(nodes.has(q.concept));assert.equal(new Set(q.choices).size,4);assert.ok(q.answer>=0&&q.answer<4);assert.ok(q.explanation);}
 for(const ch of newCurriculumCourses.flatMap(c=>c.chapters))assert.equal(newCurriculumQuestions().filter(q=>q.chapterId===ch.id).length,3);
 for(const e of edges){assert.ok(nodes.has(e.from));assert.ok(nodes.has(e.to));}
});
test('16 new transfer tasks resolve and contain independently checkable numeric scenes',()=>{
 assert.equal(curriculumTransferTasks.length,16);for(const t of curriculumTransferTasks){assert.ok(ids.has(t.courseId));assert.equal(t.scenes.length,2);assert.ok(t.scenes.every(s=>Number.isFinite(s.answer)));assert.ok(t.choices[t.choice]);}
});

test('authored questions and transfers do not fall back to the former generic templates',()=>{for(const q of newCurriculumQuestions()){assert.ok(!q.prompt.startsWith('关于“'));assert.ok(!q.choices.some(s=>s.includes('所有输入参数都无关')||s.includes('结果为正就无需')));}for(const t of curriculumTransferTasks){assert.notEqual(t.scenes[0].title,t.scenes[1].title);assert.ok(!t.scenes[1].text.includes('另一位同学'));}for(const system of Object.values(learningSystems))assert.equal(system.stages.length,4);});

test('new numerical answer keys match independent arithmetic and transfer scene calculations',()=>{
 const expected={
 'math-complex':[Math.hypot(3,4),2,.5,1+.5+.25,1/(1-.5),2-1.5],
 'math-optimization':[3*4,10-4,2*4+2,(-1)**2+1,15/3,3*(5-4)],
 'cs-sequences':[100+3*4,4*2,1,3-1,5,(4+1)%5],
 'cs-trees':[7-1,6,4,Math.floor((5-1)/2),Math.min(8,3,5),10*4-6],
 'cs-graphs':[3*2,3,2,1,Math.min(2+3,8),5-2],
 'cs-architecture':[8-3,100+4,(14+3)%16,3,5+4-1,100*2/100],
 'cs-memory':[35%16,5*16+3,2,8/10*100,1+.1*20,1],
 'cs-compilers':[3,2+3*4,3,3,3*4,7*1],
 'physics-statics':[2*10,10*.3,20*.2/.4,100*.2,2*(4-1),(2*3)/(2+1)],
 'physics-transport':[20/4,2*1*10/.5,2+3,.6/1.5,1/1.5,3/1.5],
 'data-exploration':[2+3+5,12/3,3,8-2,8+1.5*4,(.2+.8)/2*100],
 'data-evaluation':[8+2,8/(8+2)*100,6/(6+4)*100,2/(2+8)*100,3*2+2*10,10+9]};
 for(const q of newCurriculumQuestions().filter(q=>q.id.endsWith('-0'))){const chapter=Number(q.chapterId.split('-').at(-1));assert.ok(Math.abs(Number(q.choices[q.answer])-expected[q.courseId][chapter-1])<1e-9,q.id);}
 const scenes=[[Math.hypot(3,4),Math.hypot(6,8)],[1+.5+.25,8+4+2+1],[10-4,(120-80)/10],[150/3,60/3],[100+3*4,1000+20*3],[(4+1)%5,(6+1)%7],[3,7],[5,9],[2,6],[83,8*16+5],[14,20],[10,40],[2,1],[40,30],[8+1.5*(8-2),40+1.5*(40-20)],[10*.9+990*.1,100*.9+900*.1]];
 curriculumTransferTasks.forEach((t,i)=>t.scenes.forEach((scene,j)=>assert.ok(Math.abs(scene.answer-scenes[i][j])<1e-9,t.id)));
});

test('all 216 independent prompts contain authored inputs without needing hidden hints',()=>{
 for(const q of newCurriculumQuestions()){
  const n=Number(q.chapterId.split('-').at(-1));const context=questionContexts[q.courseId][n-1];
  assert.ok(context.length>30,q.id);assert.ok(q.prompt.startsWith(context+'\n'),q.id);
  assert.ok(q.prompt.length>context.length+5,q.id);
 }
 const byId=new Map(newCurriculumQuestions().map(q=>[q.id,q]));
 const checks=[
 ['qn-math-optimization-2-0',/x\+y≤10/,/x=4/,10-4],
 ['qn-math-complex-3-1',/1\/\(1\+i\)/,/系数/, -.5],
 ['qn-math-optimization-3-1',/\(4,2\)/,/\(0,6\)/,Math.max(0,4,4+2*2,2*6)],
 ['qn-math-optimization-4-1',/观测为2与4/,/改预测2/, (2-2)**2+(4-2)**2],
 ['qn-data-evaluation-5-1',/误报成本2元/,/漏报成本10元/,8*2+10],
 ['qn-data-evaluation-6-1',/TP=10/,/FP=9/,52.6]];
 for(const [id,a,b,expected] of checks){const q=byId.get(id);assert.match(q.prompt,a);assert.match(q.prompt,b);assert.ok(Math.abs(parseFloat(q.choices[q.answer].replace('−','-'))-expected)<.01,id);}
});
test('new course cases have one shared task and keep chapter examples separate',()=>{
 assert.equal(Object.keys(curriculumCases).length,12);assert.equal(new Set(Object.values(curriculumCases).map(c=>c.scenario)).size,12);
 for(const c of newCurriculumCourses){const task=curriculumCases[c.id];assert.equal(task.steps.length,3);assert.ok(task.scenario.length>55);assert.ok(task.steps.every(s=>s.length>45));assert.ok(task.transfer.length>25);for(const ch of c.chapters)assert.ok(!task.steps.includes(ch.example));}
 assert.match(curriculumCases['cs-memory'].scenario,/读35、写48、写35/);
 assert.match(curriculumCases['cs-memory'].steps.join(''),/83/);assert.match(curriculumCases['cs-memory'].steps.join(''),/6ns/);
 assert.match(curriculumCases['physics-transport'].scenario,/两端温差|内外温差/);
 assert.ok(!curriculumCases['physics-transport'].steps.join('').includes('折射'));
 assert.match(curriculumTransferTasks[0].scenes[0].text,/同频同相/);assert.match(curriculumTransferTasks[0].scenes[1].text,/有效值相量/);
});

test('衔接课和进阶课的先修、章节、图谱边与练习使用同一套课程记录', () => {
  const bridgeCourses = courses.filter(course => courseArt(course.id).includes('course-bridge-board.jpg'));
  const advanced = courses.filter(course => courseArt(course.id).includes('course-advanced-board.jpg'));
  assert.equal(bridgeCourses.length, 13);
  assert.equal(advanced.length, 12);
  const added = [...bridgeCourses, ...advanced];
  assert.equal(new Set(added.map(course => course.id)).size, 25);
  const chapterTotal = added.reduce((count, course) => count + course.chapters.length, 0);
  assert.equal(chapterTotal, 152);
  const selectedQuestions = questions.filter(question => !/^(q-revision|q-topic)-/.test(question.id) && added.some(course => course.id === question.courseId));
  assert.equal(selectedQuestions.length, 314);
  const exerciseCounts = {
    'cs-graphics-homogeneous-transforms': 4, 'cs-graphics-near-clipping': 3,
    'cs-graphics-depth-and-color': 4, 'cs-graphics-diffuse-lighting': 3, 'cs-graphics-exhibit-visibility-case': 3,
    'cs-embedded-greenhouse-logger-case': 5,
  };
  const byId = new Map(knowledge.map(node => [node.id, node]));
  for (const course of added) {
    for (const [index, chapter] of course.chapters.entries()) {
      const node = byId.get(chapter.concepts[0]);
      const bound = selectedQuestions.filter(question => question.chapterId === chapter.id);
      assert.equal(bound.length, exerciseCounts[chapter.id] ?? 2, chapter.id);
      for (const question of bound) {
        assert.equal(question.concept, node.id);
        assert.equal(new Set(question.choices).size, 4);
        assert.ok(question.choices[question.answer], question.id);
        assert.doesNotMatch(question.prompt, /上述|沿用示例|本章例题/);
      }
      if (index > 0) assert.ok(node.prerequisites.includes(course.chapters[index - 1].concepts[0]));
      for (const from of node.prerequisites) {
        assert.ok(edges.some(edge => edge.from === from && edge.to === node.id && edge.type === '前置'));
      }
    }
  }
  for (const [from, to] of [
    ['n-math-proof-quantifiers', 'k-logic-sets'],
    ['n-cs-program-design-interval-case', 'k-algorithms-cost'],
    ['n-physics-measurement-photogate-measurement-case', 'p-motion-velocity'],
    ['n-data-logistic-queue-classifier', 'd-decision-threshold'],
    ['n-math-pde-cooling-grid-case', 'k-model-validation'],
    ['n-physics-measurement-calibration', 'n-cs-embedded-signals-and-gpio'],
    ['n-math-multivariable-chain-rule', 'n-data-neural-backpropagation'],
    ['n-data-dimension-projection-case', 'x-clustering-distance'],
  ]) {
    assert.ok(byId.get(to).prerequisites.includes(from), from + ' → ' + to);
  }
});

test('传感器综合课保留原有缓冲案例，实作读数与教学示例一致', () => {
  const embedded = courses.find(course => course.id === 'cs-embedded');
  const chapter = embedded.chapters.at(-1);
  assert.equal(chapter.id, 'cs-embedded-greenhouse-logger-case');
  assert.deepEqual(chapter.prerequisiteChapters, ['cs-embedded-buffer-and-time-budget']);
  assert.match(chapter.depth.scenario, /12 位 ADC.*4\.096 V/u);
  assert.match(chapter.depth.steps.join(' '), /100 × 6 = 600.*余量为 40 字节/u);
  const fixtureText = chapter.body.find(paragraph => paragraph.startsWith('练习 CSV'));
  const listedSamples = Array.from(fixtureText.matchAll(/\((\d+),(\d+)\)/gu), match => match.slice(1).map(Number));
  const samples = parseSensorCsv(sensorExampleCsv);
  assert.deepEqual(listedSamples, samples);

  const { slots, rows } = auditSensorLog({ config: sensorDefaultConfig, samples });
  assert.deepEqual(slots.map(({ timestampMs }) => timestampMs), [0, 19, 42, null, 80, null, 120]);
  assert.deepEqual(rows.map(({ status }) => status), [
    'kept', 'kept', 'duplicate', 'kept', 'kept', 'off-grid', 'out-of-range', 'kept', 'outside',
  ]);
  assert.deepEqual([slots[4].adc, slots[4].calibratedMv, slots[4].extrapolated], [950, 4750, true]);
  const exact = auditSensorLog({ config: { ...sensorDefaultConfig, toleranceMs: 0 }, samples });
  assert.deepEqual(exact.slots.filter(slot => slot.sampleIndex !== null).map(slot => slot.scheduledMs), [0, 80, 120]);

  const authored = questions.filter(question => question.id.startsWith('q-core-' + chapter.id + '-'));
  assert.deepEqual(authored.map(question => question.choices[question.answer]), [
    '106 条', '第 5 次', '59 ms', '保留 1023 码，5115 mV，标记外推', '保留缺样空值，等待补充证据查明原因',
  ]);
  assert.ok(computerGraphEdges.some(edge => edge.from === 'n-physics-measurement-calibration'
    && edge.to === chapter.concepts[0] && edge.type === '应用'));
});

test('编程基础的输入、条件和调试题与第一段程序的行为一致', () => {
  const answerFor = id => {
    const question = questions.find(item => item.id === 'q-programming-minutes-' + id);
    return question.choices[question.answer];
  };
  const valid = JSON.parse(answerFor('zero'));
  assert.equal(studyMinutesPlan({ minutes: valid }).result, 12);
  assert.equal(studyMinutesPlan({ minutes: [0, '12'] }), null);

  const filtered = studyMinutesPlan({ task: 'filtered', minimum: 6, minutes: [4, 6, 6, 8, 0] });
  assert.equal(answerFor('threshold'), '20 分钟');
  assert.equal(filtered.result, 20);
  assert.deepEqual(filtered.frames.filter(frame => frame.line === 'add').map(frame => frame.after.item), [6, 6, 8]);

  const broken = studyMinutesPlan({ minutes: [4, 0, 7], variant: 'reset' });
  const firstChange = broken.frames.find(frame => frame.line === 'reset' && frame.before.total !== frame.after.total);
  assert.equal(answerFor('reset'), '读取 ' + firstChange.before.item + ' 后归零时');
  assert.deepEqual([firstChange.before.total, firstChange.after.total], [4, 0]);
});
