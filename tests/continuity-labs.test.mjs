import test from 'node:test';
import assert from 'node:assert/strict';
import { continuityDefinitions, continuityModels } from '../src/labs/continuity-models.js';
import { continuityVisuals } from '../src/labs/continuity-visuals.js';
import { knowledge, edges } from '../src/content/index.js';
import { labsForChapter } from '../src/labs/course-labs.js';

const { fixedPointConvergence, prefixForwarding, coupledModes, monteCarloPi,
  complexQuotient, remainderMachine, twoPointCalibration, eventDeduplication } = continuityModels;

test('固定点轨迹随斜率改变；恒等映射任意初值的残差为零', () => {
  assert.deepEqual(fixedPointConvergence({ slope: -0.5 }, 3).trajectory.slice(0, 4), [0, 3, 1.5, 2.25]);
  const identity = fixedPointConvergence({ slope: 1 }, 8);
  assert.equal(identity.residual, 0);
  assert.equal(identity.error, 2);
  assert.ok(fixedPointConvergence({ slope: 1.1 }, 8).error > 2);
});

test('最长前缀逐步替换默认项，并在 /26 移除后回落', () => {
  assert.equal(prefixForwarding({ octet: 130 }, 1).length, 0);
  assert.equal(prefixForwarding({ octet: 191 }, 4).length, 26);
  assert.equal(prefixForwarding({ octet: 192 }, 4).length, 25);
  assert.equal(prefixForwarding({ octet: 191, routes: 'fallback' }, 4).length, 25);
});

test('耦合只改变反相角频率，两模态位移随时间演化', () => {
  const decoupled = coupledModes({ coupling: 0 }, 0);
  const coupled = coupledModes({ coupling: 7 }, 32);
  assert.equal(decoupled.inPhase, decoupled.outPhase);
  assert.equal(coupled.inPhase, decoupled.inPhase);
  assert.equal(coupled.outPhase, 4);
  assert.notEqual(coupled.opposite.displacement, decoupled.opposite.displacement);
});

test('同种子可复现抽点，边界代入标准误不冒充确定性', () => {
  const allHits = monteCarloPi({ seed: 1, samples: 200 }, 1);
  assert.equal(allHits.hits, 5);
  assert.equal(allHits.estimate, 4);
  assert.equal(allHits.standardError, null);
  const complete = monteCarloPi({ seed: 42, samples: 800 }, 40);
  assert.equal(complete.count, 800);
  assert.equal(complete.estimate, 4 * complete.hits / 800);
  assert.deepEqual(complete, monteCarloPi({ seed: 42, samples: 800 }, 40));
  assert.ok(complete.standardError > 0);
});

test('复差商、有限状态、标定和日汇总随操作产生可核对的结果', () => {
  assert.ok(complexQuotient({ rule: 'square' }, 20).spread < 0.01);
  assert.equal(complexQuotient({ rule: 'conjugate' }, 20).spread, 2);
  assert.equal(remainderMachine({ input: 22 }, 6).state, 1);
  assert.equal(remainderMachine({ input: 21 }, 6).state, 0);
  assert.equal(twoPointCalibration({}, 2).temp, null);
  assert.equal(twoPointCalibration({}, 4).temp, 40);
  assert.equal(twoPointCalibration({ read: 4 }, 4).extrapolation, true);
  assert.deepEqual(eventDeduplication({ copies: 3 }, 8).daily, [3, 2]);
  assert.deepEqual(eventDeduplication({ copies: 3, method: 'append' }, 8).daily, [6, 2]);
});

test('八个动态实验的起止画面和关联知识点可访问', () => {
  for (const [id, definition] of Object.entries(continuityDefinitions)) {
    const model = continuityModels[id];
    const node = knowledge.find(item => item.chapterId === definition.chapterId);
    assert.ok(node, id);
    assert.ok(edges.some(edge => edge.from === node.id || edge.to === node.id), id);
    assert.ok(labsForChapter(definition.chapterId).includes(id), id);
    const start = model({}, 0);
    for (const frame of [0, 1, start.totalSteps]) {
      const svg = continuityVisuals[id]({}, model({}, frame));
      assert.match(svg, /role="img" aria-label="[^"]+"/);
      assert.doesNotMatch(svg, /NaN|Infinity|undefined/);
    }
  }
});
