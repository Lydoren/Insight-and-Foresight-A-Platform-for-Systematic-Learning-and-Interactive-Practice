import assert from 'node:assert/strict';
import test from 'node:test';
import {
  studyRows, rawRows, projectRows, cleanRows, summarizeRows, replayOrder, replayRows, joinRows,
} from '../src/tools/data-practice.js';

test('基础表按首次出现的项目与行顺序保留计算来源，全表可以单独汇总', () => {
  assert.deepEqual(summarizeRows(studyRows), [
    { name:'打字', ids:['A01','A03'], sum:30, count:2, mean:15 },
    { name:'编程', ids:['A02','A04'], sum:40, count:2, mean:20 },
  ]);
  const reverse = [...studyRows].reverse();
  assert.deepEqual(summarizeRows(reverse).map(g => g.ids), [['A04','A02'],['A03','A01']]);
  assert.deepEqual(summarizeRows(studyRows, 'all'), [
    { name:'全部', ids:['A01','A02','A03','A04'], sum:70, count:4, mean:17.5 },
  ]);
});

test('缺失值不进入有效编号和分母，真实的零保留，空组没有平均数', () => {
  const blank = { name:'编程', ids:[], sum:0, count:0, mean:null };
  assert.deepEqual(summarizeRows(rawRows.slice(-2)), [
    blank, { name:'打字', ids:['A06'], sum:0, count:1, mean:0 },
  ]);
  assert.deepEqual(summarizeRows([]), []);
  assert.deepEqual(summarizeRows([], 'all'), [{ ...blank, name:'全部' }]);
  const unchanged = structuredClone(rawRows);
  const rows = cleanRows(rawRows, { dedupe:true });
  assert.deepEqual(rows.map(r => r.id), ['A01','A02','A03','A04','A05','A06']);
  assert.deepEqual(summarizeRows(rows, 'all'), [
    { name:'全部', ids:['A01','A02','A03','A04','A06'], sum:70, count:5, mean:14 },
  ]);
  const filled = cleanRows(rawRows, { dedupe:true, fillZero:true });
  assert.deepEqual(summarizeRows(filled)[1], { name:'编程', ids:['A02','A04','A05'], sum:40, count:3, mean:40/3 });
  assert.deepEqual(summarizeRows(cleanRows(rawRows, { fillZero:true }), 'all')[0].count, 7);
  rows[0].minutes = 1;
  assert.deepEqual(rawRows, unchanged);
});

test('先按原始值核对字段，列顺序不影响去重，同编号不同记录不可误删', () => {
  const rows = [
    { id:'A', topic:'打字', minutes:null },
    { id:'A', topic:'打字', minutes:0 },
    { minutes:null, topic:'打字', id:'A' },
    { id:'A', topic:'编程', minutes:0 },
  ];
  assert.deepEqual(cleanRows(rows), rows);
  assert.deepEqual(cleanRows(rows, { dedupe:true }), [rows[0], rows[1], rows[3]]);
  assert.deepEqual(cleanRows(rows, { dedupe:true, fillZero:true }), [rows[1], rows[1], rows[3]]);
});

test('按原记录重放，结果能追溯到去重后的 5 个有效用时', () => {
  const snapshot = structuredClone(rawRows);
  assert.deepEqual(replayOrder, ['去掉重复记录','按项目分组','计算平均用时']);
  const result = replayRows(replayOrder);
  assert.equal(result.ok, true);
  assert.equal(result.error, '');
  assert.deepEqual(result.steps.map(step => step.label), replayOrder);
  assert.match(result.steps[0].note, /A02.*7.*6/u);
  assert.match(result.steps[1].note, /打字.*3.*编程.*2/u);
  assert.match(result.steps[2].note, /30 ÷ 3 = 10.*40 ÷ 2 = 20/u);
  assert.deepEqual(result.groups, [
    { name:'打字', ids:['A01','A03','A06'], sum:30, count:3, mean:10 },
    { name:'编程', ids:['A02','A04'], sum:40, count:2, mean:20 },
  ]);
  result.groups[0].ids.length = 0;
  assert.deepEqual(replayRows(replayOrder).groups, summarizeRows(cleanRows(rawRows, { dedupe:true })));
  assert.deepEqual(rawRows, snapshot);
});

test('另外五种顺序在第一处偏离记录时停下，区分实验约定与计算依赖', () => {
  const [d,g,m] = replayOrder;
  for (const [order, completed, reason] of [
    [[g,d,m], [], /组内也可以去重/u],
    [[g,m,d], [], /组内也可以去重/u],
    [[m,d,g], [], /还没有按项目分组/u],
    [[m,g,d], [], /还没有按项目分组/u],
    [[d,m,g], [d], /还没有按项目分组/u],
    [[], [], /下一步.*去掉重复记录/u],
    [[d,g], [d,g], /下一步.*计算平均用时/u],
    [[d,d,g,m], [d], /重复/u],
    [[d,'删除零值',g,m], [d], /不在原分析记录/u],
  ]) {
    const result = replayRows(order);
    assert.equal(result.ok, false);
    assert.deepEqual(result.steps.map(step => step.label), completed);
    assert.deepEqual(result.groups, []);
    assert.match(result.error, reason);
  }
});

test('按项目连接逐条保留多对多组合，能看出同一次用时被计入两次', () => {
  const joined = joinRows(studyRows, projectRows);
  assert.deepEqual(joined.map(row => [row.id, row.mentor]), [
    ['A01','小禾'], ['A02','阿远'], ['A02','小满'], ['A03','小禾'], ['A04','阿远'], ['A04','小满'],
  ]);
  assert.deepEqual(summarizeRows(joined, 'all')[0], {
    name:'全部', ids:['A01','A02','A02','A03','A04','A04'], sum:110, count:6, mean:110/6,
  });
  assert.deepEqual(cleanRows(joined, { dedupe:true }), joined);
  assert.deepEqual(joinRows([studyRows[0],studyRows[0]], [projectRows[0],projectRows[0]]).length, 4);
});

test('等值内连接跳过未匹配行与空键，保留已匹配行的空用时', () => {
  assert.deepEqual(joinRows([], projectRows), []);
  assert.deepEqual(joinRows(studyRows, []), []);
  assert.deepEqual(joinRows([rawRows[5], rawRows[6], { id:'A07', topic:null, minutes:1 }], [
    projectRows[1], { topic:null, mentor:'小禾' },
  ]), [{ id:'A05', topic:'编程', minutes:null, mentor:'阿远' }]);
});
