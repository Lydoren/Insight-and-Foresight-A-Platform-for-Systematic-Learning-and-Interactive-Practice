import assert from 'node:assert/strict';
import test from 'node:test';
import { packetRouteTrace } from '../src/content/coding-packet-route-trace.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerModuleById } from '../src/content/computer-roadmap.js';
import { courses, questions } from '../src/content/index.js';
import { packetPreset, packetRouteResult } from '../src/labs/packet-route.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';
import { topologyExample, topologyReport } from '../assets/topology-acceptance/model.mjs';

const course = courses.find(item => item.id === 'cs-packet-delivery');
const [local, forward, failed, review] = course.chapters;
const labHref = '#/experiments/packetRoute/from/' + forward.concepts[0];
const codeHref = '#/code/' + packetRouteTrace.id;
const projectHref = '#/computer-studio/project/topology';
const addressBits = value => value.split('.').map(octet => Number(octet).toString(2).padStart(8, '0')).join('');

test('位串前缀和实际启用边独立复算十组逐跳题', () => {
  assert.equal(packetRouteTrace.cases.length, 10);
  assert.deepEqual(packetRouteTrace.cases[0].input, packetPreset('normal'));
  for (const { input, expected, label } of packetRouteTrace.cases) {
    const destination = addressBits(input.destination);
    const path = [];
    let node = input.start;
    let ttl = input.ttl;
    let status;
    do {
      path.push(node);
      const match = (input.routes[node] ?? []).map(([cidr, nextHop]) => {
        const [address, length] = cidr.split('/');
        return { nextHop, prefix: addressBits(address).slice(0, Number(length)) };
      }).filter(candidate => destination.startsWith(candidate.prefix));
      const selected = match.sort((a,b) => b.prefix.length - a.prefix.length)[0];
      if (!selected) status = 'no-route';
      else if (selected.nextHop !== 'direct' && !input.links.some(edge => edge.includes(node) && edge.includes(selected.nextHop))) status = 'link-down';
      else if (--ttl === 0) status = 'ttl-expired';
      else if (selected.nextHop === 'direct') status = 'delivered';
      else node = selected.nextHop;
    } while (!status);
    assert.deepEqual({ path, status, ttl }, expected, label);
    assert.deepEqual(packetRouteResult(input), expected, label);
  }
});

test('按掩码识别第一跳，再沿知识图谱学习逐跳、故障和独立验收', () => {
  const related = (chapter, type) => computerConceptFocus(chapter.concepts[0])[type].map(({ node }) => node.id);
  assert.equal(addressBits('192.0.2.10').slice(0,26), addressBits('192.0.2.60').slice(0,26));
  assert.notEqual(addressBits('192.0.2.10').slice(0,26), addressBits('192.0.2.70').slice(0,26));
  assert.ok(related(local,'prerequisites').includes('n-cs-local-networks-local-delivery-case'));
  assert.ok(related(local,'prerequisites').includes('n-cs-address-routing-subnet-boundaries'));
  assert.ok(related(forward,'prerequisites').includes(local.concepts[0]));
  assert.ok(related(forward,'prerequisites').includes('n-cs-address-routing-longest-prefix'));
  assert.ok(related(failed,'prerequisites').includes(forward.concepts[0]));
  assert.ok(related(failed,'prerequisites').includes('n-cs-network-performance-receiver-and-path'));
  assert.ok(related(review,'prerequisites').includes(failed.concepts[0]));
  assert.ok(related(review,'related').includes('n-cs-distributed-quorum-replication'));
  assert.equal(forward.simulation, 'packetRoute');
  const actions = chapterActionLinks(course, forward, { scope: 'computer' });
  assert.ok(actions.labs.some(item => item.href === labHref));
  assert.ok(actions.code.some(item => item.href === codeHref));
  assert.equal(packetRouteTrace.links.lab, labHref);
  const quiz = questions.filter(item => item.courseId === course.id);
  assert.equal(quiz.length, 8);
  for (const chapter of course.chapters) assert.equal(quiz.filter(item => item.chapterId === chapter.id).length, 2);
});

test('拓扑路线具备全部模块必需先修，最终打开可复跑的验收项目', () => {
  const route = computerLearningPaths.find(path => path.id === 'topology-delivery');
  assert.equal(route.steps.length, 10);
  const done = new Set();
  for (const { id } of route.steps) {
    for (const required of computerModuleById.get(id).prerequisites) assert.ok(done.has(required), id + ' → ' + required);
    done.add(id);
  }
  assert.equal(route.steps.find(step => step.id === 'networks').action[1], labHref);
  assert.equal(route.steps.at(-1).action[1], projectHref);
  assert.ok(route.steps.at(-1).resources.some(([, href]) => href.endsWith('/' + review.id)));
  assert.match(review.depth.steps.join(' '), /R1、R2、R4.*R1、R3、R4.*剩 3.*198\.51\.100\.1/u);
});

test('拓扑项目六条基准流符合课程，主链路故障与显式备用表可以复查', () => {
  const basic = topologyReport(topologyExample);
  assert.equal(basic.passed, 6);
  const actual = report => report.flows.map(({ actual }) => [actual.path, actual.status, actual.remaining]);
  assert.deepEqual(actual(basic), [
    [['R1','R2','R4','198.51.100.42'],'delivered',3],
    [['R1','R3','R4','198.51.100.42'],'delivered',3],
    [['R4','198.51.100.42'],'delivered',5],
    [['R1','R2'],'ttl-expired',0],
    [['R1'],'no-route',6],
    [['R4'],'delivered',1],
  ]);
  const interrupted = topologyReport({
    ...topologyExample, links:{ ...topologyExample.links, 'R2–R4':false },
  });
  assert.deepEqual(actual(interrupted).slice(0,2), [
    [['R1','R2'],'link-down',5],
    [['R1','R3','R4','198.51.100.42'],'delivered',3],
  ]);
});
