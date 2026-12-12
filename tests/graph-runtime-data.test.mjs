import test from 'node:test';
import assert from 'node:assert/strict';
import { graphRuntimeSources } from '../scripts/graph-runtime-data.mjs';
import { questions, subjects } from '../src/content/index.js';
import {
  computerGraphCourses, computerGraphEdges, computerGraphNodes, computerKnowledgeIds,
} from '../src/content/computer-roadmap.js';

const { sources } = graphRuntimeSources();
const load = source => import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const graph = await load(sources['src/content/computer-roadmap.js']);
const content = await load(sources['src/content/index.js']);

test('轻入口还原概念归属、全文、公式与小节，不把关联章节误作所属章节', () => {
  const expected = computerGraphNodes.map(({ id, label, courseId, chapterId, subject, description, formula, topics }) =>
    ({ id, label, courseId, chapterId, subject, description, formula, topics }));
  // Optional fields with undefined values have always been omitted by the static JSON build.
  assert.deepEqual(graph.computerGraphNodes, JSON.parse(JSON.stringify(expected)));
  assert.deepEqual(graph.computerKnowledgeIds, computerKnowledgeIds);
  assert.deepEqual([...graph.computerKnowledgeIds], expected.map(node => node.id));
  assert.deepEqual(graph.computerGraphCourses.flatMap(course => course.chapters.map(chapter => chapter.example)),
    computerGraphCourses.flatMap(course => course.chapters.map(chapter => chapter.example)));
});

test('轻入口逐边保留方向、类型、完整说明和展示顺序', () => {
  assert.deepEqual(graph.computerGraphEdges, computerGraphEdges);
});

test('轻入口的所有练习记录按原始题目 ID 匹配到概念，顺序、例外编号均不变', () => {
  const visible = questions.filter(({ concept }) => computerKnowledgeIds.has(concept))
    .map(({ id, concept }) => ({ id, concept }));
  assert.deepEqual(content.questions, visible);
  assert.deepEqual(content.subjects, subjects);
});
