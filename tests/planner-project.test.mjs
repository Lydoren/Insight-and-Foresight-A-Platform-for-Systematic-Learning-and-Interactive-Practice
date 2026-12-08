import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { checkedPlan, compareDuration, runPlanCase, solvePlan, starterPlan, verifyOptimum } from '../assets/task-planner/model.mjs';
import { createPlannerArchive } from '../src/tools/planner-project-download.js';

test('基准和时长变化产生可对照的最优见证，原清单不被改写', () => {
  const baseline = solvePlan(starterPlan);
  assert.deepEqual(baseline.manual.ids, ['C']);
  assert.deepEqual(baseline.best, { ids:['A','B'], hours:5, value:8 });
  const comparison = compareDuration(starterPlan, { id:'B', hours:4 }, baseline);
  assert.deepEqual(comparison.result.best, { ids:['C'], hours:4, value:6 });
  assert.equal(comparison.original.overBudget, 1);
  assert.equal(starterPlan.tasks[1].hours, 3);
});

test('必做约束、缺项、零预算和同分结果按约定区分', () => {
  const input = checkedPlan(starterPlan);
  input.tasks[0].mandatory = true;
  const missing = solvePlan(input);
  assert.equal(missing.manual.feasible, false);
  assert.deepEqual(missing.manual.missing, ['A']);
  assert.deepEqual(missing.best.ids, ['A','B']);
  input.budget = 0;
  assert.equal(solvePlan(input).best, null);
  assert.equal(verifyOptimum(input), null);
  input.tasks[0].mandatory = false;
  assert.deepEqual(solvePlan(input).best, { ids:[], hours:0, value:0 });
  const tie = solvePlan({ ...input, budget:3, tasks:[
    { ...input.tasks[0], hours:2, value:5 },
    { ...input.tasks[1], hours:1, value:5 },
    { ...input.tasks[2], hours:3, value:10 },
  ] });
  assert.equal(tie.tiedBest, 2);
  assert.deepEqual(tie.best.ids, ['A','B']);
  assert.throws(() => solvePlan({ ...input, budget:1.5 }), /时间预算/u);
  assert.throws(() => solvePlan({ ...input, tasks:[input.tasks[0],input.tasks[0]] }), /编号/u);
});

test('枚举与独立 0/1 动态规划在有必做和零收益时一致', () => {
  for (let sample = 0; sample < 120; sample += 1) {
    const plan = { budget:sample % 25, tasks:[...'ABCDEFGH'].map((id, index) => ({
      id, name:'任务 ' + id, hours:1 + ((sample + 1) * (index + 3)) % 17,
      value:(sample * (index + 1) + index) % 31, selected:index === 1, mandatory:(sample + index * 3) % 11 === 0,
    })) };
    const result = solvePlan(plan);
    assert.equal(result.best?.value ?? null, verifyOptimum(plan), 'case ' + sample);
  }
  const wrong = runPlanCase({ plan:starterPlan, change:{ id:'B', hours:4 }, check:{ stage:'changed', value:7 } });
  assert.equal(wrong.independent.changed.passed, true);
  assert.deepEqual(wrong.assertion, { expected:7, actual:6, passed:false });
});

test('下载的 ZIP 包含可独立运行的源代码、个人数据和验收', async () => {
  const data = { plan:starterPlan, change:{ id:'B', hours:4 }, check:{ stage:'changed', value:6 } };
  const zip = await createPlannerArchive(data, { fetch: async url => new Response(await readFile(url)) });
  const raw = Buffer.from(await zip.arrayBuffer());
  const entries = new Map();
  let offset = 0;
  while (raw.readUInt32LE(offset) === 0x04034b50) {
    const length = raw.readUInt16LE(offset+26);
    const start = offset+30+length+raw.readUInt16LE(offset+28);
    const end = start + raw.readUInt32LE(offset+18);
    entries.set(raw.toString('utf8',offset+30,offset+30+length), raw.toString('utf8',start,end));
    offset = end;
  }
  assert.equal(entries.size, 6);
  assert.deepEqual(JSON.parse(entries.get('shiji-task-planner/case.json')), data);
  assert.equal(JSON.parse(entries.get('shiji-task-planner/package.json')).scripts.test, 'node --test verify.mjs');
  assert.match(entries.get('shiji-task-planner/planner.mjs'), /runPlanCase/u);
  assert.match(entries.get('shiji-task-planner/verify.mjs'), /独立动态规划/u);
});
