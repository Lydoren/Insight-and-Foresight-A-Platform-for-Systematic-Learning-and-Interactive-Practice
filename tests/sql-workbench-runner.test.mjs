import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { sqlWorkbookTasks } from '../src/content/sql-workbench.js';
import { createSqlWorkbenchRunner } from '../src/tools/sql-workbench-runner.js';
import { executeSqlWorkbench, initializeSqlWorkbenchEngine } from '../src/tools/sql-workbench-worker.js';

const wasm = new URL('../assets/sqlite-runtime/sqlite3.wasm', import.meta.url).href;
const sqlite = await (async () => {
  const fetch = globalThis.fetch;
  globalThis.fetch = async (resource, options) => String(resource) === wasm
    ? new Response(await readFile(new URL(resource)), { headers: { 'Content-Type': 'application/wasm' } })
    : fetch(resource, options);
  try {
    return await initializeSqlWorkbenchEngine();
  } finally {
    globalThis.fetch = fetch;
  }
})();
const query = (sql, settings = {}) => executeSqlWorkbench(sqlite, { sql, action: 'query', indexed: false, ...settings });

test('真实 SQLite 保持 NULL、空串、零、分号字符串和精确整数', () => {
  const result = query("/* lesson */ SELECT NULL AS missing, '' AS blank, 0 AS zero, 'a;b' AS note, 9223372036854775807 AS exact; -- end");
  assert.deepEqual(result, {
    ok: true, version: '3.54.1', columns: ['missing','blank','zero','note','exact'],
    rows: [[null,'',0,'a;b','9223372036854775807']], truncated: false,
  });
  assert.deepEqual(query('SELECT char(65, 0, 66)').rows, [['A\u0000B']]);
  assert.deepEqual(query('SELECT count(*) AS n FROM tickets').rows, [[5]]);
});

test('本地查询只读取教学表，一次只接受一条真实语句', () => {
  for (const sql of [
    'SELECT 1; SELECT 2', "PRAGMA query_only=OFF", "ATTACH DATABASE ':memory:' AS extra",
    'SELECT name FROM sqlite_schema', 'DELETE FROM tickets RETURNING id',
    "SELECT load_extension('placeholder')", "SELECT 1; DELETE FROM tickets", 'SELECT 1\u0000; SELECT 2',
  ]) {
    const result = query(sql);
    assert.equal(result.ok,false,sql);
    assert.equal(typeof result.error,'string',sql);
  }
  assert.match(query('SELECT 1; SELECT 2').error,/只能执行一条/u);
  assert.deepEqual(query('SELECT id FROM tickets ORDER BY id').rows,[[1],[2],[3],[4],[5]]);
});

test('真实执行计划可加在查询结果之外，索引判定查看命名索引', () => {
  const exercise = sqlWorkbookTasks.find(task => task.requiresIndex);
  const request = { action: 'plan', indexed: true };
  const result = query(exercise.answer,request);
  assert.equal(result.ok,true,result.error);
  assert.ok(result.plan.columns.includes('detail'));
  assert.ok(result.plan.rows.length);
  const proper = query(exercise.answer,{action:'check',indexed:true,taskId:exercise.id});
  assert.equal(proper.ok,true,proper.error);
  assert.equal(proper.check.passed,true,proper.check.message);
  const noIndex = query(exercise.answer,{action:'check',indexed:false,taskId:exercise.id});
  assert.equal(noIndex.ok,true,noIndex.error);
  assert.equal(noIndex.check.passed,false);
  const scan = query(`SELECT id, note FROM audits INDEXED BY idx_audits_key_status
    WHERE substr(work_key,1) = 'A' AND status = 'pass' ORDER BY id DESC`,
    {action:'check',indexed:true,taskId:exercise.id});
  assert.equal(scan.ok,true,scan.error);
  assert.deepEqual([scan.check.primary,scan.check.verification,scan.check.passed],[true,true,false]);
  assert.ok(scan.plan.rows.some(row => /SCAN.*idx_audits_key_status/u.test(row.at(-1))));
});

test('全部参考查询同时通过教学数据和独立核对数据', () => {
  for (const task of sqlWorkbookTasks) {
    const result = query(task.answer,{action:'check',taskId:task.id,indexed:Boolean(task.requiresIndex)});
    assert.equal(result.ok,true,result.error);
    assert.deepEqual([result.check.primary,result.check.verification,result.check.passed],
      [true,true,true],task.id + ' ' + result.check.message);
  }
});

test('别名不参与核对，教学表硬编码答案不能通过另一组数据', () => {
  const priority = query('SELECT id,priority FROM tickets WHERE priority>=2 ORDER BY priority DESC,id DESC',
    {action:'check',taskId:'ticket-priority'});
  assert.equal(priority.check.passed,true);
  const hardCoded = query('SELECT id,note FROM audits WHERE id IN(11,12,14,16) ORDER BY id DESC',
    {action:'check',taskId:'audit-notes'});
  assert.deepEqual([hardCoded.check.primary,hardCoded.check.verification,hardCoded.check.passed],[true,false,false]);
});

test('按行截断递归查询和过长文本，并标明不完整', () => {
  const result = query('WITH RECURSIVE seq(n) AS (VALUES(1) UNION ALL SELECT n+1 FROM seq WHERE n < 151) SELECT n FROM seq');
  assert.equal(result.ok,true,result.error);
  assert.equal(result.truncated,true);
  assert.equal(result.rows.length,150);
  assert.deepEqual(result.rows.at(-1),[150]);
  const text = query("SELECT printf('%3000s','x')");
  assert.equal(text.ok,true,text.error);
  assert.equal(text.truncated,true);
  assert.equal(text.rows[0][0].length,2048);
});

test('停止尚未完成的运行，下一次查询自动用全新 Worker', async () => {
  const oldWorker = Object.getOwnPropertyDescriptor(globalThis,'Worker');
  const workers = [];
  class MockWorker {
    constructor(url, options) {
      assert.match(url.href,/sql-workbench-worker\.js$/u);
      assert.equal(options.type,'module');
      workers.push(this);
    }
    postMessage(data) { this.message = data; }
    terminate() { this.terminated = true; }
  }
  Object.defineProperty(globalThis,'Worker',{configurable:true,value:MockWorker});
  const runner = createSqlWorkbenchRunner();
  try {
    const first = runner.run({sql:'SELECT 1'});
    runner.stop();
    assert.deepEqual(await first,{ok:false,error:'本次 SQL 已停止。'});
    assert.equal(workers[0].terminated,true);
    const second = runner.run({sql:'SELECT 2',action:'query',indexed:true});
    assert.equal(workers.length,2);
    const result = {ok:true,columns:['2'],rows:[[2]],version:'3.54.1',truncated:false};
    workers[0].onmessage({data:{id:workers[0].message.id,result:{ok:false,error:'stale'}}});
    workers[1].onmessage({data:{id:workers[1].message.id,result}});
    assert.deepEqual(await second,result);
  } finally {
    runner.dispose();
    if (oldWorker) Object.defineProperty(globalThis,'Worker',oldWorker);
    else delete globalThis.Worker;
  }
});
