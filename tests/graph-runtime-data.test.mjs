import test from 'node:test';
import assert from 'node:assert/strict';
import { computerConceptFocus, introductoryConcepts, projectConcept } from '../src/tools/computer-concept-graph.js';
import { graphDetailsLoader, graphDetailGate } from '../src/core/graph-details.js';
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

test('图谱路线保留各方向起点，延迟包逐项还原其余正文和例题，错版包不会污染当前数据', async () => {
  const { sources, details } = graphRuntimeSources({ splitDetails:true });
  const light = await load(sources['src/content/computer-roadmap.js']);
  const nodes = light.computerGraphNodes;
  const courses = light.computerGraphCourses;
  const initials = light.computerGraphSubjects.map(({id}) =>
    nodes.find(node => node.subject === id && node.id === 'k-programming-variables') ?? nodes.find(node => node.subject === id));
  initials.push(nodes.find(node => node.id === computerConceptFocus().node.id));
  for (const expected of [...introductoryConcepts.map(item=>item.node),projectConcept]) {
    initials.push(nodes.find(node=>node.id===expected.id));
  }
  for (const node of initials) {
    const owner = courses.find(c => c.id === node.courseId).chapters.find(ch => ch.id === node.chapterId);
    assert.equal(node.description, graph.computerGraphNodes.find(n => n.id === node.id).description);
    assert.ok(node.description.length > 0);
    assert.equal(owner.example, graph.computerGraphCourses.find(c => c.id === node.courseId).chapters.find(ch => ch.id === node.chapterId).example);
  }
  assert.ok(details.length > nodes.length * 0.95);
  assert.deepEqual(nodes.filter(n => n.description === null).map(n => n.id),details.map(row => row[0]));
  assert.deepEqual(light.computerGraphEdges, graph.computerGraphEdges);
  const before = structuredClone({nodes,courses});
  const wrong = structuredClone(details);
  wrong.at(-1)[0] = 'earlier-version';
  const previousDocument = globalThis.document;
  const previousLocation = globalThis.location;
  const urls = [];
  const boot = {
    href:'https://example.invalid/site/assets/site-runtime/boot.js?v=ca11ab1e',
    async loadModule(url, active) {
      urls.push(url.href);
      assert.ok(active());
      return {default:urls.length === 1 ? wrong : JSON.parse(JSON.stringify(details))};
    },
  };
  try {
    globalThis.document = { getElementById: id => id === 'site-boot' ? boot : null };
    globalThis.location = {hash:'#/map/route'};
    const prepare = graphDetailsLoader(nodes, courses);
    await assert.rejects(prepare(), /版本不一致/);
    assert.deepEqual({nodes,courses},before);
    await prepare();
    assert.equal(prepare(),null);
    assert.deepEqual(urls, [
      'https://example.invalid/site/assets/site-runtime/graph-details.js?v=ca11ab1e',
      'https://example.invalid/site/assets/site-runtime/graph-details.js?v=ca11ab1e&reload=1',
    ]);
    assert.deepEqual(nodes,graph.computerGraphNodes);
    assert.deepEqual(courses,graph.computerGraphCourses);
  } finally {
    globalThis.document = previousDocument;
    globalThis.location = previousLocation;
  }
});

test('切换图谱节点、清空搜索或离开页面时，不执行旧的加载回调', async () => {
  const previousDocument = globalThis.document;
  const previousLocation = globalThis.location;
  const notices = new Set();
  const calls = [];
  const controller = new AbortController();
  try {
    globalThis.document = {createElement() {
      return {setAttribute(){}, remove(){ notices.delete(this); }};
    }};
    globalThis.location = {hash:'#/map/route'};
    const root = { append: el => notices.add(el) };
    const pending = [];
    const {defer} = graphDetailGate(root, controller.signal, () => new Promise(resolve => pending.push(resolve)));
    assert.equal(defer(true, () => calls.push('旧节点')),true);
    assert.equal(defer(true, () => calls.push('新节点')),true);
    assert.equal(notices.size,1);
    pending[1]();
    pending[0]();
    await Promise.resolve();
    assert.deepEqual(calls,['新节点']);
    assert.equal(notices.size,0);
    defer(true,() => calls.push('过期关键词'));
    assert.equal(defer(false,() => calls.push('同步操作应由调用方处理')),false);
    pending[2]();
    await Promise.resolve();
    assert.deepEqual(calls,['新节点']);
    defer(true,() => calls.push('切页前'));
    globalThis.location.hash = '#/computer';
    pending[3]();
    await Promise.resolve();
    defer(true,() => calls.push('退出前'));
    controller.abort();
    pending[4]();
    await Promise.resolve();
    assert.deepEqual(calls,['新节点']);
    assert.equal(notices.size,0);
  } finally {
    globalThis.document = previousDocument;
    globalThis.location = previousLocation;
  }
});
