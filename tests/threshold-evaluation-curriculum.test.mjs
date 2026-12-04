import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, knowledge, questions } from '../src/content/index.js';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerGraphEdges, computerLabIds } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { groupAuditCodingCase } from '../src/tools/grouped-validation-audit.js';

const labId = 'thresholdEvaluation';
const chapterId = 'data-evaluation-5';
const conceptId = 'n-data-evaluation-5';
const labHref = '#/experiments/' + labId;
const observation = labHref + '/from/' + conceptId;
const lessonHref = '#/learn/data-evaluation/' + chapterId;
const codeHref = '#/code/ticket-threshold-audit';
const getCourse = id => courses.find(course => course.id === id);
const evaluation = getCourse('data-evaluation');
const validation = getCourse('data-validation');

test('代价课程保留算例与 ROC 先修，并提供同一主题的内联实验和编程入口', () => {
  const chapter = evaluation.chapters.find(item => item.id === chapterId);
  const node = knowledge.find(item => item.id === conceptId);
  assert.equal(chapter.simulation, labId);
  assert.equal(node.experiment, labId);
  assert.ok(node.prerequisites.includes('n-data-evaluation-4'));
  assert.ok(chapter.body.some(paragraph => paragraph.includes('误报3×2=6，漏报2×10=20，总成本26')));
  assert.ok(chapter.body.some(paragraph => paragraph.includes('验证集') && paragraph.includes('独立测试集')));
  const costQuestion = questions.find(item => item.chapterId === chapterId && item.id.endsWith('-0'));
  assert.equal(costQuestion.choices[costQuestion.answer], '26');
  const actions = chapterActionLinks(evaluation, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0]?.href, observation);
  assert.ok(actions.code.some(item => item.href === codeHref));
  const exercise = codingExercises.find(item => item.id === 'ticket-threshold-audit');
  assert.equal(exercise.links.lab, labHref);
  assert.equal(exercise.links.lesson, lessonHref);
  assert.equal(exercise.links.graph, '#/map/node/' + conceptId);
});

test('独立检验和复查报告可回到分类实验，原有评估实验保留各自入口', () => {
  assert.deepEqual(labLessons(labId).map(({ chapter }) => chapter.id), [chapterId, 'validation-nested', 'validation-release']);
  for (const chapterId of ['validation-nested', 'validation-release']) {
    const node = 'a-' + chapterId;
    const chapter = validation.chapters.find(item => item.id === chapterId);
    const actions = chapterActionLinks(validation, chapter, { scope: 'computer' });
    assert.ok(actions.labs.some(item => item.href === labHref + '/from/' + node));
    assert.ok(computerGraphEdges.some(edge => edge.from === conceptId && edge.to === node));
  }
  const previous = [
    [evaluation, 'data-evaluation-4', 'roc', 'n-data-evaluation-4'],
    [validation, 'validation-folds', 'groupedValidation', 'a-validation-folds'],
    [getCourse('data-regression'), 'validation-split', 'split', 'd-validation-split'],
    [getCourse('data-logistic'), 'data-logistic-queue-classifier', 'reviewThreshold', 'n-data-logistic-queue-classifier'],
  ];
  for (const [course, id, lab, origin] of previous) {
    const chapter = course.chapters.find(item => item.id === id);
    const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
    assert.equal(actions.labs[0]?.href, '#/experiments/' + lab + '/from/' + origin);
  }
});

test('开发与数据目录和站内搜索都能按阈值、独立检验和混淆矩阵找到实验', async () => {
  assert.ok(computerLabIds.has(labId));
  const entries = availableComputerExperiments();
  const queries = ['阈值选择', '独立检验', '混淆矩阵', 'holdout'];
  for (const query of queries) {
    const entry = filterComputerExperiments(entries, 'build', query).find(item => item.id === labId);
    assert.equal(entry?.observation, observation, query);
    assert.equal(entry.chapter, lessonHref);
  }

  globalThis.document = { querySelector: () => null };
  try {
    const { searchPage, syncSearchRoute } = await import('../src/pages/tools.js');
    for (const query of queries) {
      syncSearchRoute('experiments', encodeURIComponent(query));
      assert.ok(searchPage().includes('href="' + labHref + '"'), query);
    }
  } finally {
    delete globalThis.document;
  }
});

test('分组课、图谱和固定测试集对照保持相同的预测规则与数字', () => {
  const folds = validation.chapters.find(chapter => chapter.id === 'validation-folds');
  const origin = knowledge.find(node => node.id === 'a-validation-folds');
  const groupedLab = '#/experiments/groupedValidation';
  const groupedLesson = '#/learn/data-validation/validation-folds';
  assert.equal(origin.experiment,'groupedValidation');
  assert.deepEqual(folds.prerequisiteChapters,['validation-split','clustering-scale']);
  assert.equal(folds.materials[0].href,groupedLab + '/replay/v1.controlled.record.0');
  assert.ok(validation.materials.some(material => material.url === 'https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data'));
  const entry = availableComputerExperiments().find(item => item.id === 'groupedValidation');
  assert.equal(entry.chapter,groupedLesson);
  assert.equal(entry.practice,'#/practice/concept/' + origin.id);
  const record = groupAuditCodingCase('v1.controlled.record.0');
  const object = groupAuditCodingCase('v1.controlled.object.0');
  assert.deepEqual(record.input.test,object.input.test);
  assert.ok(folds.body.some(paragraph => paragraph.includes(record.input.test.join('、'))));
  assert.ok(folds.body.some(paragraph => paragraph.startsWith('按记录划分使用') && paragraph.includes(record.expected.correct + '/' + record.expected.tested)));
  assert.ok(folds.body.some(paragraph => paragraph.startsWith('按对象划分使用') && paragraph.includes(object.expected.correct + '/' + object.expected.tested)));
  assert.match(folds.depth.scenario,/五折/u);
  assert.ok(folds.body.some(paragraph => paragraph.includes('得分只描述这组构造数据')));
});

test('科研路线按划分、评估、发布和复算推进，AI 路线保留模型训练演示', () => {
  const findPath = id => computerLearningPaths.find(path => path.id === id);
  const aiStep = findPath('ai-data').steps.find(step => step.id === 'ai');
  assert.equal(aiStep.action[1], '#/experiments/neuralBackprop');
  assert.ok(aiStep.resources.some(([, href]) => href === observation));
  const research = findPath('research-ai-data');
  const expectedOrder = [
    '#/experiments/groupedValidation',
    observation,
    '#/learn/data-validation/validation-release',
    '#/code/audit-repeatability',
  ];
  assert.deepEqual(research.steps.map(step => step.action?.[1]).filter(href => expectedOrder.includes(href)), expectedOrder);
  const splitStep = research.steps.find(step => step.id === 'discrete');
  assert.deepEqual(splitStep.resources.map(([,href])=>href),[
    '#/learn/data-validation/validation-folds', '#/code/group-split-audit',
  ]);
  assert.ok(splitStep.checks.some(check => check.includes('C2、C3、D2、D3')));
  const thresholdStep = research.steps.find(step => step.id === 'ai');
  assert.deepEqual(thresholdStep.resources.map(([, href]) => href), ['#/learn/data-validation/validation-nested', codeHref]);
  assert.ok(thresholdStep.checks.some(check => check.includes('网页') && check.includes('邮件')));
});
