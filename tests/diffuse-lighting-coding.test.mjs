import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import {
  diffuseLightingCodingCase, diffuseLightingCodingHref, diffuseLightingExerciseId,
} from '../src/tools/coding-lab-bridge.js';
import {
  decodeDiffuseLightingConfig, diffuseLightingPlan, diffuseLightingPresets, diffuseResult, encodeDiffuseLightingConfig,
} from '../src/tools/diffuse-lighting.js';

test('手算光照例覆盖方向归一化、低亮度编码和半格舍入', () => {
  const exercise = codingExercises.find(item => item.id===diffuseLightingExerciseId);
  assert.equal(exercise.links.lesson,'#/learn/cs-graphics/cs-graphics-diffuse-lighting');
  assert.equal(exercise.links.graph,'#/map/node/n-cs-graphics-diffuse-lighting');
  assert.equal(exercise.links.lab,'#/experiments/diffuseLighting');
  assert.match(exercise.starters.javascript,/^function solve\(input\)/u);
  assert.match(exercise.starters.python,/^def solve\(input\):/u);
  for (const { input, expected, label } of exercise.cases) {
    assert.deepEqual(diffuseResult(input),expected,label);
  }
});

test('实验链接把同一法向、光线方向、底色和强度交给代码工作台', () => {
  const configs = [...diffuseLightingPresets.map(preset => preset.config),
    {normalAngle:30, lightAngle:-35, strength:60, material:'amber'},
    {normalAngle:-90, lightAngle:180, strength:45, material:'white'}];
  for (const config of configs) {
    const token = encodeDiffuseLightingConfig(config);
    assert.deepEqual(decodeDiffuseLightingConfig(token),config);
    assert.equal(diffuseLightingCodingHref(config),'#/code/diffuse-lighting/trace/'+token);
    const record = diffuseLightingCodingCase(token);
    const plan = diffuseLightingPlan(config);
    assert.deepEqual(record.input,plan.input);
    assert.deepEqual(record.expected,{linearMilli:plan.shading.linear.map(c=>Math.floor(c*1000+0.5)),rgb:plan.shading.srgb});
    assert.equal(record.replay.href,'#/experiments/diffuseLighting/replay/'+token);
    const markup = codingWorkspacePage(diffuseLightingExerciseId,true,token);
    assert.ok(markup.includes('data-coding-sample="'+token+'"'));
    assert.ok(markup.includes('data-code-run="lab">运行本次光照输入'));
    assert.ok(markup.includes('href="'+record.replay.href+'"'));
  }
  assert.deepEqual(diffuseLightingCodingCase('0.60.100.slate').expected,{linearMilli:[125,250,400],rgb:[99,137,170]});
});

test('非法光照快照不显示同组执行控件，普通题目仍可使用', () => {
  for (const token of ['0.60.100.slate\n','-0.60.100.slate','91.60.100.slate','0.181.100.slate','0.60.101.slate','0.60.100.unlisted',undefined]) {
    assert.equal(diffuseLightingCodingCase(token),null);
    const rendered = codingWorkspacePage(diffuseLightingExerciseId,true,token);
    assert.match(rendered,/从表面法向算出漫反射颜色/u);
    assert.doesNotMatch(rendered,/data-code-run="lab"/u);
  }
  assert.equal(diffuseLightingCodingHref({normalAngle:0,lightAngle:0,strength:-1,material:'slate'}),null);
});
