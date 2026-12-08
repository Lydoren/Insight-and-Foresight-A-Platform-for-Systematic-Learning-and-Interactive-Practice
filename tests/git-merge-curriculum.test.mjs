import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';

const engineering = courses.find(course => course.id === 'cs-engineering');
const mergeId = 'testing-branch-merge';
const verificationId = 'testing-merge-verification';
const learningRoute = id => '#/learn/cs-engineering/' + id;
const experimentRoute = id => '#/experiments/gitMerge/from/n-' + id;
const engineeringStep = id => computerLearningPaths.find(path => path.id === id)
  .steps.find(step => step.id === 'engineering');

test('分支、合并和回归章节按先修顺序进入原课程并保留后续应用', () => {
  assert.deepEqual(engineering.chapters.map(chapter => chapter.id), [
    'testing-cases', 'testing-boundaries', 'testing-version', mergeId, verificationId,
    'testing-reproduction', 'cs-engineering-application', 'cs-engineering-transfer',
  ]);
  assert.ok(engineering.chapters.find(chapter => chapter.id === 'testing-version').body.some(line => line.includes('git diff --cached')));
  assert.ok(engineering.chapters.at(-1).caseStudy);
  for (const [id, expected] of [[mergeId, ['k-testing-version']], [verificationId, ['n-' + mergeId, 'k-testing-boundaries']]]) {
    const chapter = engineering.chapters.find(item => item.id === id);
    const node = knowledge.find(item => item.id === chapter.concepts[0]);
    assert.equal(node.chapterId, chapter.id);
    assert.equal(node.experiment, 'gitMerge');
    assert.equal(chapter.simulation, node.experiment);
    assert.deepEqual(node.prerequisites, expected);
    assert.deepEqual(chapter.prerequisiteChapters, expected.map(from => knowledge.find(item => item.id === from).chapterId));
    assert.deepEqual(edges.filter(edge => edge.to === node.id && edge.type === '前置').map(edge => edge.from), expected);
  }
});

test('章内练习与两个交付目标都保留验证真实合并结果的入口', () => {
  const correctChoices = id => questions.filter(question => question.chapterId === id)
    .map(question => question.choices[question.answer]);
  assert.deepEqual(correctChoices(mergeId), ['仍指向 B', 'main 直接指向 C', '标记冲突，按业务要求选择']);
  assert.deepEqual(correctChoices(verificationId), [
    '形成 CSV 60 条，验收失败', '核对 CSV 50 通过、CSV 51 失败、JSON 60 通过',
    '本次合并版本的测试记录，含失败复现与相邻正常用例',
  ]);
  const first = engineeringStep('first-project');
  const release = engineeringStep('web-release');
  assert.equal(first.action[1], '#/computer-studio/project/service/filter');
  assert.ok(first.resources.some(([, route]) => route === learningRoute('testing-reproduction')));
  assert.equal(release.action[1], learningRoute('testing-version'));
  assert.ok(first.resources.some(([, route]) => route === experimentRoute(mergeId)));
  for (const route of [learningRoute(verificationId), experimentRoute(verificationId), '#/code/three-way-config-merge']) {
    assert.ok(release.resources.some(([, href]) => href === route), route);
  }
});
