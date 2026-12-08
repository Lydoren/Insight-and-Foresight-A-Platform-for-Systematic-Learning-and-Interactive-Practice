import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { dashboardView, readDashboardData, runDashboard, sampleDashboardCSV } from './model.mjs';

const source = await readFile(new URL('../../records.txt', import.meta.url), 'utf8');
const settings = JSON.parse(await readFile(new URL('../../filters.json', import.meta.url), 'utf8'));
const run = runDashboard(source, settings);

test('固定小样本保留缺失记录，均值只使用有效分母', () => {
  const result = dashboardView(readDashboardData(sampleDashboardCSV));
  assert.deepEqual(result.totals, { count:7, valid:6, missing:1, sum:30, mean:5 });
  assert.deepEqual(result.groups.map(group => group.mean), [4, 6]);
});

test('导入后的分组、计数与实际过滤记录一致', () => {
  const { view } = run;
  const { group, from, to } = view.filters;
  assert.ok(view.rows.every(row => (!group || row.group === group) && (!from || row.date >= from) && (!to || row.date <= to)));
  assert.equal(view.groups.reduce((sum, item) => sum + item.count, 0), view.totals.count);
  assert.equal(view.groups.reduce((sum, item) => sum + item.valid, 0), view.totals.valid);
  assert.equal(view.groups.reduce((sum, item) => sum + item.missing, 0), view.totals.missing);
});

test('独立逐条计算分母与均值', () => {
  assert.equal(run.independent, true);
});

if (run.assertion) {
  test('按自定有效条数和均值验收', () => assert.deepEqual(run.assertion.actual, run.assertion.expected));
}
