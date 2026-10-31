import test from 'node:test';
import assert from 'node:assert/strict';
import { buildKnowledgeTree, treeNodes, treePath } from '../src/tools/knowledge-tree.js';
import { courses, subjects, knowledge } from '../src/content/index.js';

test('knowledge tree preserves every concept exactly once in curriculum order', () => {
  const tree = buildKnowledgeTree(subjects, courses, knowledge);
  const nodes = treeNodes(tree);
  assert.equal(tree.length, subjects.length);
  assert.equal(nodes.length, knowledge.length);
  assert.equal(new Set(nodes.map(node => node.id)).size, knowledge.length);
  for (const branch of tree) for (const child of branch.courses) {
    assert.equal(child.course.subject, branch.subject.id);
    assert.deepEqual(child.leaves.map(leaf => leaf.chapter.id), child.course.chapters.map(ch => ch.id));
  }
});

test('tree search retains ancestors and subject filtering excludes other branches', () => {
  const selected = knowledge.find(node => node.subject === 'physics');
  const tree = buildKnowledgeTree(subjects, courses, knowledge, { subject: 'physics', query: selected.label });
  assert.equal(tree.length, 1);
  assert.equal(tree[0].subject.id, 'physics');
  assert.ok(treeNodes(tree).some(node => node.id === selected.id));
  assert.deepEqual(buildKnowledgeTree(subjects, courses, knowledge, { query: '不存在的知识点xyz123' }), []);
  assert.deepEqual(treePath(selected), ['subject:physics', 'course:' + selected.courseId]);
});

test('course title search returns its chapters without mutating source content', () => {
  const before = JSON.stringify(courses);
  const course = courses[0];
  const tree = buildKnowledgeTree(subjects, courses, knowledge, { query: '  ' + course.title + '  ' });
  const branch = tree.flatMap(item => item.courses).find(item => item.course.id === course.id);
  assert.equal(branch.leaves.length, course.chapters.length);
  assert.equal(JSON.stringify(courses), before);
});
