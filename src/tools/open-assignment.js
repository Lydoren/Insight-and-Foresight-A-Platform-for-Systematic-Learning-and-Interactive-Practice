import { openAssignments } from '../content/open-assignments.js';
import { parseCSV, csvExport } from './data-analysis.js';
import { numericAnswer } from './transfer.js';

export const openAnswerLimit = 64 * 1024;
const noteLimit = 5000;
export const assignmentsById = new Map(openAssignments.map(task => [task.id, task]));

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validValue = value => typeof value === 'number' && Number.isFinite(value);
const headerFor = task => ['case', ...task.metrics.map(metric => metric.id)];

export function fixtureCSV(task) {
  const keys = task.fixtureColumns.map(column => column.id);
  const rows = task.conditions.flatMap(condition => condition.rows.map(row =>
    [condition.id, ...keys.map(key => row[key] ?? null)]));
  return csvExport([['case',...keys], ...rows], {bom:true});
}

export function answerTemplate(task) {
  return csvExport([headerFor(task), ...task.conditions.map(condition => [condition.id, ...task.metrics.map(()=>null)])], {bom:true});
}

export function parseOpenAnswer(task, text) {
  if (typeof text !== 'string' || text.length > openAnswerLimit) throw new Error('结果文件最多 64 KB。');
  const { rows } = parseCSV(text);
  const [header, ...records] = rows.filter(row => row.some(value => value.trim()));
  const expected = headerFor(task);
  const columns = header?.map(name => name.trim());
  if (columns?.length !== expected.length || !expected.every(name => columns.includes(name))) {
    throw new Error('表头应包含 ' + expected.join('、') + '，可下载本任务的结果模板。');
  }
  const indices = Object.fromEntries(expected.map(name => [name,columns.indexOf(name)]));
  const validCases = new Set(task.conditions.map(condition => condition.id));
  const output = {};
  for (const row of records) {
    const id = row[indices.case].trim();
    if (!validCases.has(id)) throw new Error('找不到条件编号“' + id.slice(0,50) + '”。请使用本任务的模板。');
    if (Object.hasOwn(output,id)) throw new Error('条件“' + id + '”在文件中重复出现。');
    const values = {};
    for (const metric of task.metrics) {
      const raw = row[indices[metric.id]].trim();
      if (!raw) continue;
      const value = numericAnswer(raw.normalize('NFKC').replaceAll('−','-'));
      if (value === null) throw new Error(id + ' / ' + metric.id + ' 请只填写有限数值，单位见任务要求。');
      values[metric.id] = value;
    }
    output[id] = values;
  }
  if (!Object.values(output).some(row=>Object.keys(row).length)) throw new Error('文件里还没有填写结果。');
  return output;
}

export function normalizeOpenAssignmentRecords(value) {
  const records = {};
  if (!isObject(value)) return records;
  for (const task of openAssignments) {
    if (!Object.hasOwn(value,task.id) || !isObject(value[task.id])) continue;
    const record = value[task.id];
    const rows = {};
    if (isObject(record.rows)) {
      for (const {id} of task.conditions) {
        if (!Object.hasOwn(record.rows,id) || !isObject(record.rows[id])) continue;
        rows[id] = Object.fromEntries(task.metrics.filter(({id:key})=>validValue(record.rows[id][key]))
          .map(({id:key})=>[key,record.rows[id][key]]));
      }
    }
    records[task.id] = {
      rows,
      explanation: typeof record.explanation === 'string' ? record.explanation.slice(0,noteLimit) : '',
      rubric: task.rubric.map((_,i)=>Array.isArray(record.rubric) && record.rubric[i] === true),
    };
  }
  return records;
}

export function checkOpenAnswer(task, record = {}) {
  const rows = task.conditions.map(condition => {
    const target = task.reference(condition.rows);
    const cells = task.metrics.map(metric => {
      const actual = record.rows?.[condition.id]?.[metric.id];
      const status = !validValue(actual) ? 'missing' : Math.abs(actual - target[metric.id]) <= metric.tolerance ? 'match' : 'review';
      return { metric, actual, status };
    });
    return { condition,cells };
  });
  const cells = rows.flatMap(row=>row.cells);
  return { rows, checked:cells.filter(cell=>cell.status==='match').length, total:cells.length };
}

export const openAnswerStatus = { match:'一致', missing:'待填写', review:'需复查' };

export function openReport(task, record = {}) {
  const {rows,checked,total} = checkOpenAnswer(task,record);
  return [task.title, '', task.deliverable, '', '数值核对 ' + checked + ' / ' + total, ...rows.flatMap(({condition,cells})=>[
    '',condition.label+' ('+condition.id+')',
    ...cells.map(({metric,actual,status})=>metric.label+'：'+(validValue(actual)?String(actual)+(metric.unit?' '+metric.unit:''):'待填写')+'（'+openAnswerStatus[status]+'）'),
  ]), '', '我的判断与依据', record.explanation?.trim() || '待填写', '',
  '本人自查', ...task.rubric.map((label,i)=>(record.rubric?.[i]?'已勾选':'待自查')+' · '+label)].join('\n')+'\n';
}
