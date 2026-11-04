import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { studies } from '../src/content/studies.js';
import { courses, questions } from '../src/content/index.js';
import { labDefinitions } from '../src/labs/index.js';
import { studyKey, checkStudyAnswer, studyProgress, studyMarkdown } from '../src/tools/studies.js';
import { reviewQueue, nextReviewDate, scheduleReview } from '../src/tools/review.js';
import { createDefaultState, saveState, loadState } from '../src/core/storage.js';
import { buildSearchIndex, searchIndex } from '../src/tools/search-index.js';

test('global search finds a study and its specific reasoning section',()=>{
  const index=buildSearchIndex({courses,questions,knowledge:[],projects:[],labs:labDefinitions,studies});
  assert.equal(index.filter(item=>item.type==='studies').length,40);
  assert.ok(searchIndex(index,'虚拟地址','studies').some(item=>item.href==='#/study/program-machine/address'));
  assert.ok(searchIndex(index,'数据结构如何影响','studies').some(item=>item.href==='#/study/structure-cost'));
});

test('eight studies cover the existing curriculum and resolve all lesson, concept and lab links',()=>{
  assert.equal(studies.length,8);assert.equal(new Set(studies.map(s=>s.id)).size,8);
  assert.deepEqual(new Set(studies.flatMap(s=>s.courseIds)),new Set(courses.map(c=>c.id)));
  for(const subject of ['math','cs','physics','data'])assert.equal(studies.filter(s=>s.subject===subject).length,2);
  for(const study of studies){
    assert.equal(study.steps.length,4);assert.equal(new Set(study.steps.map(s=>s.id)).size,4);
    for(const step of study.steps){
      const course=courses.find(c=>c.id===step.courseId),chapter=course?.chapters.find(ch=>ch.id===step.chapterId);
      assert.ok(chapter?.concepts.length,step.courseId+'/'+step.chapterId);assert.ok(study.courseIds.includes(course.id));
      assert.equal(course.subject,study.subject);assert.ok(labDefinitions[step.lab],step.lab);
      assert.equal(step.reasoning.length,3);assert.ok(Number.isFinite(step.answer));
      assert.ok(step.check.length>20);assert.ok(step.boundary.length>30);
      assert.ok(checkStudyAnswer(step,String(step.answer)).correct);
    }
  }
});
test('independent calculations validate all 24 checks',()=>{
  const expected=[4/2**6,4,.8**2,3*3+2*2,.5*(5/3)+7/6,(160-40)/2,12,2,3,6+7,7*128+300%128,4+.2*60,40*.3/.8,600/50,Math.sqrt((1+0+1)/2),12/.4,1000*3000/4000,10*.8**2,(4+10)/2,(.8+.4)/2*100,.12-2*.04,4*8+9*2,(6+9+12)/3,(1+0+2)/3];
  studies.flatMap(s=>s.steps.slice(0,3)).forEach((step,i)=>assert.ok(Math.abs(step.answer-expected[i])<1e-10,step.title));
});
test('numeric checks reject blanks, units, NaN, Infinity and partial numeric strings',()=>{
  const step=studies[0].steps[0];
  for(const value of ['',null,'Infinity','NaN','0.0625px','0x10','1,000'])assert.equal(checkStudyAnswer(step,value).valid,false);
  assert.equal(checkStudyAnswer(step,' ０.０６２５ ').correct,true);
  assert.equal(checkStudyAnswer(step,'6.25e-2').correct,true);
  assert.equal(checkStudyAnswer(step,'0.06').correct,false);
});
test('progress requires a checked current answer, not just a saved or previously checked record',()=>{
  const study=studies[0],step=study.steps[0],key=studyKey(study,step);
  assert.equal(studyProgress(study,{[key]:{checked:false,answer:String(step.answer)}}),0);
  assert.equal(studyProgress(study,{[key]:{checked:true,answer:'999'}}),0);
  assert.equal(studyProgress(study,{[key]:{checked:true,answer:String(step.answer)}}),1);
  assert.match(studyMarkdown(study,{[key]:{reflection:'我的独立解释'}}),/我的独立解释/);
});
test('discrete operations and byte addresses cannot pass with fractional counts',()=>{
  const step=studies.find(s=>s.id==='structure-cost').steps[0];
  assert.equal(checkStudyAnswer(step,'12.000001').correct,false);
  assert.equal(checkStudyAnswer(step,'12.0').correct,true);
});
test('review queue deduplicates sources, drops stale links and leaves answers untouched',()=>{
  const state=createDefaultState(),key=courses[0].id+'/'+courses[0].chapters[0].id;
  state.completed=[key,'gone/lesson'];state.bookmarks=[key,'k-number-units'];
  const q=questions.find(q=>q.courseId+'/'+q.chapterId===key);
  state.answers[q.id]={choice:0,correct:false,at:'2026-11-03T05:00:00Z'};
  const before=JSON.stringify(state),queue=reviewQueue(courses,questions,state,'2026-11-03');
  assert.equal(queue.length,1);assert.equal(queue[0].wrongQuestions.length,1);assert.equal(queue[0].newWrong,true);
  assert.deepEqual(queue[0].reasons,['已学','收藏','错题']);assert.equal(JSON.stringify(state),before);
});
test('new wrong answer overrides a future review date, an older wrong answer does not',()=>{
  const state=createDefaultState(),q=questions[0],key=q.courseId+'/'+q.chapterId;
  state.reviews[key]={dueDate:'2026-11-10',reviewedAt:'2026-11-03T05:00:00Z',recall:'a'};
  state.answers[q.id]={choice:0,correct:false,at:'2026-11-02T05:00:00Z'};
  assert.equal(reviewQueue(courses,questions,state,'2026-11-03')[0].due,false);
  state.answers[q.id].at='2026-11-03T06:00:00Z';
  assert.equal(reviewQueue(courses,questions,state,'2026-11-03')[0].due,true);
  state.answers[q.id].correct=true;
  assert.equal(reviewQueue(courses,questions,state,'2026-11-03')[0].due,false);
  assert.equal(reviewQueue(courses,questions,state,'2026-11-10')[0].due,true);
});
test('calendar schedules cross months, years and leap days without timezone conversion',()=>{
  assert.equal(nextReviewDate('2026-12-31',1),'2027-01-01');assert.equal(nextReviewDate('2028-02-28',1),'2028-02-29');
  assert.equal(nextReviewDate('2026-02-28',3),'2026-03-03');
  assert.throws(()=>nextReviewDate('2026-02-30',1));assert.throws(()=>nextReviewDate('2026-11-03',0));
  const date=new Date(2026,10,3,23,59),result=scheduleReview({recall:'保持'},7,date);
  assert.equal(result.dueDate,'2026-11-10');assert.equal(result.recall,'保持');assert.equal(result.reviewedAt,date.toISOString());
});
const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
afterEach(()=>{if(originalStorage)Object.defineProperty(globalThis,'localStorage',originalStorage);else delete globalThis.localStorage;});
test('new records persist beside old fields and malformed records cannot enter saved state',()=>{
  let text='';Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>{text=v;},getItem:()=>text}});
  const state=createDefaultState();state.notes['math/old']='原笔记';state.completed=['math/old'];
  state.studies={'topic/step':{answer:'12',reflection:'x'.repeat(6000),checked:true,updatedAt:'2026-11-03T00:00:00Z'},bad:{answer:'3'}};
  state.reviews={'math/old':{recall:'我的回忆',dueDate:'2026-02-30',reviewedAt:'bad'},bad:{recall:'x'}};
  assert.equal(saveState(state),true);const loaded=loadState();
  assert.equal(loaded.notes['math/old'],'原笔记');assert.deepEqual(loaded.completed,['math/old']);
  assert.equal(loaded.studies['topic/step'].reflection.length,5000);assert.equal(loaded.studies.bad,undefined);
  assert.deepEqual(loaded.reviews['math/old'],{recall:'我的回忆'});assert.equal(loaded.reviews.bad,undefined);
  text=JSON.stringify({version:1,notes:{'math/old':'以前的笔记'}});assert.deepEqual(loadState().studies,{});assert.deepEqual(loadState().reviews,{});
});
