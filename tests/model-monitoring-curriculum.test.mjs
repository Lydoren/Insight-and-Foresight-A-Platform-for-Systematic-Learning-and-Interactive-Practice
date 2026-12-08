import { test } from 'node:test';
import assert from 'node:assert/strict';
import { courses } from '../src/content/index.js';
import { delayedLabelMonitor } from '../src/content/coding-model-monitoring.js';
import { computerGraphEdges, computerKnowledgeIds } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

const prefix = 'data-model-monitoring-';
const firstNode = 'n-' + prefix + 'visible-labels';
const intervalNode = 'n-data-prediction-intervals-coverage-and-width';
const chapter = slug => courses.find(item => item.id === 'data-model-monitoring').chapters.find(item => item.id === prefix + slug);

test('知识图谱把离线漂移、预测区间和分组误差接到上线监测，并保留发布后的应用关系', () => {
  const relations = [
    ['a-validation-drift', firstNode, '前置'],
    [intervalNode, firstNode, '前置'],
    ['n-data-model-explanation-slice-errors', firstNode, '前置'],
    [firstNode, 'n-' + prefix + 'slice-evidence', '前置'],
    ['n-' + prefix + 'slice-evidence', 'n-' + prefix + 'shadow-and-fallback', '前置'],
  ];
  for (const [from, to, type] of relations) {
    assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);
  }
  assert.ok(computerGraphEdges.some(edge => edge.from === 'n-' + prefix + 'shadow-and-fallback' && edge.to === 'n-cs-api-delivery-release'));
  assert.ok(!computerKnowledgeIds.has('n-data-operations-drift'));
});

test('同一个残差实验精确返回不同课节，编程与研究专题保留同一任务', () => {
  const lab = 'residualMonitor';
  const lesson = labLessons(lab).find(entry => entry.chapter.id === prefix + 'slice-evidence');
  assert.equal(lesson.chapter, chapter('slice-evidence'));
  const actions = chapterActionLinks(lesson.course, lesson.chapter, { scope: 'computer' });
  assert.ok(actions.labs.some(action => action.href === delayedLabelMonitor.links.lab));
  assert.ok(actions.code.some(action => action.id === delayedLabelMonitor.id));

  const research = filterComputerExperiments(availableComputerExperiments(), 'research');
  assert.equal(research.find(item => item.id === lab).observation, '#/experiments/' + lab + '/from/' + firstNode);
  assert.equal(research.find(item => item.id === lab).code, '#/code/delayed-label-monitor');
  assert.ok(research.find(item => item.id === 'intervalCoverage').chapter.startsWith('#/learn/data-prediction-intervals/'));
  const steps = computerLearningPaths.find(item => item.id === 'monitor-live-model').steps;
  assert.equal(steps.length, 10);
  assert.deepEqual(steps.at(-1).action, ['回放延迟标签与窗口报警', '#/experiments/' + lab + '/from/' + firstNode]);
  assert.ok(steps.at(-1).resources.some(([, href]) => href === '#/code/delayed-label-monitor'));
});

test('延迟标签样例核对分组分母、阈值相等、分钟零以及仍待到的结果', () => {
  for (const { input: fixture, expected } of delayedLabelMonitor.cases) {
    const actual = ['web', 'mail'].map(channel => {
      const issued = fixture.rows.filter(row => row.channel === channel && row.issuedAt <= fixture.asOf);
      const available = issued.filter(row => Number.isInteger(row.labelAt) && row.labelAt <= fixture.asOf);
      const absError = available.reduce((total, row) => total + Math.abs(row.actual - row.prediction), 0);
      let decision = 'await-labels';
      if (available.length >= fixture.minLabels) {
        decision = absError / available.length > fixture.limit ? 'review' : 'keep-watch';
      }
      return { channel, issued: issued.length, labeled: available.length,
        pending: issued.length - available.length, absError, decision };
    });
    assert.deepEqual(actual, expected);
  }
});
