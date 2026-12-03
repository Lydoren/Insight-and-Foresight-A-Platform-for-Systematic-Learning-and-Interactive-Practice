import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { courses, questions } from '../src/content/index.js';
import { computerGraphEdges, computerKnowledgeIds } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import '../assets/study-cli/study-report.test.mjs';

test('命令行实作的学习路径、素材和图谱覆盖六节课', async () => {
  const course = courses.find(item => item.id === 'cs-cli-project');
  const path = computerLearningPaths.find(item => item.id === 'command-line-tool');
  assert.deepEqual(course.prerequisiteCourseIds, ['cs-programming']);
  assert.equal(path.steps.at(-1).action[1], '#/learn/' + course.id + '/' + course.chapters[0].id);
  for (const material of course.materials) {
    assert.ok(material.label);
    assert.ok((await stat(new URL('../' + material.file, import.meta.url))).isFile(), material.file);
  }
  assert.equal(course.materials.length, 4);
  assert.equal(questions.filter(item => item.id.startsWith('q-core-cs-cli-project-')).length, 12);
  for (const [index, chapter] of course.chapters.entries()) {
    assert.ok(chapter.code && computerKnowledgeIds.has(chapter.concepts[0]), chapter.id);
    if (index > 0) {
      assert.ok(computerGraphEdges.some(edge => edge.type === '前置'
        && edge.from === course.chapters[index - 1].concepts[0] && edge.to === chapter.concepts[0]), chapter.id);
    }
  }
  assert.ok(computerGraphEdges.some(edge => edge.type === '前置'
    && edge.from === 'n-cs-computer-use-terminal' && edge.to === course.chapters[0].concepts[0]));
});

test('下载的示例用真实终端入口输出报告与错误状态', () => {
  const cwd = fileURLToPath(new URL('../assets/study-cli/', import.meta.url));
  const run = (...args) => spawnSync(process.execPath, ['study-report.mjs', ...args], { cwd, encoding: 'utf8' });
  const all = run('records.json');
  assert.equal(all.status, 0, all.stderr);
  assert.deepEqual(JSON.parse(all.stdout), {
    minimum: 0, selected: 4, totalMinutes: 40,
    topics: [{ topic: '算法', minutes: 30 }, { topic: '编程', minutes: 10 }],
  });
  const filtered = run('records.json', '--min', '10');
  assert.equal(filtered.status, 0, filtered.stderr);
  assert.deepEqual(JSON.parse(filtered.stdout), {
    minimum: 10, selected: 2, totalMinutes: 35,
    topics: [{ topic: '算法', minutes: 25 }, { topic: '编程', minutes: 10 }],
  });
  const missing = run('没有此文件.json');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /无法读取记录文件/u);
  assert.equal(missing.stdout, '');
});
