import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { courses } from '../src/content/index.js';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { labLessons } from '../src/labs/course-labs.js';

function exercise(courseId, chapterId, expression) {
  const code = courses.find(course => course.id === courseId).chapters.find(chapter => chapter.id === chapterId).code;
  return JSON.parse(runInNewContext(code + '\nJSON.stringify(' + expression + ')', { console: { log() {} } }));
}

test('课内标定示例由独立结果复算斜率、正交残差、留出误差和重复输入', () => {
  const course = 'math-qr-calibration';
  const chapter = course + '-orthogonalize-and-solve';
  const result = exercise(course, chapter, 'fitCalibration([0, 1, 2], [1, 2, 2])');
  assert.equal(result.status, 'fit');
  assert.ok(Math.abs(result.offset - 7 / 6) < 1e-12);
  assert.ok(Math.abs(result.slope - 1 / 2) < 1e-12);
  const [left, middle, right] = result.residuals;
  assert.ok(Math.abs(left + middle + right) < 1e-12);
  assert.ok(Math.abs(middle + 2 * right) < 1e-12);
  assert.ok(Math.abs(2.8 - result.offset - 3 * result.slope - 2 / 15) < 1e-12);
  assert.equal(exercise(course, chapter, 'fitCalibration([1, 1, 1], [1, 2, 2])').status, 'rank-uncertain');
});

test('课内回溯示例拒绝三种过量步长，复查接受点和已到最小值', () => {
  const course = 'math-gradient-methods';
  const chapter = course + '-backtracking';
  const result = exercise(course, chapter, 'gradientStep([0, 1])');
  assert.equal(result.status, 'accepted');
  assert.deepEqual(result.point, [0, 0]);
  assert.deepEqual(result.attempts.map(({ step, loss, accepted }) => [step, loss, accepted]),
    [[1, 196, false], [0.5, 36, false], [0.25, 4, false], [0.125, 0, true]]);
  assert.equal(exercise(course, chapter, 'gradientStep([0, 0])').status, 'stationary');
});

test('数学工作流保留课程先修和独立的可视化实验回程', () => {
  for (const [chapterId, labId, prerequisite] of [
    ['math-qr-calibration-design-and-residual', 'leastSquares', 'n-math-spectral-orthogonal-fit'],
    ['math-gradient-methods-curvature-and-step', 'surfaceGradient', 'n-math-multivariable-gradient-direction'],
  ]) {
    assert.ok(computerGraphEdges.some(edge => edge.from === prerequisite && edge.to === 'n-' + chapterId && edge.type === '前置'));
    const { course, chapter } = labLessons(labId).find(item => item.chapter.id === chapterId);
    assert.ok(chapterActionLinks(course, chapter, { scope: 'computer' }).labs.some(lab =>
      lab.href === '#/experiments/' + labId + '/from/n-' + chapterId));
  }
});

test('每条已发布目标路线在目标选择栏有明确入口', async () => {
  const previous = globalThis.document;
  globalThis.document = { querySelector: () => null };
  try {
    const { computerGoalPage } = await import('../src/pages/computer-goal.js');
    const picker = computerGoalPage('numerical-calibration').match(/<nav aria-label="学习目标">[\s\S]*?<\/nav>/u)?.[0];
    assert.ok(picker);
    const routes = [...picker.matchAll(/href="#\/computer\/path\/([\w-]+)"/gu)].map(([, id]) => id);
    assert.equal(routes.length, computerLearningPaths.length);
    assert.deepEqual(new Set(routes), new Set(computerLearningPaths.map(path => path.id)));
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});
