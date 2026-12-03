import test from 'node:test';
import assert from 'node:assert/strict';
import { courses, edges, knowledge, questions } from '../src/content/index.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { dnsCacheCases, dnsCacheDomain, dnsCachePlan } from '../src/tools/dns-cache.js';

const oldId = 'network-dns';
const cutoverId = 'network-dns-cutover';
const releaseConcept = 'n-cs-api-delivery-release';
const course = courses.find(item => item.id === 'cs-protocols');

test('DNS 基础章保留旧锚点，进阶换址章先于 HTTP，图谱连接实际发布课', () => {
  assert.deepEqual(course.chapters.map(chapter => chapter.id), [
    'network-layers', 'network-packets', 'network-reliability', oldId, cutoverId, 'network-http', 'network-idempotency',
  ]);
  const [old, cutover] = course.chapters.slice(3, 5);
  assert.match(old.depth.steps[0], /10:04:59.*剩余时间是 1 秒/u);
  assert.match(old.depth.steps[1], /10:05:00.*重新取答复/u);
  assert.equal(old.simulation, 'dnsCache');
  assert.equal(cutover.simulation, 'dnsCache');
  assert.deepEqual(cutover.prerequisiteChapters, [old.id]);
  assert.ok(cutover.example.includes(dnsCacheDomain));
  const oldNode = knowledge.find(node => node.id === old.concepts[0]);
  const cutoverNode = knowledge.find(node => node.id === cutover.concepts[0]);
  assert.equal(oldNode.experiment, 'dnsCache');
  assert.equal(cutoverNode.experiment, 'dnsCache');
  assert.deepEqual(cutoverNode.prerequisites, [oldNode.id]);
  assert.ok(edges.some(({from, to, type}) => from === oldNode.id && to === 'a-network-http' && type === '应用'));
  assert.ok(edges.some(({from, to, type}) => from === cutoverNode.id && to === releaseConcept && type === '应用'));
});

test('换址课程的题目可用同组模拟复算，并接入部署路线的课、实验与代码', () => {
  const late = dnsCachePlan(dnsCacheCases.late.config);
  const early = dnsCachePlan(dnsCacheCases.early.config);
  const answer = (trace, at, resolver) => trace.answers.find(item => item.at === at && item.resolver === resolver);
  assert.deepEqual(answer(late, 300, 'A'), {
    at:300, resolver:'A', source:'authority', address:'198.51.100.20', ttl:60,
  });
  assert.deepEqual(answer(late, 300, 'B'), {
    at:300, resolver:'B', source:'cache', address:'192.0.2.10', ttl:120,
  });
  assert.equal(answer(late, 420, 'B').address, '198.51.100.20');
  assert.deepEqual([late.overlapUntil, early.overlapUntil], [420,300]);
  const choices = questions.filter(question => question.chapterId === cutoverId)
    .map(question => question.choices[question.answer]);
  assert.deepEqual(choices, ['缓存刚到期，重新取得 198.51.100.20', '命中旧地址，剩余 120 秒', 't=300']);

  const deployment = computerLearningPaths.find(path => path.id === 'web-release')
    .steps.find(step => step.id === 'deployment');
  assert.equal(deployment.action[1], '#/learn/cs-api-delivery/cs-api-delivery-release');
  const resources = deployment.resources.map(([, href]) => href);
  assert.ok(resources.includes('#/learn/cs-protocols/' + cutoverId));
  assert.ok(resources.includes('#/experiments/dnsCache/from/a-' + cutoverId));
  assert.ok(resources.includes('#/code/dns-cache-replay'));
});
