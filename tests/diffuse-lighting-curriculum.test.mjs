import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';

const chapterId = 'cs-graphics-diffuse-lighting';
const concept = 'n-' + chapterId;
const graphicCourse = courses.find(item => item.id === 'cs-graphics');
const chapter = graphicCourse.chapters.find(item => item.id === chapterId);

test('光照章接在深度与线性颜色之后，承接点积并连接图像颜色编码', () => {
  assert.deepEqual(graphicCourse.chapters.slice(-3).map(item => item.id), [
    'cs-graphics-depth-and-color', chapterId, 'cs-graphics-exhibit-visibility-case',
  ]);
  assert.equal(chapter.simulation, 'diffuseLighting');
  assert.deepEqual(chapter.prerequisiteChapters, ['cs-graphics-depth-and-color']);
  const node = knowledge.find(item => item.id === concept);
  assert.equal(node.chapterId, chapter.id);
  assert.equal(node.experiment, chapter.simulation);
  assert.deepEqual(node.prerequisites, ['k-vector-dot', 'n-cs-graphics-depth-and-color']);
  assert.ok(edges.some(({from,to,type}) => from === 'n-cs-graphics-depth-and-color'
    && to === 'n-cs-graphics-exhibit-visibility-case' && type === '前置'));
  assert.ok(edges.some(({from,to,type}) => from === concept
    && to === 'n-cs-image-processing-pixel-and-intensity' && type === '应用'));
  assert.ok(graphicCourse.materials.some(item => item.url === 'https://www.w3.org/TR/css-color-4/#color-conversion-code'));
});

test('课内三题覆盖方向归一化、背光和默认颜色，逐通道核对量化', () => {
  const answerChoices = questions.filter(item => item.chapterId === chapterId)
    .map(question => question.choices[question.answer]);
  const factor = 4 / Math.hypot(3, 4);
  assert.equal(answerChoices[0], String(factor));
  assert.equal(Math.max(0, Math.cos(2 * Math.PI / 3)), 0);
  assert.equal(answerChoices[1], '都为 0');

  const base = [0.25, 0.5, 0.8];
  const linear = base.map(channel => channel / 2);
  const display = linear.map(channel => Math.round(255 * (1.055 * channel ** (5 / 12) - 0.055)));
  assert.deepEqual(linear, [0.125, 0.25, 0.4]);
  assert.deepEqual(display, [99, 137, 170]);
  assert.equal(answerChoices[2], '线性 (' + linear.join(', ') + ')，字节 (' + display.join(', ') + ')');
  assert.ok(chapter.depth.steps.some(line => line.includes('(99, 137, 170)')));
});
