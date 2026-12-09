import assert from 'node:assert/strict';
import test from 'node:test';
import { journalValidPrefix } from '../src/content/coding-journal-valid-prefix.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerModuleById } from '../src/content/computer-roadmap.js';
import { courses, questions } from '../src/content/index.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';
import { journalDefault, journalTrial } from '../assets/durable-journal/model.mjs';

const course = courses.find(item => item.id === 'cs-durable-storage');
const [sync, framing, recovery, acceptance] = course.chapters;
const labHref = '#/experiments/journalCommit/from/' + recovery.concepts[0];
const codeHref = '#/code/' + journalValidPrefix.id;
const projectHref = '#/computer-studio/project/journal';

test('持久化课从短写、字节校验到事务与故障验收，保留原系统先修', () => {
  const graph = chapter => computerConceptFocus(chapter.concepts[0]);
  const prerequisites = chapter => graph(chapter).prerequisites.map(({ node }) => node.id);
  assert.ok(prerequisites(sync).includes('n-cs-file-systems-cache-and-flush'));
  assert.ok(prerequisites(sync).includes('n-cs-io-systems-dma-and-durable-completion'));
  assert.ok(prerequisites(framing).includes(sync.concepts[0]));
  assert.ok(prerequisites(recovery).includes(framing.concepts[0]));
  assert.ok(prerequisites(recovery).includes('n-cs-db-internals-wal-and-recovery'));
  assert.ok(prerequisites(acceptance).includes(recovery.concepts[0]));
  assert.ok(graph(acceptance).related.some(({ node }) => node.id === 'n-cs-distributed-quorum-replication'));
  const actions = chapterActionLinks(course, recovery, { scope: 'computer' });
  assert.ok(actions.labs.some(item => item.href === labHref));
  assert.ok(actions.code.some(item => item.href === codeHref));
  assert.equal(journalValidPrefix.links.lesson, '#/learn/' + course.id + '/' + recovery.id);
  assert.equal(journalValidPrefix.links.lab, labHref);
  const quiz = questions.filter(item => item.courseId === course.id);
  assert.equal(quiz.length, 8);
  for (const chapter of course.chapters) assert.equal(quiz.filter(item => item.chapterId === chapter.id).length, 2);
  const checkBytes = str => Array.from(new TextEncoder().encode(str)).reduce((sum, byte) => sum + byte, 0) % 65536;
  assert.equal(checkBytes('SET 7'), 323);
  assert.equal(checkBytes('SET 8'), 324);
  assert.equal(checkBytes('TES 7'), 323);
  assert.match(framing.depth.steps.join(' '), /323.*324.*323/u);
});

test('十个日志样例保留失败位置、完整提交与可用前缀', () => {
  const cases = journalValidPrefix.cases;
  assert.equal(cases.length, 10);
  const expectedCounts = [[6,'uncommitted'],[10,'uncommitted'],[2,'partial'],[7,'invalid'],
    [7,'invalid'],[1,'invalid'],[8,'end'],[4,'invalid'],[0,'end'],[2,'invalid']];
  for (const [index, { input, expected }] of cases.entries()) {
    assert.deepEqual([expected.completeFrames, expected.reason], expectedCounts[index]);
    const records = input.log.split('\n').slice(0, expected.completeFrames).map(line => JSON.parse(line));
    const first = new Set();
    const duplicates = [];
    const next = new Map(Object.entries(input.initial));
    for (const [i, [op, id]] of records.entries()) {
      if (op !== 'COMMIT') continue;
      if (first.has(id)) {
        duplicates.push(id);
        continue;
      }
      first.add(id);
      const start = records.findIndex(([marker, txn]) => marker === 'BEGIN' && txn === id);
      for (const [operation, , key, value] of records.slice(start + 1, i)) {
        if (operation === 'SET') next.set(key, value);
        if (operation === 'DEL') next.delete(key);
      }
    }
    assert.deepEqual(expected.state, Object.fromEntries(next));
    assert.deepEqual(expected.committed, Array.from(first));
    assert.deepEqual(expected.duplicates, duplicates);
  }
});

test('日志路线按模块先修前进并连到可运行交付', () => {
  const route = computerLearningPaths.find(path => path.id === 'journal-delivery');
  assert.equal(route.steps.length, 9);
  const visited = new Set();
  for (const { id } of route.steps) {
    for (const item of computerModuleById.get(id).prerequisites) assert.ok(visited.has(item), id + ' → ' + item);
    visited.add(id);
  }
  assert.equal(route.steps.find(step => step.id === 'systems-advanced').action[1], labHref);
  assert.equal(route.steps.at(-1).action[1], projectHref);
  assert.ok(route.steps.at(-1).resources.some(([, href]) => href.endsWith('/' + acceptance.id)));
});

test('恢复验收课的字节数和状态与可运行项目的真实默认样例相符', () => {
  assert.match(acceptance.depth.steps.join(' '), /153 字节.*78 字节.*reading=12、practice=18.*156 字节.*25、40/u);
  for (const [mode, expected, total, valid, values] of [
    ['payload', 'truncated', 153, 78, { reading:12, practice:18 }],
    ['complete', 'clean', 156, 156, { reading:25, practice:40 }],
  ]) {
    const { recovered, passed } = journalTrial({ ...journalDefault, mode, expected });
    assert.equal(passed, true);
    assert.deepEqual([recovered.totalBytes, recovered.validBytes], [total, valid]);
    assert.deepEqual(Object.fromEntries(recovered.visible.map(({ key, value }) => [key, value])), values);
  }
});
