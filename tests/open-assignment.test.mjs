import test from 'node:test';
import assert from 'node:assert/strict';
import { openAssignments } from '../src/content/open-assignments.js';
import { csvExport, parseCSV } from '../src/tools/data-analysis.js';
import { answerTemplate, fixtureCSV, parseOpenAnswer, checkOpenAnswer, normalizeOpenAssignmentRecords, openReport } from '../src/tools/open-assignment.js';

test('四科的数据、空模板和结果用同一列契约，倒序 TSV 仍可核对', () => {
  for (const task of openAssignments) {
    const [names,...template] = parseCSV(answerTemplate(task)).rows;
    const rows = task.conditions.map(c=>[c.id,...task.metrics.map(m=>task.reference(c.rows)[m.id])]);
    assert.ok(template.every(row=>row.slice(1).every(cell=>cell==='')));
    const candidate = [names,...rows].map(row=>row.toReversed());
    const values = parseOpenAnswer(task,csvExport(candidate,{delimiter:'\t',bom:true}));
    assert.equal(checkOpenAnswer(task,{rows:values}).checked,task.conditions.length*task.metrics.length);
    assert.equal(parseCSV(fixtureCSV(task)).rows.length,1+task.conditions.reduce((n,c)=>n+c.rows.length,0));
  }
});

test('错值、缺项分别定位，报告不会把参考数值冒充用户结果', () => {
  const task = openAssignments[0];
  const [names,...template] = parseCSV(answerTemplate(task)).rows;
  template[0][1] = 99;
  template[0][2] = task.reference(task.conditions[0].rows)[task.metrics[1].id];
  const rows = parseOpenAnswer(task,csvExport([names,...template]));
  const result = checkOpenAnswer(task,{rows});
  assert.deepEqual(result.rows[0].cells.map(cell=>cell.status),['review','match','missing']);
  assert.equal(result.checked,1);
  const report = openReport(task,{rows,explanation:'复核时间范围',rubric:[true]});
  assert.match(report,/99.*需复查/);
  assert.match(report,/复核时间范围/);
  assert.match(report,/已勾选/);
});

test('非法表头、重复和未知的条件、不合法数字及空表均拒绝', () => {
  const task = openAssignments[1];
  const [names,...template] = parseCSV(answerTemplate(task)).rows;
  const [id] = template[0];
  const check = records=>parseOpenAnswer(task,csvExport(records));
  assert.throws(()=>check([names,...template]),/没有填写/);
  assert.throws(()=>check([names,[id,1,2,3],[id,4,5,6]]),/重复/);
  assert.throws(()=>check([names,['no-such-case',1,2,3]]),/找不到条件/);
  assert.throws(()=>check([names,[id,'NaN',2,3]]),/有限数值/);
  assert.throws(()=>check([['wrong',...names.slice(1)],[id,1,2,3]]),/表头/);
  assert.throws(()=>parseOpenAnswer(task,' '.repeat(65537)),/64 KB/);
});

test('已存记录只保留有效任务、条件、读数、书面说明和自查', () => {
  const task = openAssignments[0], first = task.conditions[0].id, metric = task.metrics[0].id;
  const record = normalizeOpenAssignmentRecords({
    [task.id]:{rows:{[first]:{[metric]:0,invalid:'wrong'},random:{[metric]:9}}, explanation:'a'.repeat(6000),rubric:[true,'true']},
    random:{explanation:'type'}
  });
  assert.deepEqual(Object.keys(record),[task.id]);
  assert.deepEqual(record[task.id].rows,{[first]:{[metric]:0}});
  assert.equal(record[task.id].explanation.length,5000);
  assert.deepEqual(record[task.id].rubric.slice(0,2),[true,false]);
});
