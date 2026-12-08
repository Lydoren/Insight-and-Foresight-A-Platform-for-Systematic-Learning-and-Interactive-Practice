import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { filterReferenceAudit } from '../src/content/coding-image-verification.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { mathCsModels } from '../src/labs/extension-math-cs.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

const prefix = 'n-cs-image-verification-';
const courseNode = slug => prefix + slug;

test('图像验收在矩阵、数字图像和图形采样之后，延伸到性能复验', () => {
  for (const [from, to, type] of [
    ['n-math-spectral-orthogonal-fit', courseNode('separable-border'), '前置'],
    ['n-cs-image-processing-border-and-denoise', courseNode('separable-border'), '前置'],
    ['n-cs-graphics-projection', courseNode('phase-and-reference'), '前置'],
    ['n-cs-graphics-evaluation-subpixel-sampling', courseNode('phase-and-reference'), '前置'],
    [courseNode('separable-border'), courseNode('phase-and-reference'), '前置'],
    [courseNode('phase-and-reference'), courseNode('partitioned-error'), '前置'],
    [courseNode('partitioned-error'), 'n-cs-graphics-evaluation-paired-cost', '应用'],
  ]) assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);
});

test('实验固定复制边界的角点与中心，同时保留旧课和新课各自的回程', () => {
  const lab = 'imageConvolution';
  const rows = labLessons(lab);
  assert.ok(rows.some(({ chapter }) => chapter.id === 'cs-image-processing-convolution-window'));
  const mapped = rows.find(({ chapter }) => chapter.id === 'cs-image-verification-partitioned-error');
  const actions = chapterActionLinks(mapped.course, mapped.chapter, { scope: 'computer' });
  assert.ok(actions.labs.some(({ href }) => href === filterReferenceAudit.links.lab));
  assert.ok(actions.code.some(({ id }) => id === filterReferenceAudit.id));
  const research = filterComputerExperiments(availableComputerExperiments(), 'research');
  assert.equal(research.find(item => item.id === lab).code, '#/code/filter-reference-audit');

  for (const frame of [0, 24]) {
    const readout = mathCsModels.imageConvolution({ kernel: 'smooth', contrast: 0, noise: 0 }, frame);
    assert.equal(readout.current, 32);
    assert.equal(readout.denominator, 9);
    assert.deepEqual(readout.neighborhood, [[32,32,32],[32,32,32],[32,32,32]]);
  }
  const steps = computerLearningPaths.find(item => item.id === 'research-image-verification').steps;
  assert.equal(steps.length, 12);
  assert.equal(steps.find(step => step.id === 'development').action[1], '#/computer-studio/project/image-tool');
  assert.equal(steps.at(-1).action[1], '#/code/filter-reference-audit');
});

test('两遍滤波独立复算所有判题数据与边框误差单位', () => {
  for (const { input, expected } of filterReferenceAudit.cases) {
    const { pixels, kernel, padding, candidate } = input;
    const height = pixels.length, width = pixels[0].length;
    const weights = kernel === 'box' ? [1, 1, 1] : [1, 2, 1];
    const inRange = (index, length) => index >= 0 && index < length;
    const clamp = (index, length) => Math.max(0, Math.min(length - 1, index));
    const weighted = (sequence, index) => weights.reduce((sum, weight, offset) => {
      const requested = index + offset - 1;
      const sample = padding === 'zero' && !inRange(requested, sequence.length)
        ? 0 : sequence[clamp(requested, sequence.length)];
      return sum + weight * sample;
    }, 0);
    const horizontal = pixels.map(row => row.map((_, col) => weighted(row, col)));
    const audit = { denominator: weights.reduce((sum, weight) => sum + weight, 0) ** 2,
      border: { count: 0, squaredError: 0 }, interior: { count: 0, squaredError: 0 }, firstMismatch: null };
    for (let row = 0; row < height; row += 1) {
      for (let col = 0; col < width; col += 1) {
        const delta = candidate[row][col] - weighted(horizontal.map(line => line[col]), row);
        const outer = row === 0 || row === height - 1 || col === 0 || col === width - 1;
        const target = outer ? audit.border : audit.interior;
        target.count += 1;
        target.squaredError += delta ** 2;
        if (delta !== 0) audit.firstMismatch ??= [row, col];
      }
    }
    assert.deepEqual(audit, expected);
  }
  const { border, denominator } = filterReferenceAudit.cases[0].expected;
  assert.equal(border.squaredError / (border.count * denominator ** 2), 17);
});
