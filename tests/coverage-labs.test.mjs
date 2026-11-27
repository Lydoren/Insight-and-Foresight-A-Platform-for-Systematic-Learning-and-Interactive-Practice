import test from 'node:test';
import assert from 'node:assert/strict';
import { foundationModels as models } from '../src/labs/coverage-foundations.js';
import { coverageDataModels } from '../src/labs/coverage-data.js';
import { coverageMathModels } from '../src/labs/coverage-math.js';
import { coveragePhysicsModels } from '../src/labs/coverage-physics.js';
import { revisedChapters, experimentBindings } from '../src/content/revision.js';
import { courses, questions, knowledge } from '../src/content/index.js';

const close = (actual, expected, tolerance = 1e-8) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≠ ${expected}`);

test('二项分布概率归一、二次试验精确概率和经验频率可重复核算', () => {
  const result = models.binomialTrials({ n: 2, probability: 50 }, 100);
  assert.deepEqual(result.exact, [.25, .5, .25]);
  assert.equal(result.counts.reduce((a, b) => a + b), 1000);
  close(result.exact.reduce((total, probability) => total + probability, 0), 1);
  close(result.expected, 1);
  assert.deepEqual(result, models.binomialTrials({ n: 2, probability: 50 }, 100));
  assert.equal(models.binomialTrials({}, 0).mean, null);
});

test('真实读写交错丢失一次更新，串行和原子操作保留两次更新', () => {
  assert.equal(models.lostUpdate({ schedule: 'interleaved' }, 4).shared, 1);
  assert.equal(models.lostUpdate({ schedule: 'serial' }, 4).shared, 2);
  assert.equal(models.lostUpdate({ schedule: 'atomic' }, 2).shared, 2);
  const middle = models.lostUpdate({ initial: 3 }, 2);
  assert.deepEqual(middle.local, { A: 3, B: 3 });
  assert.equal(middle.shared, 3);
});

test('热平衡用开尔文算熵且总能量守恒，反向初温也有效', () => {
  for (const hot of [30, 80, 100]) for (const cold of [0, 30, 60]) for (const capacity of [50, 100, 200]) {
    let previousEntropy = 0;
    for (let frame = 0; frame <= 100; frame++) {
      const r = models.thermalBalance({ hot, cold, capacity }, frame);
      close(100 * r.temperatureA + capacity * r.temperatureB, 100 * hot + capacity * cold);
      assert.ok(r.entropy >= previousEntropy - 1e-9);
      previousEntropy = r.entropy;
    }
  }
  const equilibrium = models.thermalBalance({ hot: 30, cold: 30 }, 100);
  close(equilibrium.entropy, 0);
  close(equilibrium.temperatureA, 30);
});

test('按记录的记忆模型命中全部对象，按对象的独立检验仅一半正确', () => {
  assert.equal(models.groupedValidation({ split: 'record' }, 4).accuracy, 1);
  const isolated = models.groupedValidation({ split: 'object' }, 4);
  assert.equal(isolated.accuracy, .5);
  assert.equal(isolated.overlap, 0);
  assert.equal(isolated.tested, 4);
  assert.equal(models.groupedValidation({}, 0).accuracy, null);
});

test('阈值扫描从所选边界单调前进，入队数量下降、漏检数量上升', () => {
  let prior = coverageDataModels.reviewThreshold({ threshold: 50 }, 0);
  for (let step = 1; step <= prior.totalSteps; step++) {
    const next = coverageDataModels.reviewThreshold({ threshold: 50 }, step);
    assert.equal(next.threshold, prior.threshold + 5);
    assert.ok(next.queue <= prior.queue);
    assert.ok(next.missed >= prior.missed);
    prior = next;
  }
  assert.equal(prior.threshold, 100);
  assert.equal(prior.queue, 0);
});

test('切向导数为零，最大上升率为梯度模，转盘的功等于动能变化', () => {
  for (const frame of [0, 30, 90, 120]) {
    close(coverageMathModels.surfaceGradient({ mode: 'tangent' }, frame).directionalDerivative, 0);
    const rise = coverageMathModels.surfaceGradient({ mode: 'ascent' }, frame);
    close(rise.directionalDerivative, rise.gradientNorm);
    const rotor = coveragePhysicsModels.rotorInertia({}, frame);
    close(rotor.work, rotor.kinetic);
  }
});

test('深化正文、图谱说明、独立题目和十二个实验入口一致', () => {
  const chapters = new Map(courses.flatMap(course => course.chapters.map(chapter => [chapter.id, chapter])));
  assert.equal(Object.keys(revisedChapters).length, 132);
  for (const [id, revision] of Object.entries(revisedChapters)) {
    const chapter = chapters.get(id);
    assert.deepEqual(chapter.body, revision.body);
    assert.equal(chapter.formula, revision.depth.formula);
    assert.ok(knowledge.find(node => node.chapterId === id).description.includes(revision.body[0]));
    assert.equal(questions.filter(question => question.chapterId === id && question.id.startsWith('q-revision-')).length, revision.questions.length);
  }
  for (const [chapterId, labId] of Object.entries(experimentBindings)) {
    assert.equal(chapters.get(chapterId).simulation, labId);
    assert.equal(knowledge.find(node => node.chapterId === chapterId).experiment, labId);
  }
});
