import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { sqlWorkbookDatasets, sqlWorkbookTasks } from '../src/content/sql-workbench.js';
import { cohortGroupSql } from '../src/content/cohort-metrics-course.js';
import { reconcileCohortGroups } from '../src/content/coding-cohort-metrics.js';
import { initializeSqlWorkbenchEngine, executeSqlWorkbench } from '../src/tools/sql-workbench-worker.js';

const wasm = new URL('../assets/sqlite-runtime/sqlite3.wasm', import.meta.url).href;
const realFetch = globalThis.fetch;
globalThis.fetch = async (resource, options) => String(resource) === wasm
  ? new Response(await readFile(new URL(resource)), { headers: { 'Content-Type': 'application/wasm' } })
  : realFetch(resource, options);
const sqlite = await initializeSqlWorkbenchEngine().finally(() => { globalThis.fetch = realFetch; });

const query = (sql, options = {}) => executeSqlWorkbench(sqlite, { sql, action:'query', indexed:false, ...options });
const check = (task, sql) => query(sql, { action:'check', taskId:task.id, indexed:Boolean(task.requiresIndex) });

test('分组课讲义在真实 SQLite 中复算分组，直接从名单独立求出总体', () => {
  const grouping = query(cohortGroupSql);
  assert.equal(grouping.ok, true, grouping.error);
  assert.deepEqual(grouping.columns, ['tag','eligible','known','done']);
  const { groups, overall } = reconcileCohortGroups.cases[0].expected;
  assert.deepEqual(grouping.rows, groups.map(({ group, eligible, known, done }) => [group,eligible,known,done]));

  const withDuplicates = query(cohortGroupSql.replace('SELECT DISTINCT id, group_name', 'SELECT id, group_name'));
  assert.equal(withDuplicates.ok, true, withDuplicates.error);
  assert.deepEqual(withDuplicates.rows[0], ['web',3,3,2]);
  assert.deepEqual(withDuplicates.rows.slice(1), grouping.rows.slice(1));

  const noMembers = query(cohortGroupSql.replace('joined >= 3', 'joined >= 7'));
  assert.equal(noMembers.ok, true, noMembers.error);
  assert.deepEqual(noMembers.rows, [['web',0,0,0],['data',0,0,0],['unassigned',0,0,0]]);

  const direct = cohortGroupSql.replace(
    /\nSELECT l\.tag,[\s\S]*$/u,
    "\nSELECT COUNT(*) AS eligible, COUNT(status) AS known, COUNT(CASE WHEN status = 'done' THEN 1 END) AS done FROM eligible;",
  );
  const population = query(direct);
  assert.equal(population.ok, true, population.error);
  assert.deepEqual(population.rows, [[overall.eligible, overall.known, overall.done]]);
});

const expected = [
  [['ticket_id','priority'], [[4,3],[1,3],[5,2],[2,2]]],
  [['audit_id','note'], [[16,null],[14,''],[12,''],[11,null]]],
  [['ticket_id','audit_id','status'], [[3,14,'fail'],[2,11,'pass'],[2,12,'pass'],[2,13,'fail'],
    [1,11,'pass'],[1,12,'pass'],[1,13,'fail']]],
  [['ticket_id','audit_id'], [[3,null],[4,null],[5,null],[1,11],[1,12],[2,11],[2,12]]],
  [['ticket_id','audit_count','recorded_notes'], [[1,3,2],[2,3,2],[3,1,1],[4,0,0],[5,0,0]]],
  [['audit_id','note'], [[12,''],[11,null]]],
];

test('工单深讲义使用同一份表数据，六个参考查询核对确切行值与列次序', () => {
  for (const table of sqlWorkbookDatasets.lesson.tables) {
    const actual = query('SELECT * FROM ' + table.name + ' ORDER BY id');
    assert.deepEqual(actual.columns, table.columns);
    assert.deepEqual(actual.rows, table.rows);
  }
  for (const [index, task] of sqlWorkbookTasks.entries()) {
    const [columns, rows] = expected[index];
    const answer = check(task, task.answer);
    assert.equal(answer.ok, true, answer.error);
    assert.equal(answer.check.passed, true, task.id + ' ' + answer.check.message);
    assert.deepEqual([answer.columns, answer.rows], [columns, rows]);
    const starter = check(task, task.starter);
    assert.equal(starter.ok, true, task.id + ' ' + starter.error);
    assert.equal(starter.check.passed, false, task.id);
  }
});

test('核对数据排除省去排序、将通过条件移到 WHERE、混淆 NULL、空串和补空行的查询', () => {
  const [priority, notes, inner, left, counts] = sqlWorkbookTasks;
  const mutations = [
    [priority, priority.answer.replace(', ticket_id DESC', '')],
    [notes, notes.answer.replace('note IS NULL', 'note = NULL')],
    [notes, notes.answer.replace("OR note = ''", '')],
    [inner, inner.answer.replace('t.work_key = a.work_key', 't.work_key IS a.work_key')],
    [left, left.answer.replace(" AND a.status = 'pass'", "\nWHERE a.status = 'pass'")],
    [left, left.answer.replace(" AND a.status = 'pass'", "\nWHERE a.status = 'pass' OR a.id IS NULL")],
    [counts, counts.answer.replace('COUNT(a.id)', 'COUNT(*)')],
    [counts, counts.answer.replace('COUNT(a.note)', "COUNT(NULLIF(a.note, ''))")],
    ...sqlWorkbookTasks.map(task => [task, task.answer.replace(/\nORDER BY [^;]+;/u, ';')]),
  ];
  for (const [task, sql] of mutations) {
    const result = check(task, sql);
    assert.equal(result.ok, true, result.error);
    assert.equal(result.check.passed, false, task.id + '\n' + sql);
  }
  const fixedRows = check(notes, "SELECT id,note FROM audits WHERE id IN (16,14,12,11) ORDER BY id DESC");
  assert.deepEqual([fixedRows.check.primary, fixedRows.check.verification, fixedRows.check.passed], [true,false,false]);
});

test('通过复核的查询在启用复合索引后按两列搜索，结果保持一致', () => {
  const task = sqlWorkbookTasks.find(task => task.requiresIndex);
  const scan = query(task.answer, {action:'plan'});
  const search = query(task.answer, {action:'plan', indexed:true});
  assert.equal(scan.ok, true, scan.error);
  assert.equal(search.ok, true, search.error);
  assert.deepEqual(scan.rows, search.rows);
  const details = plan => plan.rows.map(row => row[plan.columns.indexOf('detail')]);
  assert.ok(details(scan.plan).some(text => /^SCAN audits/u.test(text)));
  assert.ok(details(search.plan).some(text =>
    /^SEARCH audits USING INDEX idx_audits_key_status \(work_key=\? AND status=\?\)/u.test(text)));
});
