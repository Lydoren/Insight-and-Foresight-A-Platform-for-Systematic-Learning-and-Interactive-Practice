import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { gradientBacktrackStep } from '../src/content/coding-gradient-backtrack.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerModuleById } from '../src/content/computer-roadmap.js';
import { courses, questions } from '../src/content/index.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';

const courseId = 'data-training-reproduction';
const mathCourse = courses.find(course => course.id === 'math-gradient-methods');
const trainingCourse = courses.find(course => course.id === courseId);
const [fit, compare, holdout] = trainingCourse.chapters;
const mathChapter = mathCourse.chapters.find(chapter => chapter.id.endsWith('-backtracking'));
const labHref = '#/experiments/gradientBacktrack/from/n-' + mathChapter.id;
const codeHref = '#/code/' + gradientBacktrackStep.id;
const projectHref = '#/computer-studio/project/prediction';
const concept = chapter => computerConceptFocus(chapter.concepts[0]);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10, String(actual));
const round = n => Math.floor(n * 1e6 + 0.5) / 1e6;

test('用二次函数的显式步长上界独立核对全部判题样本', () => {
  assert.equal(gradientBacktrackStep.cases.length, 8);
  for (const { label, input, expected } of gradientBacktrackStep.cases) {
    const { point: [x, y], kappa, initialStep, armijo, shrink } = input;
    const loss = (p, q) => (p ** 2 + kappa * q ** 2) / 2;
    const slopeSquared = x ** 2 + kappa ** 2 * y ** 2;
    const curvature = x ** 2 + kappa ** 3 * y ** 2;
    if (slopeSquared === 0) {
      assert.deepEqual(expected, { step: 0, next: [x, y], loss: 0, rejected: [] }, label);
      continue;
    }
    // For a positive trial, expanding the quadratic and dividing by the trial yields this bound.
    const latestAcceptable = 2 * (1 - armijo) * slopeSquared / curvature;
    const attempts = Array.from({ length: 24 }, (_, index) => initialStep * shrink ** index);
    const acceptedAt = attempts.findIndex(trial => trial <= latestAcceptable);
    const step = attempts[acceptedAt];
    const next = step === undefined ? [x, y] : [x * (1 - step), y * (1 - kappa * step)];
    assert.deepEqual(expected, {
      step: step === undefined ? null : round(step),
      next: next.map(round),
      loss: round(loss(...next)),
      rejected: attempts.slice(0, step === undefined ? attempts.length : acceptedAt).map(round),
    }, label);
  }
});

test('课程程序还原三个候选的原单位读数，独立复验手算样本', () => {
  let values;
  runInNewContext(compare.code, { console: { log: output => { values = output; } } });
  assert.equal(values.length, 3);
  for (const [index, rate] of [0.05, 0.2, 0.6].entries()) {
    const candidate = values[index];
    const trainLoss = (rate - 1) ** 2 / 2;
    close(candidate.rate, rate);
    close(candidate.slope, rate);
    close(candidate.trainingLoss, trainLoss);
    close(candidate.predictions[0], 10 - 4 * rate);
    close(candidate.predictions[1], 10 + 4 * rate);
    close(candidate.validationMae, 4 - 4 * rate);
  }
  const best = Array.from(values).sort((a, b) => a.validationMae - b.validationMae)[0];
  assert.equal(best.rate, 0.6);
  const sample = [[5,14], [6,16]];
  close(sample.reduce((sum, [x, actual]) => sum + Math.abs(10 + 2 * best.slope * (x - 2) - actual), 0) / sample.length, 0.8);
  close(sample.reduce((sum, [, actual]) => sum + Math.abs(10 - actual), 0) / sample.length, 5);
  assert.match(holdout.depth.steps.join(' '), /0\.8 分钟.*5 分钟.*0\.764 分钟.*10\.833 分钟/u);
  assert.equal(questions.filter(item => [fit.id, compare.id, holdout.id].includes(item.chapterId)).length, 6);
});

test('课程与图谱串联数值回溯、固定变换、模型选择和独立复验', () => {
  const actions = chapterActionLinks(mathCourse, mathChapter, { scope: 'computer' });
  assert.ok(actions.labs.some(item => item.href === labHref));
  assert.ok(actions.code.some(item => item.href === codeHref));
  const fitActions = chapterActionLinks(trainingCourse, fit, { scope: 'computer' });
  const holdoutActions = chapterActionLinks(trainingCourse, holdout, { scope: 'computer' });
  assert.ok(fitActions.labs.some(item => item.href === '#/experiments/trainingImputer/from/' + fit.concepts[0]));
  assert.ok(holdoutActions.labs.some(item => item.href === '#/experiments/groupedValidation/from/' + holdout.concepts[0]));
  const idSet = entries => new Set(entries.map(({ node }) => node.id));
  assert.ok(idSet(concept(compare).prerequisites).has('n-' + mathChapter.id));
  assert.ok(idSet(concept(compare).prerequisites).has(fit.concepts[0]));
  assert.ok(idSet(concept(compare).successors).has(holdout.concepts[0]));
  assert.ok(idSet(concept(holdout).related).has('n-data-model-monitoring-visible-labels'));
  assert.ok(idSet(concept(holdout).related).has('k-testing-reproduction'));
  const dependencies = new Set();
  const route = computerLearningPaths.find(path => path.id === 'prediction-training');
  for (const step of route.steps) {
    for (const required of computerModuleById.get(step.id).prerequisites) assert.ok(dependencies.has(required), step.id + ' → ' + required);
    dependencies.add(step.id);
  }
  assert.equal(route.steps.find(step => step.id === 'scientific-computing').action[1], labHref);
  assert.equal(route.steps.at(-1).action[1], projectHref);
  assert.ok(route.steps.at(-1).resources.some(([, href]) => href === '#/learn/' + courseId + '/' + holdout.id));
});
