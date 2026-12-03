import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computerGraphEdges, computerGraphNodes } from '../src/content/computer-roadmap.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';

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

test('default array-addressing focus connects foundational variables and practical binary search', () => {
  const { node, prerequisites, successors, related } = computerConceptFocus('missing-concept');
  assert.equal(node.id, 'n-cs-sequences-1');
  assert.equal(node.courseId, 'cs-sequences');
  assert.ok(prerequisites.some(item => item.node.id === 'k-programming-variables'));
  assert.ok(successors.some(item => item.node.id === 'n-cs-sequences-2'));
  assert.ok(related.some(item => item.node.id === 'k-binary-search' && item.edge.type === '应用'));
});
