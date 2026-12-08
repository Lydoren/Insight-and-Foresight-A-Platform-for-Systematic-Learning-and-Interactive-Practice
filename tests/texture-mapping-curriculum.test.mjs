import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { perspectiveUvSample } from '../src/content/coding-texture-mapping.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import {
  evaluatePerspectiveUv, perspectiveUvCodingCase, perspectiveUvCodingHref, uvExperimentConfig, uvSample,
} from '../src/labs/perspective-uv.js';

test('图形学投影与裁剪接到纹理课程、实验、代码和渲染项目', () => {
  const prefix = 'n-cs-texture-mapping-';
  for (const [from, to, type] of [
    ['n-cs-graphics-projection', prefix + 'screen-weights', '前置'],
    ['n-cs-graphics-near-clipping', prefix + 'screen-weights', '前置'],
    ['n-cs-graphics-triangle-rasterization', prefix + 'screen-weights', '前置'],
    [prefix + 'screen-weights', prefix + 'perspective-interpolation', '前置'],
    [prefix + 'perspective-interpolation', prefix + 'texel-sampling', '前置'],
    ['n-cs-image-processing-sampling-artifacts', prefix + 'texel-sampling', '前置'],
    [prefix + 'texel-sampling', prefix + 'render-audit', '前置'],
    [prefix + 'render-audit', 'n-cs-graphics-evaluation-reproducible-report', '应用'],
    [prefix + 'texel-sampling', 'n-cs-image-verification-phase-and-reference', '应用'],
  ]) assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);

  const route = computerLearningPaths.find(path => path.id === 'render-stage');
  assert.equal(route.steps.length, 9);
  assert.equal(route.steps.find(step => step.id === 'graphics').action[1], perspectiveUvSample.links.lab);
  assert.equal(route.steps.find(step => step.id === 'development').action[1], '#/computer-studio/project/render-stage');
});

test('透视插值课、实验与编码入口使用同一个知识点地址', () => {
  const { course, chapter } = labLessons('perspectiveUv').find(({ chapter }) =>
    chapter.id === 'cs-texture-mapping-perspective-interpolation');
  const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0].href, perspectiveUvSample.links.lab);
  assert.equal(actions.code[0].href, '#/code/perspective-uv-sample');
  assert.equal(perspectiveUvSample.links.lesson, '#/learn/' + course.id + '/' + chapter.id);
});

test('用独立的属性分子和透视分母复算纹理题，先定位纹素再舍入', () => {
  for (const { input, expected } of perspectiveUvSample.cases) {
    const { weights, w, uv, size } = input;
    const divisor = weights.reduce((total, factor, index) => total + factor / w[index], 0);
    const affine = [0,1].map(axis => uv.reduce((total, point, index) => total + weights[index] * point[axis], 0));
    const corrected = [0,1].map(axis =>
      uv.reduce((total, point, index) => total + weights[index] * point[axis] / w[index], 0) / divisor);
    const round = value => Math.floor(value * 1e6 + 0.5) / 1e6;
    const real = {
      affineUv: affine.map(round),
      perspectiveUv: corrected.map(round),
      texel: corrected.map((value, axis) => Math.min(size[axis] - 1, Math.max(0, Math.floor(value * size[axis])))),
    };
    assert.deepEqual(real, expected);
  }
  const roundedBoundary = perspectiveUvSample.cases.find(item => item.label === '输出舍入前完成纹素定位');
  assert.deepEqual(roundedBoundary.expected.perspectiveUv, [0.5,0.25]);
  assert.deepEqual(roundedBoundary.expected.texel, [3,1]);
});

test('实验默认像素能交给同一题目，回放保留像素、深度与步骤', () => {
  const probe = uvExperimentConfig([1,2,4], [94,90]);
  const defaultCase = perspectiveUvSample.cases[0];
  assert.deepEqual(uvSample(probe), defaultCase.input);
  assert.deepEqual(evaluatePerspectiveUv(defaultCase.input), defaultCase.expected);
  for (const { input, expected } of perspectiveUvSample.cases) assert.deepEqual(evaluatePerspectiveUv(input), expected);
  const token = perspectiveUvCodingHref(probe, 2).split('/').at(-1);
  const linked = perspectiveUvCodingCase(token);
  assert.deepEqual(linked.input, defaultCase.input);
  assert.deepEqual(linked.expected, defaultCase.expected);
  assert.equal(linked.replay.href, '#/experiments/perspectiveUv/replay/v1.4.8.94.90/2');
});
