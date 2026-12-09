import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { verifyBatchSavepoint } from '../src/content/coding-verify-batch-savepoint.js';
import { computerLearningPaths } from '../src/content/computer-learning-paths.js';
import { computerModuleById } from '../src/content/computer-roadmap.js';
import { courses, questions } from '../src/content/index.js';
import { batchDefaultInput, traceBatchSavepoint } from '../src/labs/batch-savepoint.js';
import { chapterActionLinks } from '../src/tools/chapter-actions.js';
import { computerConceptFocus } from '../src/tools/computer-concept-graph.js';
import { executeBatchSqlite } from '../src/tools/batch-sqlite-worker.js';
import { initializeSqlWorkbenchEngine } from '../src/tools/sql-workbench-worker.js';

const course = courses.find(item => item.id === 'cs-db-batch-delivery');
const [guard, savepoint, reader, proof] = course.chapters;
const lab = '#/experiments/batchSavepoint/from/' + savepoint.concepts[0];
const code = '#/code/' + verifyBatchSavepoint.id;
const project = '#/computer-studio/project/batch';

function dependency(chapter) {
  return computerConceptFocus(chapter.concepts[0]).prerequisites.map(({node}) => node.id);
}

test('批次课在图谱上接事务、约束、快照与复现', () => {
  assert.ok(dependency(guard).includes('k-database-integrity'));
  assert.ok(dependency(guard).includes('k-database-transaction'));
  assert.ok(dependency(savepoint).includes(guard.concepts[0]));
  assert.ok(dependency(reader).includes(savepoint.concepts[0]));
  assert.ok(dependency(reader).includes('n-cs-db-internals-read-snapshots'));
  assert.ok(dependency(reader).includes('n-cs-db-internals-wal-and-recovery'));
  assert.ok(dependency(proof).includes(reader.concepts[0]));
  assert.ok(dependency(proof).includes('k-testing-reproduction'));
  assert.ok(computerConceptFocus(proof.concepts[0]).related.some(({ node }) => node.id === 'n-cs-db-internals-inventory-plan-case'));
  const actions = chapterActionLinks(course, savepoint, { scope:'computer' });
  assert.ok(actions.labs.some(item => item.href === lab));
  assert.ok(actions.code.some(item => item.href === code));
  assert.equal(verifyBatchSavepoint.links.lab, lab);
  const quiz = questions.filter(item => item.courseId === course.id);
  assert.equal(quiz.length, 8);
  for (const chapter of course.chapters) assert.equal(quiz.filter(item => item.chapterId === chapter.id).length, 2);
});

test('真 SQLite 用单条受条件限制的写入及内层保存点复算十组题目', async () => {
  const wasm = new URL('../assets/sqlite-runtime/sqlite3.wasm', import.meta.url).href;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (resource, options) => String(resource) === wasm
    ? new Response(await readFile(new URL(resource)), { headers:{ 'Content-Type':'application/wasm' } })
    : originalFetch(resource, options);
  const engine = await initializeSqlWorkbenchEngine().finally(() => { globalThis.fetch = originalFetch; });
  assert.equal(verifyBatchSavepoint.cases.length, 10);
  assert.deepEqual(verifyBatchSavepoint.cases[0].input, batchDefaultInput);
  for (const { input, expected, label } of verifyBatchSavepoint.cases) {
    assert.deepEqual(traceBatchSavepoint(input).result, expected, label);
    const production = executeBatchSqlite(engine, input);
    assert.equal(production.ok, true, label);
    assert.deepEqual(production.result, expected, label);
    if (input === verifyBatchSavepoint.cases[0].input) {
      const conflict = production.frames.find(frame => frame.index === 1 && frame.phase === 'receipt');
      const undone = production.frames.find(frame => frame.index === 1 && frame.phase === 'rollback-item');
      assert.deepEqual([conflict.outcome, conflict.changedRows, conflict.remaining, conflict.committedRemaining], ['duplicate', 0, 1, 5]);
      assert.deepEqual([undone.remaining, undone.committedRemaining, undone.receipts], [2, 5, [{id:'A',quantity:3}]]);
    }
    const db = new engine.oo1.DB(':memory:');
    try {
      db.exec('CREATE TABLE inventory (remaining INTEGER NOT NULL CHECK(remaining >= 0)); '
        + 'CREATE TABLE receipts (id TEXT NOT NULL UNIQUE, quantity INTEGER NOT NULL CHECK(quantity > 0));');
      db.exec({sql:'INSERT INTO inventory VALUES (?)', bind:[input.initial]});
      db.exec('BEGIN');
      let rolledBack = false;
      for (const { id, quantity } of input.requests) {
        db.exec('SAVEPOINT item');
        db.exec({ sql:'UPDATE inventory SET remaining=remaining-? WHERE remaining>=?', bind:[quantity,quantity] });
        let accepted = db.selectValue('SELECT changes()') === 1;
        if (accepted) {
          try {
            db.exec({ sql:'INSERT INTO receipts (id, quantity) VALUES (?, ?)', bind:[id,quantity] });
          } catch (error) {
            assert.match(error.message, /UNIQUE/iu);
            accepted = false;
          }
        }
        if (!accepted && input.policy === 'all-or-nothing') {
          db.exec('ROLLBACK');
          rolledBack = true;
          break;
        }
        if (!accepted) db.exec('ROLLBACK TO item');
        db.exec('RELEASE item');
      }
      if (!rolledBack) db.exec('COMMIT');
      const receipts = db.selectArrays('SELECT id,quantity FROM receipts ORDER BY rowid').map(([id,quantity]) => ({id,quantity}));
      const remaining = db.selectValue('SELECT remaining FROM inventory');
      assert.deepEqual({ remaining, receipts, status:rolledBack?'rolled-back':'committed' }, expected, label);
      assert.equal(remaining + receipts.reduce((sum,row) => sum + row.quantity, 0), input.initial, label);
    } finally {
      db.close();
    }
  }
});

test('失败的第二笔实际暂扣后撤回，整批策略不执行第三笔', () => {
  const [continueCase, atomicCase] = verifyBatchSavepoint.cases;
  const { frames } = traceBatchSavepoint(continueCase.input);
  const sequence = frames.filter(frame => frame.index === 1).map(frame => [frame.phase,frame.remaining,frame.committedRemaining]);
  assert.deepEqual(sequence, [
    ['savepoint',2,5], ['update',1,5], ['receipt',1,5], ['rollback-item',2,5], ['release-item',2,5],
  ]);
  const all = traceBatchSavepoint(atomicCase.input).frames;
  assert.ok(!all.some(frame => frame.index === 2));
  assert.equal(all.at(-1).phase, 'rollback-batch');
});

test('批次学习路线具备先修，并连到实际实验、代码、读者与项目验收', () => {
  const route = computerLearningPaths.find(path => path.id === 'batch-acceptance');
  assert.equal(route.steps.length, 8);
  const ready = new Set();
  for (const { id } of route.steps) {
    for (const previous of computerModuleById.get(id).prerequisites) assert.ok(ready.has(previous), id + ' → ' + previous);
    ready.add(id);
  }
  assert.equal(route.steps.find(step => step.id === 'data').action[1], lab);
  assert.equal(route.steps.at(-1).action[1], project);
  assert.ok(route.steps.at(-1).resources.some(([, href]) => href.endsWith('/' + proof.id)));
});
