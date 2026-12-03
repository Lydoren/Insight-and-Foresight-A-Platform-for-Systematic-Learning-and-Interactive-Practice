import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesSwitchPrediction, switchFrames, switchLearningFrames } from '../src/labs/switch-learning.js';
import { labDefinitions } from '../src/labs/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';

test('an unknown destination floods the other ports without learning that destination',()=>{
  const [empty,first]=switchFrames;
  assert.deepEqual(empty.table,[]);
  assert.deepEqual(first.table,[{address:'A',port:1}]);
  assert.equal(first.frame.destination,'B');
  assert.deepEqual(first.egress,[2,3,4]);
  assert.equal(first.outcome,'unknown');
});

test('reply and repeated unicast teach source entries before forwarding to the known destination',()=>{
  const [,first,reply,repeat,broadcast]=switchFrames;
  assert.deepEqual(reply.table,[{address:'A',port:1},{address:'B',port:2}]);
  assert.deepEqual(reply.egress,[1]);
  assert.deepEqual(repeat.egress,[2]);
  assert.deepEqual(repeat.table,reply.table);
  assert.equal(repeat.learning,'refresh');
  assert.equal(reply.outcome,'unicast');
  assert.equal(repeat.outcome,'unicast');
  assert.deepEqual(first.table,[{address:'A',port:1}]);
  assert.deepEqual(broadcast.table,[{address:'A',port:1},{address:'B',port:2},{address:'C',port:3}]);
  assert.deepEqual(broadcast.egress,[1,2,4]);
  assert.equal(broadcast.outcome,'broadcast');
});

test('toy table updates source port moves and filters a known destination on ingress',()=>{
  const sequence=[{source:'A',destination:'B',ingress:1},{source:'A',destination:'B',ingress:3},{source:'C',destination:'A',ingress:3}];
  const [,first,moved,filtered]=switchLearningFrames(sequence);
  assert.equal(moved.learning,'move');
  assert.deepEqual(moved.table,[{address:'A',port:3}]);
  assert.deepEqual(moved.egress,[1,2,4]);
  assert.equal(filtered.outcome,'filtered');
  assert.deepEqual(filtered.egress,[]);
  assert.deepEqual(first.table,[{address:'A',port:1}]);
});

test('an exit prediction must match the complete set of real exit ports',()=>{
  assert.equal(matchesSwitchPrediction([2,3,4], new Set([3,2,4])),true);
  assert.equal(matchesSwitchPrediction([2,3,4], new Set([1,2,3,4])),false);
  assert.equal(matchesSwitchPrediction([2,3,4], new Set([2,3])),false);
  assert.equal(matchesSwitchPrediction([], new Set()),true);
});

test('the experiment is registered for networking and links to Ethernet notes and concepts',()=>{
  assert.deepEqual(labDefinitions.switchLearning,{label:'交换机学习台',subject:'cs'});
  assert.ok(labLessons('switchLearning').some(({chapter})=>chapter.id==='cs-local-networks-switch-learning'));
  const [result]=filterComputerExperiments(availableComputerExperiments(),'systems','Ethernet MAC');
  assert.equal(result?.id,'switchLearning');
  assert.equal(result.chapter,'#/learn/cs-local-networks/cs-local-networks-switch-learning');
  assert.match(result.observation,/^#\/experiments\/switchLearning\/from\//);
});
