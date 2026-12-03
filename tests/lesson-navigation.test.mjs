import assert from 'node:assert/strict';
import test from 'node:test';

const oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
Object.defineProperty(globalThis,'document',{configurable:true,value:{querySelector:()=>null}});
const { lesson }=await import('../src/pages/learning.js');
if(oldDocument) Object.defineProperty(globalThis,'document',oldDocument);
else delete globalThis.document;

const outline=html=>html.match(/<nav class="lesson-chapter-links"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
const actions=html=>html.match(/<div class="lesson-actions">([\s\S]*?)<\/div><\/article>/u)?.[1];
const hasLesson=(section,course,chapter)=>section.includes('href="#/learn/'+course+'/'+chapter+'"');

test('计算机体系内的电路选读只沿图谱纳入的五节课前进',()=>{
  const html=lesson('physics-circuits','circuit-measurement');
  const menu=outline(html);
  const links=actions(html);
  assert.match(html,/第 4 节 \/ 共 5 节/u);
  assert.ok(hasLesson(menu,'physics-circuits','circuit-measurement'));
  assert.ok(!hasLesson(menu,'physics-circuits','physics-circuits-application'));
  assert.ok(hasLesson(links,'physics-circuits','circuit-connections'));
  assert.ok(hasLesson(links,'physics-circuits','physics-circuits-transfer'));
  assert.ok(!hasLesson(links,'physics-circuits','physics-circuits-application'));

  const terminal=lesson('physics-measurement','physics-measurement-calibration');
  assert.match(actions(terminal),/href="#\/computer\/embedded"/u);
  assert.match(terminal,/<section class="lesson-route-context">[\s\S]*?href="#\/computer\/embedded"/u);
  assert.doesNotMatch(outline(terminal),/photogate/u);
});

test('原有完整物理课的深链接仍显示其章节和前后顺序',()=>{
  const html=lesson('physics-circuits','physics-circuits-application');
  assert.match(html,/第 5 节 \/ 共 6 节/u);
  assert.match(html,/<h1>电压分配与测量影响<\/h1>/u);
  assert.ok(hasLesson(outline(html),'physics-circuits','physics-circuits-application'));
  assert.ok(hasLesson(actions(html),'physics-circuits','physics-circuits-transfer'));
  assert.match(html,/<section class="lesson-route-context">[\s\S]*?href="#\/routes\/physics/u);
});

test('计算机课页只推荐可在本范围完成的专题，旧专题和书签依然可访问', async () => {
  const calibration = lesson('physics-measurement', 'physics-measurement-calibration');
  assert.doesNotMatch(calibration, /href="#\/study\/force-design"/u);
  assert.doesNotMatch(calibration, /aria-labelledby="lesson-studies-title"/u);
  assert.match(calibration, /href="#\/experiments\/twoPointCalibration\/from\/n-physics-measurement-calibration"/u);
  const transmission = lesson('physics-transmission-lines', 'physics-transmission-lines-reflection-and-load');
  assert.doesNotMatch(transmission, /href="#\/study\/energy-flow"/u);
  assert.match(transmission, /href="#\/experiments\/lineReflection\/from\/n-physics-transmission-lines-reflection-and-load"/u);
  const sequences = lesson('cs-sequences', 'cs-sequences-3');
  assert.match(sequences, /aria-labelledby="lesson-studies-title"><h3 id="lesson-studies-title">专题研习<\/h3><a[^>]*href="#\/study\/structure-cost">[^<]+/u);
  assert.match(lesson('cs-memory', 'cs-memory-2'), /href="#\/study\/program-machine"/u);

  const legacy = lesson('physics-materials', 'materials-stress');
  assert.match(legacy, /href="#\/study\/force-design"/u);
  const { studyDetail } = await import('../src/pages/studies.js');
  assert.match(studyDetail('force-design'), /href="#\/learn\/physics-motion\/motion-velocity"/u);
});

test('传感器综合课首屏导航直达实作和编码，材料区链接两点标定', () => {
  const html = lesson('cs-embedded', 'cs-embedded-greenhouse-logger-case');
  const jumps = html.match(/<nav class="lesson-jumps"[^>]*>([\s\S]*?)<\/nav>/u)?.[1];
  const materials = html.match(/<section class="lesson-materials"[^>]*>([\s\S]*?)<\/section>/u)?.[1];
  assert.match(jumps, /href="#\/computer-studio\/project\/sensor">打开传感器记录实作/u);
  assert.match(jumps, /href="#\/code\/sensor-log-audit">编写本节代码/u);
  assert.match(materials, /href="#\/experiments\/twoPointCalibration\/from\/n-physics-measurement-calibration"/u);
  assert.doesNotMatch(materials, /download/u);
});

test('计算机主干优先延续同方向课程，并保留目标路线的显式返回',async()=>{
  const { courses }=await import('../src/content/index.js');
  const systems=courses.find(course=>course.id==='cs-systems');
  const end=systems.chapters.at(-1).id;
  const links=actions(lesson(systems.id,end));
  assert.match(links,/href="#\/learn\/cs-memory\//u);
  assert.doesNotMatch(links,/href="#\/learn\/cs-protocols\//u);
  const goal='#/computer/path/systems';
  const goalLinks=actions(lesson(systems.id,end,{goalReturn:{hash:goal}}));
  assert.ok(goalLinks.includes('href="'+goal+'"'));
  assert.doesNotMatch(goalLinks,/href="#\/learn\/cs-memory\//u);
});

