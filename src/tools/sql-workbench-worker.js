import sqlite3InitModule from '../../assets/sqlite-runtime/sqlite3.mjs';
import { sqlWorkbookDatasets, sqlWorkbookIndex, sqlWorkbookTasks } from '../content/sql-workbench.js';

const timeoutMs = 1800;
const limits = { sql: 8000, columns: 40, rows: 150, cellBytes: 2048, output: 100000 };
const statementActions = new Set(['query', 'check', 'plan']);
const allowedFunctions = new Set([
  'abs', 'avg', 'char', 'coalesce', 'concat', 'concat_ws', 'count', 'cume_dist', 'date',
  'datetime', 'dense_rank', 'first_value', 'format', 'glob', 'group_concat', 'hex', 'if',
  'ifnull', 'iif', 'instr', 'julianday', 'lag', 'last_value', 'lead', 'length', 'like',
  'likelihood', 'likely', 'lower', 'ltrim', 'max', 'min', 'ntile', 'nullif', 'octet_length',
  'percent_rank', 'printf', 'quote', 'rank', 'replace', 'round', 'row_number', 'rtrim',
  'sign', 'sqlite_version', 'strftime', 'string_agg', 'substr', 'substring', 'sum',
  'time', 'total', 'trim', 'typeof', 'unicode', 'unixepoch', 'unlikely', 'upper',
]);
const decoder = new TextDecoder();
const minimumInteger = BigInt(Number.MIN_SAFE_INTEGER);
const maximumInteger = BigInt(Number.MAX_SAFE_INTEGER);

function protectDatabase(sqlite, db, dataset, deadline) {
  const { capi } = sqlite;
  const tables = new Set(dataset.tables.map(table => table.name.toLowerCase()));
  db.exec('PRAGMA query_only = ON');
  capi.sqlite3_limit(db.pointer, capi.SQLITE_LIMIT_LENGTH, 160000);
  capi.sqlite3_limit(db.pointer, capi.SQLITE_LIMIT_SQL_LENGTH, 26000);
  capi.sqlite3_limit(db.pointer, capi.SQLITE_LIMIT_COLUMN, limits.columns);
  const authorize = (_unused, action, first, second, database) => {
    if (action === capi.SQLITE_SELECT || action === capi.SQLITE_RECURSIVE) return capi.SQLITE_OK;
    if (action === capi.SQLITE_READ && (!database || database === 'main') && tables.has(String(first).toLowerCase())) {
      return capi.SQLITE_OK;
    }
    if (action === capi.SQLITE_FUNCTION && allowedFunctions.has(String(second).toLowerCase())) return capi.SQLITE_OK;
    return capi.SQLITE_DENY;
  };
  if (capi.sqlite3_set_authorizer(db.pointer, authorize, 0) !== capi.SQLITE_OK) {
    throw new Error('无法启用教学库的只读授权。');
  }
  capi.sqlite3_progress_handler(db.pointer, 1000, () => Number(performance.now() > deadline), 0);
}

function statementError(capi, db, rc) {
  if (rc === capi.SQLITE_AUTH || rc === capi.SQLITE_READONLY) {
    return new Error('只允许查询教学表及使用支持的函数。教学库为只读。');
  }
  if (rc === capi.SQLITE_INTERRUPT) return new Error('SQL 运行超时，请缩小查询范围。');
  return new Error(capi.sqlite3_errmsg(db.pointer));
}

function withStatement(sqlite, db, sql, useStatement) {
  const { capi, wasm } = sqlite;
  const scope = wasm.scopedAllocPush();
  let statement = 0;
  try {
    const [out, tailOut] = wasm.scopedAllocPtr(2);
    const source = wasm.scopedAllocCString(sql);
    const rc = capi.sqlite3_prepare_v3(db.pointer, source, -1, 0, out, tailOut);
    statement = wasm.peekPtr(out);
    if (rc !== capi.SQLITE_OK) throw statementError(capi, db, rc);
    if (!statement) throw new Error('请输入一条 SQL 查询。');

    const tail = wasm.peekPtr(tailOut);
    const trailing = capi.sqlite3_prepare_v3(db.pointer, tail, -1, 0, out, tailOut);
    const extra = wasm.peekPtr(out);
    if (extra) capi.sqlite3_finalize(extra);
    if (extra || trailing !== capi.SQLITE_OK) throw new Error('一次只能执行一条 SQL 查询。');
    if (!capi.sqlite3_stmt_readonly(statement) || !capi.sqlite3_column_count(statement)) {
      throw new Error('只允许读取并返回结果的 SQL 查询。');
    }
    return useStatement(statement);
  } finally {
    if (statement) capi.sqlite3_finalize(statement);
    wasm.scopedAllocPop(scope);
  }
}

function readCell(sqlite, statement, column, status) {
  const { capi, wasm } = sqlite;
  const type = capi.sqlite3_column_type(statement, column);
  if (type === capi.SQLITE_NULL) return null;
  if (type === capi.SQLITE_INTEGER) {
    const value = capi.sqlite3_column_int64(statement, column);
    return value >= minimumInteger && value <= maximumInteger ? Number(value) : value;
  }
  if (type === capi.SQLITE_FLOAT) return capi.sqlite3_column_double(statement, column);
  const blob = type === capi.SQLITE_BLOB;
  const pointer = blob ? capi.sqlite3_column_blob(statement, column) : wasm.exports.sqlite3_column_text(statement, column);
  const bytes = capi.sqlite3_column_bytes(statement, column);
  const length = Math.min(bytes, limits.cellBytes);
  if (length < bytes) status.truncated = true;
  const data = wasm.heap8u().subarray(Number(pointer), Number(pointer) + length);
  return blob ? data.slice() : decoder.decode(data);
}

function cellWidth(value) {
  if (value instanceof Uint8Array) return 2 * value.length + 2;
  if (typeof value === 'string') return value.length;
  return 24;
}

function select(sqlite, db, sql, explain = false) {
  const { capi } = sqlite;
  return withStatement(sqlite, db, sql, statement => {
    if (explain) {
      const rc = capi.sqlite3_stmt_explain(statement, 2);
      if (rc !== capi.SQLITE_OK) throw statementError(capi, db, rc);
    }
    const columnCount = capi.sqlite3_column_count(statement);
    const columns = Array.from({ length: columnCount }, (_, index) => capi.sqlite3_column_name(statement, index));
    const rows = [];
    const status = { truncated: false };
    let width = columns.reduce((sum, column) => sum + column.length, 0);
    while (true) {
      const rc = capi.sqlite3_step(statement);
      if (rc === capi.SQLITE_DONE) break;
      if (rc !== capi.SQLITE_ROW) throw statementError(capi, db, rc);
      if (rows.length >= limits.rows) { status.truncated = true; break; }
      const row = columns.map((_, index) => readCell(sqlite, statement, index, status));
      width += row.reduce((sum, value) => sum + cellWidth(value), 0);
      if (width > limits.output) { status.truncated = true; break; }
      rows.push(row);
    }
    return { columns, rows, truncated: status.truncated };
  });
}

function openDataset(sqlite, dataset, indexed, deadline, work) {
  const db = new sqlite.oo1.DB(':memory:');
  const { capi } = sqlite;
  try {
    db.exec(dataset.setup);
    if (indexed) db.exec(sqlWorkbookIndex.sql);
    protectDatabase(sqlite, db, dataset, deadline);
    return work(db);
  } finally {
    capi.sqlite3_progress_handler(db.pointer, 0, 0, 0);
    capi.sqlite3_set_authorizer(db.pointer, 0, 0);
    db.close();
  }
}

function equalCell(a, b) {
  if (a === b) return true;
  return a instanceof Uint8Array && b instanceof Uint8Array
    && a.length === b.length && a.every((byte, index) => byte === b[index]);
}

function equalResults(actual, expected) {
  return !actual.truncated && !expected.truncated
    && actual.columns.length === expected.columns.length && actual.rows.length === expected.rows.length
    && actual.rows.every((row, index) => row.every((cell, column) => equalCell(cell, expected.rows[index][column])));
}

function publicRows(rows) {
  return rows.map(row => row.map(value => {
    if (typeof value === 'bigint' || (typeof value === 'number' && !Number.isFinite(value))) return String(value);
    if (value instanceof Uint8Array) return '0x' + Array.from(value, byte => byte.toString(16).padStart(2, '0')).join('');
    return value;
  }));
}

function usesTeachingIndex(plan) {
  const detail = plan.columns.indexOf('detail');
  const name = sqlWorkbookIndex.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp('^\\s*SEARCH\\b.*\\bUSING (?:COVERING )?INDEX ' + name + '(?=$|[\\s(])', 'i');
  return plan.rows.some(row => typeof row[detail] === 'string' && pattern.test(row[detail]));
}

function runRequest(sqlite, request) {
  const { sql, action, taskId, indexed } = request ?? {};
  if (!statementActions.has(action) || typeof sql !== 'string' || !sql.trim()
    || sql.length > limits.sql || sql.includes('\0')) throw new Error('请输入一条有效的 SQL 查询。');
  const version = sqlite.capi.sqlite3_libversion();
  const task = action === 'check' ? sqlWorkbookTasks.find(item => item.id === taskId) : null;
  if (action === 'check' && !task) throw new Error('请选择要检查的 SQL 任务。');
  const deadline = performance.now() + timeoutMs;
  const lesson = openDataset(sqlite, sqlWorkbookDatasets.lesson, indexed === true, deadline, db => {
    const result = select(sqlite, db, sql);
    const plan = action === 'plan' || task?.requiresIndex ? select(sqlite, db, sql, true) : null;
    const primary = task ? equalResults(result, select(sqlite, db, task.answer)) : false;
    return { result, plan, primary };
  });
  const { columns, rows, truncated } = lesson.result;
  const response = { ok: true, columns, rows: publicRows(rows), version, truncated };
  if (lesson.plan) response.plan = { columns: lesson.plan.columns, rows: publicRows(lesson.plan.rows) };
  if (task) {
    const verification = openDataset(sqlite, sqlWorkbookDatasets.verification, indexed === true, deadline, db =>
      equalResults(select(sqlite, db, sql), select(sqlite, db, task.answer)));
    const indexUsed = !task.requiresIndex || usesTeachingIndex(lesson.plan);
    const passed = lesson.primary && verification && indexUsed;
    const message = passed ? '教学数据和核对数据均通过。'
      : !lesson.primary ? '教学数据的行值或顺序与任务要求不同。'
      : !verification ? '教学数据通过，另一组数据的结果还需核对。'
      : '结果正确，执行计划尚未通过指定索引查找。';
    response.check = { passed, primary: lesson.primary, verification, message };
  }
  return response;
}

export function executeSqlWorkbench(sqlite, request) {
  try {
    return runRequest(sqlite, request);
  } catch (error) {
    return { ok: false, error: String(error?.message || 'SQLite 查询未完成。').slice(0, 500) };
  }
}

export function initializeSqlWorkbenchEngine() {
  globalThis.sqlite3ApiConfig = {
    disable: { vfs: { opfs: true, 'opfs-vfs': true, 'opfs-sahpool': true, 'opfs-wl': true } },
  };
  return sqlite3InitModule();
}

if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  let opening;
  self.onmessage = async ({ data }) => {
    const { id, request } = data ?? {};
    try {
      opening ??= initializeSqlWorkbenchEngine();
      const sqlite = await opening;
      self.postMessage({ id, result: executeSqlWorkbench(sqlite, request) });
    } catch {
      opening = null;
      self.postMessage({ id, result: { ok: false, error: 'SQLite 运行资源未能加载，请重试。' } });
    }
  };
}
