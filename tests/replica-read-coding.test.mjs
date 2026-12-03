import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  replicaReadCodingCase, replicaReadCodingHref, replicaReadExerciseId,
} from '../src/tools/coding-lab-bridge.js';
import { decodeReplicaReadConfig, encodeReplicaReadConfig, replicaReadPlan, replicaReadTrace } from '../src/tools/replica-read.js';

const custom = {
  scenario:'custom', policy:'session',
  initial:{committed:32,replicas:{X:{applied:31,online:true},Y:{applied:32,online:true}}},
  events:[
    {at:0,kind:'read',preferred:'Y'},
    {at:1,kind:'online',replica:'Y',online:false},
    {at:1,kind:'read',preferred:'X'},
    {at:1,kind:'apply',replica:'X',version:32},
    {at:1,kind:'read',preferred:'X'},
  ],
};

test('练习用实际日志覆盖下限、陈旧读、改道、等待与不可用', () => {
  const exercise = codingExercises.find(item => item.id===replicaReadExerciseId);
  assert.equal(exercise.links.lesson, '#/learn/cs-distributed/cs-distributed-read-guarantees');
  assert.equal(exercise.links.graph, '#/map/node/n-cs-distributed-read-guarantees');
  assert.equal(exercise.links.lab, '#/experiments/replicaRead');
  assert.match(exercise.starters.javascript, /^function solve\(input\)/u);
  assert.match(exercise.starters.python, /^def solve\(input\):/u);
  for (const {input,expected,label} of exercise.cases) {
    assert.deepEqual(replicaReadTrace(input)?.reads,expected,label);
  }
});

test('预设与自定义日志可在工作台重放相同输入及读取结果', () => {
  const configs = ['lag','switch','offline'].flatMap(scenario =>
    ['nearby','own','session'].map(policy => ({scenario,policy})));
  for (const config of [...configs,custom]) {
    const token = encodeReplicaReadConfig(config);
    assert.ok(token && !token.includes('/'));
    assert.deepEqual(decodeReplicaReadConfig(token),config);
    assert.equal(replicaReadCodingHref(config),'#/code/replica-read-replay/trace/'+token);
    const result = replicaReadCodingCase(token);
    const plan = replicaReadPlan(config);
    assert.deepEqual(result.input,plan.input);
    assert.deepEqual(result.expected,plan.reads);
    assert.equal(result.replay.href,'#/experiments/replicaRead/replay/'+token);
    const markup = codingWorkspacePage(replicaReadExerciseId,true,token);
    assert.ok(markup.includes('data-coding-sample="'+token+'"'));
    assert.ok(markup.includes('data-code-run="lab">运行本次副本读取日志'));
    assert.ok(markup.includes('href="'+result.replay.href+'"'));
  }
  assert.deepEqual(replicaReadCodingCase(encodeReplicaReadConfig(custom)).expected, [
    {at:0,preferred:'Y',status:'read',replica:'Y',version:32,required:null},
    {at:1,preferred:'X',status:'wait',replica:null,version:null,required:32},
    {at:1,preferred:'X',status:'read',replica:'X',version:32,required:32},
  ]);
});

test('非法链接可以回到普通练习', () => {
  for (const token of ['lag.invalid','offline.own\n','custom.%7Bbad','custom.%7B%7D',undefined]) {
    assert.equal(replicaReadCodingCase(token),null);
    const markup = codingWorkspacePage(replicaReadExerciseId,true,token);
    assert.match(markup,/从应用版本选择可读副本/u);
    assert.doesNotMatch(markup,/data-code-run="lab"/u);
  }
  assert.equal(replicaReadCodingHref({scenario:'other',policy:'session'}),null);
});
