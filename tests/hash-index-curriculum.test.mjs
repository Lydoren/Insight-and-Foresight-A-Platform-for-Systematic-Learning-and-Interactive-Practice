import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';
import { computerGraphCourses, computerGraphEdges, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { labLessons } from '../src/labs/course-labs.js';
import { buildPathway } from '../src/tools/pathway.js';
import { matchKnowledgeNodes } from '../src/tools/knowledge-search.js';
import { hashIndexSamples, hashIndexTrace, readHashIndex } from '../src/tools/hash-index.js';

const chapterId = 'cs-trees-hash-tombstones';
const concept = 'n-' + chapterId;
const experiment = '#/experiments/hashIndex/from/' + concept;
const code = '#/code/parcel-hash-index';
const trees = courses.find(course => course.id === 'cs-trees');
const chapter = trees.chapters.find(item => item.id === chapterId);

test('在索引选择后学习探查条件，图谱保留真实先修和数据库应用关系', () => {
  assert.deepEqual(trees.chapters.slice(-2).map(item => item.id), ['cs-trees-6', chapterId]);
  assert.equal(chapter.simulation, 'hashIndex');
  const node = computerGraphNodes.find(item => item.id === concept);
  const prerequisiteNodes = node.prerequisites.map(id => computerGraphNodes.find(item => item.id === id));
  assert.deepEqual(prerequisiteNodes.map(({ chapterId }) => chapterId), [
    'cs-trees-6', 'binary-search', 'cs-program-design-loop-invariants',
  ]);
  assert.deepEqual(chapter.prerequisiteChapters, prerequisiteNodes.map(item => item.chapterId));
  assert.ok(computerGraphEdges.some(edge => edge.from === concept && edge.to === 'n-cs-db-internals-index-selectivity' && edge.type === '关联'));
  const knowledgeIndex = new Map(knowledge.map(node => [node.id, node]));
  assert.equal(buildPathway(knowledgeIndex, concept).steps.at(-1).node.id, concept);
  assert.ok(edges.some(edge => edge.from === 'n-cs-trees-6' && edge.to === 'n-cs-graphs-1' && edge.type === '前置'));
  for (const query of ['哈希', '散列', '线性探测', '删除标记']) {
    assert.ok(matchKnowledgeNodes(computerGraphNodes, computerGraphCourses, { query }).some(item => item.id === concept), query);
  }
});

test('课内题逐次核对删除标记、原位更新和整圈终止', () => {
  const sample = hashIndexSamples.deletion;
  const input = readHashIndex(sample.capacity, sample.source);
  const trace = hashIndexTrace(input).at(-1).report;
  assert.deepEqual(trace.map(({ probes, result }) => [probes, result]),
    [[1, 2], [2, 3], [3, 4], [2, true], [3, 'C3'], [4, 3], [2, 'D4']]);
  const [read, overwrite, full] = questions.filter(item => item.concept === concept);
  assert.match(read.choices[read.answer], /2、3、4，得到 C3/u);
  assert.match(overwrite.choices[overwrite.answer], /检查 2、3、4 后，更新槽 4/u);
  assert.match(full.choices[full.answer], /检查 3 个槽后报告写入失败/u);
  const updated = hashIndexTrace({
    capacity: input.capacity,
    operations: [...input.operations.slice(0, 4), { type: 'put', key: 16, value: 'D4' }],
  }).at(-1);
  assert.deepEqual(updated.report.at(-1), { probes: 3, result: 4 });
  const filled = hashIndexSamples.full;
  const fullTrace = hashIndexTrace(readHashIndex(filled.capacity, filled.source)).at(-1);
  assert.deepEqual(fullTrace.report[3], { probes: 3, result: null });
});

test('算法目录同时找到链地址法与线性探测，并保留数据库章节的入门实验链接', () => {
  const demos = availableComputerExperiments();
  for (const query of ['哈希', '散列', 'hash table']) {
    assert.deepEqual(filterComputerExperiments(demos, 'algorithm', query)
      .filter(item => item.id === 'hash' || item.id === 'hashIndex').map(item => item.id), ['hash', 'hashIndex']);
  }
  const ids = query => filterComputerExperiments(demos, 'algorithm', query).map(item => item.id);
  assert.deepEqual(ids('拉链法'), ['hash']);
  assert.deepEqual(ids('线性探测'), ['hashIndex']);
  assert.deepEqual(ids('tombstone'), ['hashIndex']);
  const chained = filterComputerExperiments(demos, 'build', '哈希冲突').find(item => item.id === 'hash');
  assert.equal(chained.observation, '#/experiments/hash/from/k-database-keys');
  const table = demos.find(item => item.id === 'hashIndex');
  assert.equal(table.observation, experiment);
  assert.equal(table.chapter, '#/learn/cs-trees/' + chapterId);
});

test('课内、实验和同组代码通过同一个知识点串联', () => {
  const actions = chapterActionLinks(trees, chapter, { scope: 'computer' });
  assert.equal(actions.labs[0].href, experiment);
  assert.equal(actions.code[0].href, code);
  const related = labLessons('hashIndex');
  const resizeId = 'cs-amortized-structures-shrink-with-headroom';
  assert.deepEqual(related.map(({ chapter }) => chapter.id),
    [chapterId, resizeId, 'cs-trees-6', 'cs-db-internals-index-selectivity']);
  const resize = related.find(({ chapter }) => chapter.id === resizeId);
  assert.ok(chapterActionLinks(resize.course, resize.chapter, { scope: 'computer' }).labs
    .some(lab => lab.href === '#/experiments/hashIndex/from/n-' + resizeId));
  const step = computerLearningPaths.find(item => item.id === 'algorithms').steps.find(item => item.id === 'algorithms');
  const entries = step.resources.map(([, href]) => href);
  assert.ok(entries.includes(experiment));
  assert.equal(entries[entries.indexOf(experiment) + 1], code);
});
