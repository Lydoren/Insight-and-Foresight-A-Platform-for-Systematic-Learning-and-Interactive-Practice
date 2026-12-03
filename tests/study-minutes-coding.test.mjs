import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  filteredStudyMinutesExerciseId, studyMinutesCodingCase, studyMinutesCodingHref, studyMinutesExerciseId,
  studyMinutesReferenceHref,
} from '../src/tools/coding-lab-bridge.js';
import {
  decodeStudyMinutesConfig, encodeStudyMinutesConfig, studyMinutesPlan,
} from '../src/tools/study-minutes-trace.js';

const ordinary = codingExercises.find(item => item.id===studyMinutesExerciseId);
const filtered = codingExercises.find(item => item.id===filteredStudyMinutesExerciseId);

test('旧求和保留全部输入和期望结果，筛选题补齐边界', () => {
  assert.deepEqual(ordinary.cases.map(caseItem => [caseItem.input,caseItem.expected]),[
    [{minutes:[15,0,25]},40], [{minutes:[]},0], [{minutes:[6,6]},12],
    [{minutes:[0,0]},0], [{minutes:[1440,30,1]},1471],
  ]);
  assert.deepEqual(filtered.cases.map(entry => entry.expected),[25,22,0,12,0,2880,86400]);
  for (const [exercise,task] of [[ordinary,'total'],[filtered,'filtered']]) {
    assert.equal(exercise.links.lesson,'#/learn/cs-programming/programming-control');
    assert.equal(exercise.links.graph,'#/map/node/k-programming-control');
    assert.equal(exercise.links.lab,'#/experiments/studyMinutes');
    for (const {input,expected,label} of exercise.cases) {
      const config = {task,minutes:input.minutes,minimum:input.minMinutes??0,variant:'correct'};
      assert.equal(studyMinutesPlan(config).result,expected,label);
    }
  }
});

test('两题同组转入代码时保留错误示范回链并按正确累计验收', () => {
  const scenarios = [
    {task:'total',minutes:[15,0,25],minimum:0,expected:40,id:studyMinutesExerciseId},
    {task:'filtered',minutes:[10,15,3],minimum:10,expected:25,id:filteredStudyMinutesExerciseId},
  ];
  for (const {id,expected,...scenario} of scenarios) {
    for (const variant of ['correct','reset']) {
      const config = {...scenario,variant};
      const token = encodeStudyMinutesConfig(config);
      const code = studyMinutesCodingHref(config);
      assert.equal(code,'#/code/'+id+'/trace/'+token);
      const record = studyMinutesCodingCase(id,token);
      assert.equal(record.expected,expected);
      const expectedInput = config.task==='filtered'
        ? {minutes:config.minutes,minMinutes:config.minimum}
        : {minutes:config.minutes};
      assert.deepEqual(record.input,expectedInput);
      assert.equal(record.replay.href,'#/experiments/studyMinutes/replay/'+token);
      assert.deepEqual(decodeStudyMinutesConfig(record.replay.href.split('/').at(-1)),config);
      if (variant==='reset') assert.notEqual(studyMinutesPlan(config).result,record.expected);
      assert.equal(studyMinutesCodingCase(id===studyMinutesExerciseId?filteredStudyMinutesExerciseId:studyMinutesExerciseId,token),null);
      const markup = codingWorkspacePage(id,true,token);
      assert.ok(markup.includes('data-code-run="lab">运行本次学习记录'));
      assert.ok(markup.includes('href="'+record.replay.href+'"'));
      assert.equal(markup.includes('本题按正确的累计结果验收'),variant==='reset');
      assert.equal(markup.includes('返回这组的错误示范'),variant==='reset');
    }
  }
});

test('普通样例可打开对应的正确参考流程，错误令牌回到普通题', () => {
  for (const exercise of [ordinary,filtered]) {
    for (const { input,expected } of exercise.cases) {
      const href = studyMinutesReferenceHref(exercise.id,input);
      const token = href.split('/').at(-1);
      const config = decodeStudyMinutesConfig(token);
      assert.equal(config.variant,'correct');
      assert.deepEqual(config.minutes,input.minutes);
      assert.equal(config.minimum,input.minMinutes??0);
      assert.equal(studyMinutesPlan(config).result,expected);
    }
    const markup = codingWorkspacePage(exercise.id,true,'bad-token');
    assert.doesNotMatch(markup,/data-code-run="lab"/u);
    assert.match(markup,/data-code-run="example"/u);
  }
  assert.equal(studyMinutesReferenceHref('unknown',{minutes:[2]}),null);
  assert.equal(studyMinutesReferenceHref(studyMinutesExerciseId,{minutes:[-1]}),null);
  assert.equal(studyMinutesReferenceHref(studyMinutesExerciseId,{}),null);
  assert.equal(studyMinutesReferenceHref(filteredStudyMinutesExerciseId,{minutes:[25]}),null);
  assert.equal(studyMinutesCodingHref({}),'#/code/study-minutes/trace/'+encodeStudyMinutesConfig({}));
});
