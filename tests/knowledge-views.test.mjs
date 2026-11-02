import test from 'node:test';
import assert from 'node:assert/strict';
import { conceptNeighborhood, routeGroups } from '../src/tools/knowledge-views.js';
import { courses, knowledge, edges } from '../src/content/index.js';
import { learningSystems } from '../src/content/course-system.js';

test('neighborhood separates direct prerequisites, uses and associations without invented transitive links', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
  const links = [{ from: 'a', to: 'b', type: '前置' }, { from: 'b', to: 'c', type: '应用' }, { from: 'd', to: 'b', type: '关联' }, { from: 'c', to: 'e', type: '前置' }, { from: 'missing', to: 'b', type: '前置' }];
  const result = conceptNeighborhood(nodes, links, 'b');
  assert.equal(result.center.id, 'b');
  assert.deepEqual(result.before.map(item => item.node.id), ['a']);
  assert.deepEqual(result.after.map(item => item.node.id), ['c']);
  assert.deepEqual(result.related.map(item => item.node.id), ['d']);
  assert.equal(result.links.length, 3);
  assert.equal(conceptNeighborhood(nodes, links, 'absent').center, null);
});

test('all real concept neighborhoods resolve valid unique neighbors', () => {
  for (const node of knowledge) {
    const result = conceptNeighborhood(knowledge, edges, node.id);
    const neighbors = [...result.before, ...result.after, ...result.related].map(item => item.node.id);
    assert.equal(new Set(neighbors).size, neighbors.length);
    assert.ok(!neighbors.includes(node.id));
    assert.ok(result.links.every(edge => edge.from === node.id || edge.to === node.id));
  }
});

test('learning route covers all courses of each subject in explicit stage order', () => {
  for (const [subject, system] of Object.entries(learningSystems)) {
    const groups = routeGroups(system, courses);
    assert.equal(groups.length, system.stages.length);
    const ordered = groups.flatMap(g => g.courses);
    assert.equal(ordered.length, courses.filter(c=>c.subject===subject).length);
    assert.ok(ordered.every(course => course.subject === subject));
    assert.deepEqual(ordered.map(c => c.id), system.stages.flatMap(s => s.courseIds));
  }
});

test('route search retains matching course in its real stage and does not mutate curriculum', () => {
  const system = learningSystems.math;
  const before = JSON.stringify(system);
  const first = courses.find(c => c.id === system.stages[0].courseIds[0]);
  const groups = routeGroups(system, courses, first.chapters[0].title);
  assert.ok(groups[0].courses.some(c => c.id === first.id));
  assert.equal(routeGroups(system, courses, 'zzzz-no-such-course').flatMap(g => g.courses).length, 0);
  assert.equal(JSON.stringify(system), before);
});
