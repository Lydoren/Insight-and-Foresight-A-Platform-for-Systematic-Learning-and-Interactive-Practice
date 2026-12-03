import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { depthBufferCodingCase, depthBufferCodingHref, depthBufferExerciseId } from '../src/tools/coding-lab-bridge.js';
import {
  decodeDepthBufferConfig, depthBufferPlan, encodeDepthBufferConfig, replayDepthBuffer,
} from '../src/tools/depth-buffer.js';

test('代码题手算案例与片元模型的精确分数、索引和计数一致', () => {
  const exercise = codingExercises.find(item => item.id===depthBufferExerciseId);
  assert.equal(exercise.links.lesson,'#/learn/cs-graphics/cs-graphics-depth-and-color');
  assert.equal(exercise.links.graph,'#/map/node/n-cs-graphics-depth-and-color');
  assert.equal(exercise.links.lab,'#/experiments/depthBuffer');
  assert.match(exercise.starters.javascript,/^function solve\(input\)/u);
  assert.match(exercise.starters.python,/^def solve\(input\):/u);
  for (const { input, expected, label } of exercise.cases) {
    const { pixels, passed, rejected } = replayDepthBuffer(input);
    assert.deepEqual({pixels,passed,rejected},expected,label);
    assert.equal(passed+rejected,input.fragments.length,label);
  }
});

test('同组代码链接和回放还原三个场景、规则、顺序与自定义顶点深度', () => {
  const configs = ['layers','cross','ties'].flatMap(scene =>
    ['less','lequal','off'].flatMap(rule => ['AB','BA'].map(order => ({scene,rule,order}))));
  configs.push({scene:'cross',rule:'less',order:'BA',depths:[[0,8,3],[13,4,12]]});
  for (const config of configs) {
    const token = encodeDepthBufferConfig(config);
    assert.equal(depthBufferCodingHref(config),'#/code/depth-buffer-replay/trace/'+token);
    const linked = depthBufferCodingCase(token);
    const plan = depthBufferPlan(decodeDepthBufferConfig(token));
    assert.deepEqual(linked.input,plan.input);
    assert.deepEqual(linked.expected,plan.result);
    assert.equal(linked.replay.href,'#/experiments/depthBuffer/replay/'+token);
    const markup = codingWorkspacePage(depthBufferExerciseId,true,token);
    assert.ok(markup.includes('data-coding-sample="'+token+'"'));
    assert.ok(markup.includes('data-code-run="lab">运行本次片元序列'));
    assert.ok(markup.includes('href="'+linked.replay.href+'"'));
  }
});

test('损坏的片元短链仍能打开普通练习', () => {
  for (const token of ['cross.less.BA\n','cross.less.AB.0-8-3-17-4-12','layers.off.CB','missing',undefined]) {
    assert.equal(depthBufferCodingCase(token),null);
    const rendered = codingWorkspacePage(depthBufferExerciseId,true,token);
    assert.match(rendered,/逐像素比较深度并决定遮挡/u);
    assert.doesNotMatch(rendered,/data-code-run="lab"/u);
  }
  assert.equal(depthBufferCodingHref({scene:'cross',rule:'less',order:'BA',depths:[[0],[10]]}),null);
});
