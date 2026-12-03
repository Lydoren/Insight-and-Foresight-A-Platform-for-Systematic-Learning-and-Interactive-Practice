import assert from 'node:assert/strict';
import test from 'node:test';
import { codingExercises } from '../src/content/coding-exercises.js';
import { codingWorkspacePage } from '../src/pages/coding-workspace.js';
import { gitMergeCodingCase, gitMergeCodingHref, gitMergeExerciseId } from '../src/tools/coding-lab-bridge.js';
import { gitMergePlan, mergeFiles } from '../src/tools/git-merge.js';

test('逐文件题覆盖新增、删除、同改、空内容和按文件名排序的冲突', () => {
  const exercise = codingExercises.find(item => item.id === gitMergeExerciseId);
  assert.match(exercise.starters.javascript, /^function solve\(input\)/u);
  assert.match(exercise.starters.python, /^def solve\(input\):/u);
  assert.equal(exercise.links.lesson, '#/learn/cs-engineering/testing-branch-merge');
  assert.equal(exercise.links.graph, '#/map/node/n-testing-branch-merge');
  for (const { input, expected, label } of exercise.cases) {
    const snapshots = structuredClone(input);
    assert.deepEqual(mergeFiles(input), expected, label);
    assert.deepEqual(input, snapshots, label);
  }
});

test('四个实验情境在代码工作台保留三份原始快照和回放地址', () => {
  const expectedByScenario = {
    contained: { files: { 'page-size.txt': '40', 'report-format.txt': 'json' }, conflicts: [] },
    'fast-forward': { files: { 'page-size.txt': '20', 'report-format.txt': 'csv' }, conflicts: [] },
    automatic: { files: { 'page-size.txt': '60', 'report-format.txt': 'csv' }, conflicts: [] },
    conflict: { files: { 'report-format.txt': 'json' }, conflicts: ['page-size.txt'] },
  };
  for (const [id, expected] of Object.entries(expectedByScenario)) {
    const href = gitMergeCodingHref(id);
    assert.equal(href, '#/code/three-way-config-merge/trace/' + id);
    const record = gitMergeCodingCase(href.split('/').at(-1));
    assert.deepEqual(record.input, gitMergePlan(id).input);
    assert.deepEqual(record.expected, expected);
    assert.equal(record.replay.href, '#/experiments/gitMerge/replay/' + id);
    const rendered = codingWorkspacePage(gitMergeExerciseId, true, id);
    assert.ok(rendered.includes('data-coding-sample="' + id + '"'));
    assert.ok(rendered.includes('data-code-run="lab">运行本次分支快照'));
    assert.ok(rendered.includes('href="' + record.replay.href + '"'));
  }
});

test('普通题页及无效情境链接仍可打开题目', () => {
  for (const token of [undefined, 'missing', '__proto__', '%63onflict', 'conflict/extra']) {
    assert.equal(gitMergeCodingHref(token), null);
    assert.equal(gitMergeCodingCase(token), null);
    const rendered = codingWorkspacePage(gitMergeExerciseId, true, token);
    assert.match(rendered, /找出配置文件的合并冲突/u);
    assert.doesNotMatch(rendered, /data-code-run="lab"/u);
  }
});
