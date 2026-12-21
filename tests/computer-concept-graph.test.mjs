import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computerGraphEdges, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { introductoryCourses } from '../src/content/introductory-path.js';
import { computerConceptFocus, introductoryConcepts, introductoryConcept, suggestedConcept } from '../src/tools/computer-concept-graph.js';

test('every scoped concept exposes every actual neighbor in the correct teachable direction', () => {
  for (const node of computerGraphNodes) {
    const focus = computerConceptFocus(node.id);
    assert.equal(focus.node, node);
    const actual = computerGraphEdges.filter(edge => edge.from === node.id || edge.to === node.id);
    const visible = [...focus.prerequisites, ...focus.successors, ...focus.related];
    assert.deepEqual(new Set(visible.map(item => item.edge)), new Set(actual));
    assert.ok(focus.prerequisites.every(item => item.edge.type === '前置' && item.edge.to === node.id && item.edge.from === item.node.id));
    assert.ok(focus.successors.every(item => item.edge.type === '前置' && item.edge.from === node.id && item.edge.to === item.node.id));
    assert.ok(focus.related.every(item => item.edge.type !== '前置' && item.node.id !== node.id));
  }
});

test('unknown concept ids fall back to the array addressing example', () => {
  const { node, prerequisites, successors, related } = computerConceptFocus('missing-concept');
  assert.equal(node.id, 'n-cs-sequences-1');
  assert.equal(node.courseId, 'cs-sequences');
  assert.ok(prerequisites.some(item => item.node.id === 'k-programming-variables'));
  assert.ok(successors.some(item => item.node.id === 'n-cs-sequences-2'));
  assert.ok(related.some(item => item.node.id === 'k-binary-search' && item.edge.type === '应用'));
});

test('图谱从键盘起步，课程筛选保留十八节原顺序，完成后衔接首个项目的网页结构', () => {
  const keys = introductoryCourses.flatMap(([,course,ids])=>ids.map(id=>course+'/'+id));
  const key = node=>node.courseId+'/'+node.chapterId;
  assert.deepEqual(introductoryConcepts.map(item=>key(item.node)), keys);
  assert.equal(new Set(introductoryConcepts.map(item=>item.node.id)).size,18);
  assert.equal(suggestedConcept(null).id, 'n-cs-computer-use-keyboard');
  assert.equal(suggestedConcept([keys[0], keys[0], keys[2], 'other/lesson']).id,'n-cs-computer-use-files');
  for (const [i,lesson] of keys.entries()) {
    const concept = suggestedConcept(keys.slice(0,i));
    assert.equal(key(concept),lesson);
    assert.equal(introductoryConcept(concept.id).coding,concept.courseId==='cs-programming');
    assert.ok(introductoryConcept(concept.id).topic);
  }
  assert.equal(key(suggestedConcept(keys)),'cs-web/web-structure');
});
