import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { loadMicroPython } from '../assets/code-runner/micropython.mjs';
import { decodeStudyMinutesConfig, encodeStudyMinutesConfig, studyMinutesPlan } from '../src/tools/study-minutes-trace.js';

test('默认轨迹从调用到返回，零分钟仍被读取和累加', () => {
  const plan = studyMinutesPlan();
  assert.deepEqual(plan.config, { task: 'total', minutes: [15, 0, 25], minimum: 0, variant: 'correct' });
  assert.equal(plan.result, 40);
  assert.deepEqual(plan.frames.map(({ line }) => line), [
    'call', 'initTotal', 'initIndex',
    'guard', 'read', 'add', 'advance', 'guard', 'read', 'add', 'advance', 'guard', 'read', 'add', 'advance',
    'guard', 'return',
  ]);
  assert.deepEqual(plan.frames.filter(frame => frame.line === 'read').map(frame => frame.after.item), [15, 0, 25]);
  assert.deepEqual(plan.frames.filter(frame => frame.line === 'add').map(frame => frame.after.total), [15, 15, 40]);
  assert.deepEqual(plan.frames[0], {
    line: 'call',
    before: { index: null, item: null, total: null, result: null },
    after: { index: null, item: null, total: null, result: null },
    condition: null,
    next: 'initTotal',
  });
  assert.deepEqual(plan.frames.at(-2), {
    line: 'guard',
    before: { index: 3, item: 25, total: 40, result: null },
    after: { index: 3, item: 25, total: 40, result: null },
    condition: false,
    operands: [3, 3],
    next: 'return',
  });
  assert.deepEqual(plan.frames.at(-1).after, { index: 3, item: 25, total: 40, result: 40 });
});

test('空列表只检查一次条件，零分钟与未初始化区分，筛选包含相等项', () => {
  for (const task of ['total', 'filtered']) {
    for (const variant of ['correct', 'reset']) {
      const empty = studyMinutesPlan({ task, variant, minutes: [] });
      assert.equal(empty.result, 0);
      assert.deepEqual(empty.frames.map(frame => frame.line), ['call', 'initTotal', 'initIndex', 'guard', 'return']);
      assert.equal(empty.frames[3].condition, false);
      assert.deepEqual(empty.frames[3].operands, [0, 0]);
    }
  }

  const zero = studyMinutesPlan({ task: 'filtered', minutes: [0], minimum: 0 });
  assert.equal(zero.frames.find(frame => frame.line === 'read').before.item, null);
  assert.equal(zero.frames.find(frame => frame.line === 'read').after.item, 0);
  assert.equal(zero.frames.find(frame => frame.line === 'checkMinimum').condition, true);

  const filtered = studyMinutesPlan({ task: 'filtered', minutes: [15, 6, 25], minimum: 15 });
  assert.equal(filtered.result, 40);
  assert.deepEqual(filtered.frames.filter(frame => frame.line === 'checkMinimum').map(frame =>
    [frame.operands, frame.condition, frame.next]), [[[15, 15], true, 'add'], [[6, 15], false, 'advance'], [[25, 15], true, 'add']]);
});

test('归零变体只在每轮读取后重设累加值，精确暴露第一次状态分歧', () => {
  const reset = studyMinutesPlan({ variant: 'reset' });
  assert.equal(reset.result, 25);
  assert.deepEqual(reset.frames.filter(frame => frame.line === 'reset').map(frame =>
    [frame.before.index, frame.before.item, frame.before.total, frame.after.total, frame.next]), [
    [0, 15, 0, 0, 'add'],
    [1, 0, 15, 0, 'add'],
    [2, 25, 0, 0, 'add'],
  ]);
  const filtered = studyMinutesPlan({ task: 'filtered', variant: 'reset', minutes: [9, 1], minimum: 5 });
  assert.equal(filtered.result, 0);
  assert.equal(studyMinutesPlan({ task: 'filtered', minutes: [9, 1], minimum: 5 }).result, 9);
});

test('逐帧保存变更前后与下一行，返回前结果始终为空', () => {
  const minutes = Object.freeze([15, 0, 15, 1440]);
  const raw = Object.freeze({ task: 'filtered', minutes, minimum: 15, variant: 'reset' });
  const plan = studyMinutesPlan(raw);
  const allowed = new Set(plan.lines.map(line => line.id));
  assert.equal(allowed.size, plan.lines.length);
  assert.deepEqual(plan.config.minutes, minutes);
  assert.notEqual(plan.config.minutes, minutes);

  for (let position = 0; position < plan.frames.length; position++) {
    const frame = plan.frames[position];
    const previous = plan.frames[position - 1];
    assert.ok(allowed.has(frame.line));
    assert.equal(frame.next, plan.frames[position + 1]?.line ?? null);
    if (previous) {
      assert.deepEqual(frame.before, previous.after);
      assert.notEqual(frame.before, previous.after);
    }
    assert.equal(frame.before.result, null);
    if (frame.line !== 'return') assert.equal(frame.after.result, null);
  }
  assert.equal(plan.frames.at(-1).after.result, 1440);
});

test('输入裁剪上限与总计门槛归一化，回放 token 可严格往返', () => {
  const max = { task: 'filtered', variant: 'correct', minutes: Array(60).fill(1440), minimum: 1440 };
  const maxPlan = studyMinutesPlan(max);
  assert.equal(maxPlan.result, 86400);
  assert.equal(maxPlan.frames.length, 305);
  const empty = { task: 'filtered', variant: 'reset', minutes: [], minimum: 17 };
  const zeros = { task: 'filtered', variant: 'correct', minutes: [-0, 0], minimum: -0 };
  for (const config of [max,empty,zeros,studyMinutesPlan().config, { ...max, task: 'total' }]) {
    const token = encodeStudyMinutesConfig(config);
    assert.ok(token.length < 250);
    assert.match(token,/^[0-9a-z.-]+$/u);
    assert.deepEqual(decodeStudyMinutesConfig(token), studyMinutesPlan(config).config);
    assert.equal(encodeStudyMinutesConfig(decodeStudyMinutesConfig(token)),token);
  }
  assert.equal(studyMinutesPlan({ task: 'total', minimum: 900 }).config.minimum, 0);

  for (const raw of [null, [], 'text', new Date(), { task:'else' }, { minutes:[0, '0'] }, { minutes:[1.5] },
    { minutes:[-1] }, { minutes:Array(1) }, { minutes:[1441] }, { minutes:Array(61).fill(0) }, { minutes:null },
    { minimum:1441 }, { minimum:'1' }, { minimum:NaN }, { variant:'missing' }]) {
    assert.equal(studyMinutesPlan(raw), null);
    assert.equal(encodeStudyMinutesConfig(raw), null);
  }
  for (const token of ['', 'v2.tc.0.0', 'v1.tc.1.0', 'v1.tc.0.000', 'v1.tc.0.141', 'v1.tc.0.0-', 'v1.tc.0.0\n',
    'v1.tc.0.1/0', 'v1.tc.0.-0', 'v1.fq.0.0', 'v1.tc.0.' + Array(61).fill('0').join('-'), null]) {
    assert.equal(decodeStudyMinutesConfig(token), null, String(token));
  }
});

test('实际运行所显示的 JavaScript 和本站 MicroPython，逐类核对末帧总计', async () => {
  const wasmBinary = await readFile(new URL('../assets/code-runner/micropython.wasm',import.meta.url));
  const python = await loadMicroPython({ wasmBinary, heapsize: 1024 * 1024 });
  const cases = [
    {},
    { minutes: [] },
    { minutes: [1440, 1440, 0] },
    { variant:'reset', minutes:[3,1] },
    { task:'filtered', minimum:15, minutes:[15,6,25] },
    { task:'filtered', minimum:15, variant:'reset', minutes:[15,1] },
    { task:'filtered', minutes:[], variant:'reset', minimum:1 },
  ];
  for (const config of cases) {
    const plan = studyMinutesPlan(config);
    const input = { minutes:plan.config.minutes, minMinutes:plan.config.minimum };
    const code = language => plan.lines.map(line => line[language]).join('\n');
    const javascriptResult = runInNewContext(code('javascript') + '\nsolve(input)', { input }, {timeout:100});
    python.globals.set('sample_json',JSON.stringify(input));
    python.runPython(code('python') + '\nimport json\nsample_result = solve(json.loads(sample_json))');
    assert.equal(javascriptResult,plan.result);
    assert.equal(python.globals.get('sample_result'),plan.result);
  }
});
