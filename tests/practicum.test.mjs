import assert from 'node:assert/strict';
import test from 'node:test';
import { teachingPlans } from '../src/content/teaching-plans.js';
import { courses } from '../src/content/index.js';
import { courseDependencies, learningSystems } from '../src/content/course-system.js';
import { labDefinitions } from '../src/labs/index.js';
import { createDefaultState, loadState, saveState } from '../src/core/storage.js';
import { checkPracticumAnswer, practicumRecord, practicumReport } from '../src/tools/practicum.js';

test('teaching plans retain all stage courses and use real same-discipline experiment routes', () => {
  assert.deepEqual(Object.keys(teachingPlans).sort(), Object.keys(learningSystems).sort());
  for (const [subject, plan] of Object.entries(teachingPlans)) {
    const { stages } = learningSystems[subject];
    assert.deepEqual(Object.keys(plan.stages), stages.map(stage => stage.id));
    assert.ok(plan.title && plan.intro && plan.deliverable);
    const learned = new Set();
    for (const stage of stages) {
      const { question, objectives, sequence, pitfall, bridge, task } = plan.stages[stage.id];
      assert.deepEqual(sequence.map(item => item.courseId).sort(), [...stage.courseIds].sort());
      assert.ok(question && objectives.length >= 2 && pitfall && bridge);
      for (const { courseId, focus } of sequence) {
        assert.ok(focus && courses.some(course => course.id === courseId));
        for (const prerequisite of courseDependencies[courseId] ?? []) {
          assert.ok(learned.has(prerequisite), courseId + ' requires ' + prerequisite);
        }
        learned.add(courseId);
      }
      assert.ok(stage.courseIds.includes(task.courseId));
      assert.equal(labDefinitions[task.experiment]?.subject, subject);
      assert.ok(task.scenario && task.prompt && task.reasoning && task.deliverable);
      assert.ok(Number.isFinite(task.answer) && Number.isFinite(task.tolerance) && task.tolerance >= 0);
    }
  }
});

test('all 16 expected results agree with independent computations from the stated scenarios', () => {
  const combinations = (n) => n * (n - 1) / 2;
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  const stopEnergy = 4 * 1.2 ** 2 / 2;
  const endAddress = 144 + 4 * 24 - 1;
  const peakQueue = Math.max(...[1, 1, -1, 1, 1, 1].map((_, index, events) =>
    events.slice(0, index + 1).reduce((waiting, change) => waiting + change, 0)));
  const validRequests = [['A', 30], ['B', 0], ['C', 10], ['A', 45], ['D', 120], ['E', 150], ['F', 60], ['G', 90]];
  const uniqueRequests = new Set(validRequests.filter(([, minutes]) => minutes >= 10 && minutes <= 120)
    .map(([id]) => id));
  let available = 2;
  let completed = 0;
  for (const event of ['borrow', 'borrow', 'borrow', 'return', 'borrow']) {
    if (event === 'return') available += 1;
    else if (available > 0) {
      available -= 1;
      completed += 1;
    }
  }
  const expected = {
    math: {
      quantity: (3000 - 60 * 40) / (90 - 60),
      change: Number((6 + 1.6 / Math.PI).toFixed(2)),
      discrete: combinations(3) / combinations(5) * 100,
      models: Math.floor((7200 - Math.max(6760, 6990, 7120)) / 40),
    },
    physics: {
      motion: stopEnergy / 6 * 100,
      waves: Number((343 * 0.007 / 2).toFixed(2)),
      transport: 25 * stopEnergy * 0.8 / (0.08 * 600),
      systems: (1.10 - 0.05 - 1.2 * 0.15 - stopEnergy / 4.8 - 0.15) * 100,
    },
    cs: {
      software: uniqueRequests.size,
      structures: peakQueue,
      hardware: endAddress % 64 + 1,
      applications: completed,
    },
    data: {
      collection: 32 + 28 + 24,
      comparison: (14 * 3 + 6 - 10 * 3 - 5) / 4,
      prediction: mean([84, 88, 92]),
      evaluation: (94 - (88 + 2)) * 4 + ((91 + 2) - 87),
    },
  };
  for (const [subject, stages] of Object.entries(expected)) {
    for (const [id, result] of Object.entries(stages)) {
      const { task } = teachingPlans[subject].stages[id];
      assert.ok(Math.abs(task.answer - result) < 1e-10, subject + '/' + id);
      assert.equal(checkPracticumAnswer(task, String(task.answer)), true, subject + '/' + id);
      assert.equal(checkPracticumAnswer(task, String(task.answer + 1)), false, subject + '/' + id);
    }
  }
});

test('answer checking accepts finite decimals and rejects ambiguous numeric input', () => {
  const { task } = teachingPlans.math.stages.change;
  assert.equal(checkPracticumAnswer(task, ' ６．５１ '), true);
  assert.equal(checkPracticumAnswer(task, '651e-2'), true);
  assert.equal(checkPracticumAnswer(task, '6.515'), true);
  assert.equal(checkPracticumAnswer(task, '6.516'), false);
  for (const value of [null, true, '', ' ', '6.5e', '6.51kWh', '0x10', 'NaN', 'Infinity', '1e999', '0'.repeat(65)]) {
    assert.equal(checkPracticumAnswer(task, value), null, String(value));
  }
  assert.equal(practicumRecord({ answer: '2.', note: '草稿', checked: true }).checked, true);
  assert.equal(practicumRecord({ answer: '2e', checked: true }).checked, false);
  assert.equal(practicumRecord({ answer: '2'.padEnd(65), checked: true }).checked, false);
});

test('report covers all four stages and releases the reference only after a valid check', () => {
  const plan = teachingPlans.cs;
  const [first, second] = Object.keys(plan.stages);
  const report = practicumReport('cs', {
    ['cs/' + first]: { answer: '0', note: '记下边界\n<script>x</script>', checked: true },
    ['cs/' + second]: { answer: '1e', note: '继续检查', checked: true },
  });
  assert.equal(report.split('\n## ').length, 5);
  assert.ok(report.includes(plan.deliverable));
  assert.ok(report.includes(plan.stages[first].task.reasoning));
  assert.ok(!report.includes(plan.stages[second].task.reasoning));
  assert.ok(report.includes('核对状态：数值需复核'));
  assert.ok(report.includes('核对状态：待核对'));
  assert.ok(report.includes('\n    记下边界\n    <script>x</script>'));
  assert.equal(practicumReport('__proto__'), '');
});

test('old local records migrate and only known practicum records are retained', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let payload = JSON.stringify({ completed: ['math-basics/lesson'], notes: { 'math-basics/lesson': '原有笔记' } });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: () => payload, setItem: (_key, text) => { payload = text; } },
  });
  try {
    const state = loadState();
    assert.deepEqual(state.practicum, {});
    state.practicum = {
      'math/quantity': { answer: '20', note: '草稿'.repeat(3000), checked: true, correct: false },
      'math/change': { answer: '6.5e', note: 23, checked: true },
      'cs/structures': { answer: '', note: '只记录了做法', checked: false },
      'cs/hardware': [],
      'math/missing': { answer: '3' },
      ['__proto__']: { polluted: true },
    };
    assert.equal(saveState(state), true);
    const restored = loadState();
    assert.deepEqual(restored.completed, ['math-basics/lesson']);
    assert.deepEqual(restored.notes, { 'math-basics/lesson': '原有笔记' });
    assert.deepEqual(restored.practicum, {
      'math/quantity': { answer: '20', note: '草稿'.repeat(2500), checked: true },
      'math/change': { answer: '6.5e', note: '', checked: false },
      'cs/structures': { answer: '', note: '只记录了做法', checked: false },
    });
    assert.deepEqual(createDefaultState().practicum, {});
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
