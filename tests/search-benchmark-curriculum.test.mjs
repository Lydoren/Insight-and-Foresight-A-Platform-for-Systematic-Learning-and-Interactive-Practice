import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, questions } from '../src/content/index.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerModuleById } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

const course = courses.find(item => item.id === 'cs-research-methods');
const measurementId = 'cs-research-methods-measurement';
const concept = 'n-' + measurementId;
const experiment = '#/experiments/searchBenchmark/from/' + concept;
const code = '#/code/paired-timing';

test('从顺序与二分查找进入研究实验，测量章保留真实先修与同组汇总代码', () => {
  const measurement = course.chapters.find(item => item.id === measurementId);
  assert.equal(measurement.simulation, 'searchBenchmark');
  const node = knowledge.find(item => item.id === concept);
  assert.equal(node.experiment, 'searchBenchmark');
  assert.ok(node.prerequisites.includes('n-cs-research-methods-baseline'));
  const actions = chapterActionLinks(course, measurement, { scope: 'computer' });
  assert.equal(actions.labs[0].href, experiment);
  assert.equal(actions.code[0].href, code);
  const pairedTiming = codingExercises.find(item => item.id === 'paired-timing');
  assert.equal(pairedTiming.links.lab, '#/experiments/searchBenchmark');
  assert.equal(pairedTiming.links.graph, '#/map/node/' + concept);
  const algorithms = courses.find(item => item.id === 'cs-algorithms');
  const search = algorithms.chapters.find(item => item.id === 'binary-search');
  const searchLabs = chapterActionLinks(algorithms, search, { scope: 'computer' }).labs;
  assert.equal(searchLabs[0].id, 'binary');
  assert.ok(searchLabs.some(lab => lab.href === '#/experiments/searchBenchmark/from/k-binary-search'));
});

test('复现台从算法目录、研究模块和最终报告章节均可到达', () => {
  const entries = availableComputerExperiments();
  for (const query of ['查找性能', '配对计时', '构建成本', 'paired timing']) {
    const entry = filterComputerExperiments(entries, 'algorithm', query).find(item => item.id === 'searchBenchmark');
    assert.equal(entry?.observation, experiment, query);
    assert.equal(entry.chapter, '#/learn/cs-research-methods/' + measurementId);
  }
  assert.equal(computerModuleById.get('research').labId, 'searchBenchmark');
  const related = labLessons('searchBenchmark');
  const comparisonId = 'cs-amortized-structures-benchmark-worst-and-total';
  assert.deepEqual(related.map(({ chapter }) => chapter.id),
    [measurementId, 'binary-search', 'cs-research-methods-reproduction', 'cs-research-methods-claims', comparisonId]);
  const comparison = related.find(({ chapter }) => chapter.id === comparisonId);
  assert.ok(chapterActionLinks(comparison.course, comparison.chapter, { scope: 'computer' }).labs
    .some(lab => lab.href === '#/experiments/searchBenchmark/from/n-' + comparisonId));
});

test('算法研究按核对、采集、复跑和汇总推进', () => {
  const path = computerLearningPaths.find(item => item.id === 'research-algorithms');
  const evidenceActions = path.steps.map(step => step.action?.[1]).filter(Boolean);
  const expectedOrder = [
    '#/algorithm-workbench/search',
    experiment,
    '#/learn/cs-research-methods/cs-research-methods-reproduction',
    code,
  ];
  assert.deepEqual(evidenceActions.filter(href => expectedOrder.includes(href)), expectedOrder);
});

test('课内例题的负号与配对练习一致，构建成本可能翻转结论', () => {
  const measurement = course.chapters.find(item => item.id === measurementId);
  const timing = questions.find(item => item.chapterId === measurementId && item.prompt.includes('B−A'));
  assert.match(measurement.formula, /方案 B 耗时 − 基线 A 耗时/u);
  assert.equal(timing.choices[timing.answer], '−2 ms');
  assert.ok(measurement.depth.steps.some(step => step.includes('30+6−8=28 ms')));
  const repro = course.chapters.find(item => item.id === 'cs-research-methods-reproduction');
  assert.ok(repro.body.some(paragraph => paragraph.includes('用原始时间重新计算同一份报告')));
});
