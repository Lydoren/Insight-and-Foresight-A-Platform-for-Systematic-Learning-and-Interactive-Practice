import assert from 'node:assert/strict';
import { test } from 'node:test';
import { experimentCourseBack } from '../src/components/experiment-course-links.js';
import { computerGraphNodes, computerLabIds, computerModuleById } from '../src/content/computer-roadmap.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { labLessons } from '../src/labs/course-labs.js';
import { computerDirectionResources } from '../src/tools/computer-direction-resources.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';

const byChapter = new Map(computerGraphNodes.map(node => [node.chapterId, node]));
const catalogue = availableComputerExperiments();
const routes = [
  ['linear-algebra', 'projection', 'geometry-projection'],
  ['linear-algebra', 'functionProjection', 'math-spectral-orthogonal-fit'],
  ['embedded', 'integratingFactor', 'ode-separation'],
  ['data-engineering', 'selection', 'collection-stratified', 'collection-nonresponse'],
  ['ai', 'missingMechanism', 'data-missing-inference-missingness-mechanism'],
  ['ai', 'bayesianUpdate', 'data-statistical-models-prior-posterior'],
  ['ai', 'abtest', 'random-experiment'],
  ['ai', 'sequentialLooks', 'multiple-comparisons'],
];

test('图谱与课程方向均能访问八项支撑实验，抽样加权从哪一章来就回哪一章', () => {
  for (const [moduleId, labId, ...chapterIds] of routes) {
    const direction = computerDirectionResources(computerModuleById.get(moduleId));
    const links = direction.labs.flatMap(group => group.entries).filter(row => row.id === labId);
    assert.equal(links.length, 1, labId);
    assert.ok(chapterIds.includes(links[0].chapter.id));
    for (const chapterId of chapterIds) {
      const node = byChapter.get(chapterId);
      const href = '#/experiments/' + labId + '/from/' + node.id;
      const { labs, chapterLabs, course } = knowledgeActions(node);
      assert.deepEqual([...labs, ...chapterLabs].filter(item => item.id === labId).map(item => item.href), [href]);
      const owner = labLessons(labId).find(item => item.course.id === node.courseId && item.chapter.id === chapterId);
      assert.ok(owner, href);
      if (owner.chapter.simulation === labId) assert.equal(labs[0].href, href);
      assert.ok(experimentCourseBack(labId, node, true).includes('href="' + course.href + '"'));
    }
  }
});

test('支撑实验目录可按名称检索，详情、课程与图谱指向同一个来源', () => {
  for (const [, id, ...chapterIds] of routes) {
    const matches = catalogue.filter(item => item.id === id);
    assert.equal(matches.length, 1, id);
    const [entry] = matches;
    assert.ok(filterComputerExperiments(catalogue, entry.topic, entry.label).includes(entry), id);
    const owner = chapterIds.map(key => byChapter.get(key)).find(node => node.id === entry.concept);
    assert.ok(owner, id);
    assert.equal(entry.observation, '#/experiments/' + id + '/from/' + owner.id);
    assert.equal(entry.chapter, '#/learn/' + owner.courseId + '/' + owner.chapterId);
    assert.equal(entry.graph, '#/map/node/' + owner.id);
    assert.equal(entry.practice, '#/practice/concept/' + owner.id);
  }
});

test('共用章节的延伸实验按选定范围开放，其他系列不随之混入', () => {
  for (const id of ['curveCurvature', 'fixedPointConvergence', 'bayes', 'spatialInterpolation', 'pendulum', 'spinAnalyzer']) {
    assert.ok(!computerLabIds.has(id), id);
    assert.ok(!catalogue.some(entry => entry.id === id), id);
  }
});
