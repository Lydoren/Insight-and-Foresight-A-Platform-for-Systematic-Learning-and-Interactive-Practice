import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogueRuntimeData } from '../scripts/catalogue-runtime-data.mjs';
import { curriculumRuntimeSources } from '../scripts/curriculum-runtime-data.mjs';
import { codingExercises } from '../src/content/coding-exercises.js';
import { computerGraphCourses, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { labCodingPractice } from '../src/content/lab-coding-practice.js';
import { resolveLessonModel } from '../src/content/lesson-model.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { knowledgeActions } from '../src/tools/knowledge-actions.js';
import { renderLesson } from '../src/pages/lesson-view.js';

const links = new Map();
for (const course of computerGraphCourses) {
  for (const chapter of course.chapters) {
    for (const conceptId of chapter.concepts) {
      if (!labCodingPractice.has(conceptId)) continue;
      const actions = chapterActionLinks(course, chapter, { conceptId, scope: 'computer' });
      links.set(conceptId, { course, chapter, actions });
    }
  }
}

test('共用实验只推荐经选定的题，原有编程主章及题目归属不变', () => {
  assert.deepEqual(new Set(links.keys()), new Set(labCodingPractice.keys()));
  for (const [concept, {course, chapter, actions}] of links) {
    const task = codingExercises.find(item => item.id === labCodingPractice.get(concept).exercise);
    const owner = task.links.graph.split('/').at(-1);
    assert.notEqual(task.links.lesson, '#/learn/' + course.id + '/' + chapter.id);
    assert.ok(knowledgeActions({id:owner}).code.some(item => item.id === task.id), concept);
    assert.deepEqual(actions.code, [], concept);
    assert.equal(actions.labCode.length, 1, concept);
    assert.equal(actions.labCode[0].href, '#/code/' + task.id);
    assert.deepEqual(actions.labCode, knowledgeActions({id:concept}).labCode, concept);
    assert.ok(actions.labs.some(item => item.id === actions.labCode[0].labId &&
      item.href.endsWith('/from/' + concept)), concept);
  }
  for (const concept of ['k-linear-system','n-data-dimension-covariance','k-database-keys','n-cs-memory-6']) {
    const node = computerGraphNodes.find(item => item.id === concept);
    const course = computerGraphCourses.find(item => item.id === node.courseId);
    const chapter = course.chapters.find(item => item.id === node.chapterId);
    const actions = chapterActionLinks(course, chapter, {conceptId:'n-cs-memory-3', scope:'computer'});
    assert.equal(actions.labCode, undefined, concept);
  }
});

test('章节导航区分基础课的进阶编程和其余章节的实验编程，动手材料同时展示核对方法和原实验，避免重复列题', () => {
  const checkpoints = new Set();
  for (const [concept, {course, chapter, actions}] of links) {
    const model = resolveLessonModel(course.id, chapter.id);
    const html = renderLesson(model, {state:{completed:[],bookmarks:[],notes:{}},view:{}});
    const nav = html.match(/<nav class="lesson-jumps"[^>]*>([\s\S]*?)<\/nav>/u)[1];
    const materials = html.match(/<section class="lesson-materials"[^>]*>([\s\S]*?)<\/section>/u)[1];
    const [task] = actions.labCode;
    const lab = actions.labs.find(item => item.id === task.labId);
    const label = course.id === 'cs-programming' ? '进阶编程' : '实验编程';
    assert.ok(nav.includes('href="' + task.href + '">' + label), concept);
    assert.equal(nav.split('href="' + task.href + '"').length, 2, concept);
    assert.equal(materials.split('href="' + task.href + '"').length, 2, concept);
    assert.equal(materials.split('href="' + lab.href + '"').length, 2, concept);
    assert.ok(materials.includes(labCodingPractice.get(concept).checkpoint), concept);
    checkpoints.add(model.labCodingCheckpoint);
  }
  assert.equal(checkpoints.size, links.size);
});

test('主元消元的残差约定、消融对照的容量变化与无限重复选取的反例都在相应课章核对', () => {
  const examples = [
    ['n-math-numerical-linear-equations-and-residuals', 'pivot-linear-system', /Ax−b.*百万分.*b−Ax.*反号/u],
    ['n-cs-research-methods-ablation', 'direct-cache-trace', /4 字节.*8 字节.*总容量/u],
    ['k-discrete-optimization', 'knapsack-capacity-limit', /容量为 5.*枚举/u],
    ['n-cs-trees-4', 'priority-queue-audit', /父节点.*成员.*父子顺序/u],
    ['n-data-dimension-principal-directions', 'sensor-pca-reconstruction', /训练均值.*主轴.*得分/u],
    ['n-cs-image-processing-convolution-window', 'filter-reference-audit', /3×3.*零填充/u],
    ['n-cs-algorithm-design-knapsack-table', 'knapsack-capacity-limit', /仅有一件.*重复选中/u],
  ];
  for (const [concept, exercise, pattern] of examples) {
    const { course, chapter, actions } = links.get(concept);
    assert.equal(actions.labCode[0].id, exercise);
    assert.match(resolveLessonModel(course.id, chapter.id).labCodingCheckpoint, pattern);
  }
});

test('课程总览和各方向的精简入口与源程序一致，核对提示留在章节数据包中', async () => {
  const key = 'src/tools/chapter-actions.js';
  for (const source of [catalogueRuntimeData().sources[key], curriculumRuntimeSources()[key]]) {
    const runtime = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
    for (const [concept, {course,chapter,actions}] of links) {
      assert.deepEqual(runtime.chapterActionLinks(course, chapter), actions, concept);
      assert.ok(!source.includes(labCodingPractice.get(concept).checkpoint));
    }
  }
});
