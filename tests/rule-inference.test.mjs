import test from 'node:test';
import assert from 'node:assert/strict';
import { inferRuleFrames, ruleScenarios } from '../src/labs/rule-inference.js';
import { labDefinitions, miniSVG } from '../src/labs/index.js';
import { labLessons } from '../src/labs/course-labs.js';
import { availableComputerExperiments, filterComputerExperiments } from '../src/content/computer-visual-data.js';

test('multi-premise chaining records the exact proof and does not spend a frame on a known conclusion',()=>{
  const [scenario]=ruleScenarios;
  const [start, first, stop]=scenario.frames;
  assert.deepEqual(start.known,['mount-level','lens-calibrated']);
  assert.equal(start.nextRule,'R1');
  assert.deepEqual(first.firing,{ruleId:'R1',premises:['mount-level','lens-calibrated'],conclusion:'observation-allowed'});
  assert.deepEqual(first.unproven,['data-collectable']);
  assert.equal(first.nextRule,'R2');
  assert.equal(stop.halted,true);
  assert.equal(stop.nextRule,null);
  assert.deepEqual(stop.unproven,[]);
  assert.deepEqual(stop.firing.premises,['observation-allowed']);
  const missing=inferRuleFrames({...scenario,initial:['mount-level']});
  assert.equal(missing.length,1);
  assert.ok(missing[0].unproven.includes('lens-calibrated'));
  assert.ok(missing[0].unproven.includes('observation-allowed'));
});

test('an unseeded cycle has no proof and a seeded cycle adds each fact just once',()=>{
  const [,scenario]=ruleScenarios;
  assert.equal(scenario.frames.length,1);
  assert.equal(scenario.frames[0].halted,true);
  assert.deepEqual(new Set(scenario.frames[0].unproven),new Set(['sensor-online','sync-allowed']));
  const withSeed=inferRuleFrames({...scenario,initial:['sensor-online']});
  assert.equal(withSeed.length,2);
  assert.deepEqual(withSeed[1].known,['sensor-online','sync-allowed']);
  assert.equal(withSeed[1].halted,true);
});

test('two opposed claims stay attributable without deriving an unrelated query',()=>{
  const scenario=ruleScenarios.at(-1);
  const [start,first,stop]=scenario.frames;
  assert.deepEqual(start.conflicts,[]);
  assert.deepEqual(first.conflicts,[]);
  assert.deepEqual(stop.conflicts,[['observation-allowed','observation-denied']]);
  assert.deepEqual(stop.derivations.map(item=>item.premises[0]),['sky-report','fog-alert']);
  assert.deepEqual(stop.unproven,['archive-ready']);
});

test('the lab is indexed under the rule-chaining lesson and is discoverable by concept',()=>{
  assert.deepEqual(labDefinitions.ruleInference,{label:'规则推理台',subject:'cs'});
  assert.match(miniSVG('ruleInference'),/两个事实汇入同一条推理规则/);
  assert.ok(labLessons('ruleInference').some(entry=>entry.chapter.id==='cs-knowledge-reasoning-forward-chaining'));
  const [entry]=filterComputerExperiments(availableComputerExperiments(),'algorithm','知识表示 forward chaining');
  assert.equal(entry?.id,'ruleInference');
  assert.equal(entry.chapter,'#/learn/cs-knowledge-reasoning/cs-knowledge-reasoning-forward-chaining');
  assert.match(entry.observation,/^#\/experiments\/ruleInference\/from\//);
});
