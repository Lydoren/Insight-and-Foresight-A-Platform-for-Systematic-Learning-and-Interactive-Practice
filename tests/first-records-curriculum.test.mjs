import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerGraphEdges } from '../src/content/computer-roadmap.js';
import { courses } from '../src/content/index.js';
import { importStudyTsv } from '../src/content/coding-first-records.js';
import { labLessons } from '../src/labs/course-labs.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';

const courseId = 'cs-first-records';
const nodeOf = slug => 'n-' + courseId + '-' + slug;
const route = '#/computer/path/first-record-import';

test('编辑、路径与基础变量接入三课，结果接向命令行和数据表', () => {
  const edges = [
    ['n-cs-computer-use-editor', nodeOf('open-tsv'), '前置'],
    ['n-cs-computer-use-paths', nodeOf('open-tsv'), '前置'],
    [nodeOf('open-tsv'), nodeOf('parse-columns'), '前置'],
    ['k-programming-variables', nodeOf('parse-columns'), '前置'],
    [nodeOf('parse-columns'), nodeOf('report-accepted'), '前置'],
    [nodeOf('report-accepted'), 'n-cs-cli-project-read-json', '应用'],
    [nodeOf('parse-columns'), 'k-data-structures', '应用'],
  ];
  for (const [from, to, type] of edges) {
    assert.ok(computerGraphEdges.some(edge => edge.from === from && edge.to === to && edge.type === type), from + ' → ' + to);
  }
  const path = computerLearningPaths.find(path => '#/computer/path/' + path.id === route);
  assert.deepEqual(path.steps.map(step => step.id), ['foundations', 'programming', 'data']);
  assert.equal(path.steps[2].action[1], '#/code/import-study-tsv');
});

test('三个实验保留对应课节来源，课堂实作与下载链接存在', () => {
  const steps = [['terminalFiles','open-tsv'], ['textBytes','parse-columns'], ['studyMinutes','report-accepted']];
  for (const [labId, slug] of steps) {
    const { course, chapter } = labLessons(labId).find(({ course }) => course.id === courseId);
    assert.equal(chapter.id, courseId + '-' + slug);
    const actions = chapterActionLinks(course, chapter, { scope: 'computer' });
    assert.equal(actions.labs[0].href, '#/experiments/' + labId + '/from/' + nodeOf(slug));
    if (labId === 'studyMinutes') {
      assert.equal(actions.labs[0].href, importStudyTsv.links.lab);
      assert.equal(actions.code[0].href, '#/code/import-study-tsv');
      assert.ok(chapter.materials.some(item => item.file === 'assets/study-cli/first-records.tsv'));
    }
  }
});

test('下载文本、课内 JavaScript 片段与判题参照一致', () => {
  const sample = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(new URL('../assets/study-cli/first-records.tsv', import.meta.url)));
  const first = importStudyTsv.cases[0];
  assert.equal(sample.replaceAll('\r\n', '\n'), first.input.text);
  assert.deepEqual(first.expected.errors.map(({ line }) => line), [4, 5]);
  assert.equal(first.expected.totalMinutes, 15);
  const code = courses.find(course => course.id === courseId).chapters[1].code;
  let logged;
  runInNewContext(code, { console: { log(value) { logged = JSON.parse(JSON.stringify(value)); } } });
  assert.deepEqual(logged, first.expected.records[0]);
});
