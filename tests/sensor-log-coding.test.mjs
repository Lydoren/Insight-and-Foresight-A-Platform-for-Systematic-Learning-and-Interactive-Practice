import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  decodeSensorLogCase, encodeSensorLogCase, sensorLogCodingCase, sensorLogCodingHref, sensorLogExerciseId,
} from '../src/tools/coding-lab-bridge.js';
import { sensorAuditResult, sensorDefaultConfig } from '../src/tools/sensor-log.js';

const exercise = codingExercises.find(item => item.id === sensorLogExerciseId);

test('代码题的独立手算结果覆盖时间边界、优先级和有符号毫伏舍入', () => {
  assert.equal(exercise.links.lesson,'#/learn/cs-embedded/cs-embedded-greenhouse-logger-case');
  assert.equal(exercise.links.graph,'#/map/node/n-cs-embedded-greenhouse-logger-case');
  assert.equal(exercise.links.lab,'#/computer-studio/project/sensor');
  assert.match(exercise.starters.javascript,/^function solve\(input\)/u);
  assert.match(exercise.starters.python,/^def solve\(input\):/u);
  for (const fixture of exercise.cases) {
    assert.deepEqual(sensorAuditResult(fixture.input),fixture.expected,fixture.label);
  }
});

test('代码与项目单链接保留原行顺序、零值、有符号参数和归并结果', () => {
  for (const { input,expected } of exercise.cases) {
    const token = encodeSensorLogCase(input);
    assert.match(token,/^v1(?:\.(?:0|-?[1-9a-z][0-9a-z]*))+$/u);
    assert.deepEqual(decodeSensorLogCase(token),input);
    assert.equal(sensorLogCodingHref(input),'#/code/sensor-log-audit/trace/'+token);
    const record = sensorLogCodingCase(token);
    assert.deepEqual(record.input,input);
    assert.deepEqual(record.expected,expected);
    assert.equal(record.replay.href,'#/computer-studio/project/sensor/'+token);
    const markup = codingWorkspacePage(sensorLogExerciseId,true,token);
    assert.ok(markup.includes('data-coding-sample="'+token+'"'));
    assert.ok(markup.includes('data-code-run="lab">运行本次传感器日志'));
    assert.ok(markup.includes('href="'+record.replay.href+'"'));
  }
});

test('超过共享行数上限的日志可打开普通练习', () => {
  const input = {config:sensorDefaultConfig,samples:Array.from({length:128}, (_,index) => [index,0])};
  const token = encodeSensorLogCase(input);
  assert.ok(token.length<2048);
  assert.deepEqual(decodeSensorLogCase(token),input);
  input.samples.push([128,0]);
  assert.equal(encodeSensorLogCase(input),null);
  assert.equal(sensorLogCodingHref(input),'#/code/sensor-log-audit');
  assert.equal(decodeSensorLogCase(token+'.3k.0'),null);
  const markup = codingWorkspacePage(sensorLogExerciseId);
  assert.match(markup,/核对传感器日志中的掉样与标定值/u);
  assert.doesNotMatch(markup,/data-code-run="lab"/u);
});

test('拒绝越界、非规范数字、损坏字段和过长快照', () => {
  const good = encodeSensorLogCase(exercise.cases[0].input);
  const invalid = [
    undefined, 'v2'+good.slice(2), good.replace(/^v1\.0\./u,'v1.-0.'),
    good.replace(/^v1\.0\./u,'v1.00.'), good.toUpperCase(), good+'\n', good+'.0',
    'v1.0.'+'0'.repeat(2048), 'v1.0.0.0.0.0.0.0.0.0',
  ];
  for (const token of invalid) {
    assert.equal(decodeSensorLogCase(token),null);
    assert.equal(sensorLogCodingCase(token),null);
  }
  const input = {config:{...sensorDefaultConfig,toleranceMs:10},samples:[[0,0]]};
  assert.equal(encodeSensorLogCase(input),null);
  assert.equal(sensorLogCodingHref(input),'#/code/sensor-log-audit');
});
