import { teachingPlans } from '../content/teaching-plans.js';
import { numericAnswer } from './transfer.js';

const answerLimit = 64;
const noteLimit = 5000;

function practicumNumber(raw) {
  if (typeof raw !== 'string' || raw.length > answerLimit) return null;
  return numericAnswer(raw.normalize('NFKC').replaceAll('−', '-'));
}

export function checkPracticumAnswer(task, raw) {
  const value = practicumNumber(raw);
  if (value === null) return null;
  return value >= task.answer - task.tolerance && value <= task.answer + task.tolerance;
}

export function practicumRecord(record) {
  const answer = typeof record?.answer === 'string' ? record.answer.slice(0, answerLimit) : '';
  const note = typeof record?.note === 'string' ? record.note.slice(0, noteLimit) : '';
  return {
    answer,
    note,
    checked: record?.checked === true && practicumNumber(record.answer) !== null,
  };
}

function plainMarkdown(text) {
  // Indent learner text as a literal block so it cannot become markup in the report.
  return text.split(/\r\n?|\n/u).map(line => '    ' + line).join('\n');
}

export function practicumReport(subject, records = {}) {
  if (!Object.hasOwn(teachingPlans, subject)) return '';
  const plan = teachingPlans[subject];
  const sections = Object.entries(plan.stages).map(([stageId, { task }], index) => {
    const record = practicumRecord(records[subject + '/' + stageId]);
    const result = record.checked ? checkPracticumAnswer(task, record.answer) : null;
    const status = result === null ? '待核对' : result ? '数值已核对' : '数值需复核';
    return [
      '## ' + (index + 1) + '. ' + task.title,
      task.scenario,
      task.prompt,
      '阶段交付：' + task.deliverable,
      '我的结果' + (task.unit ? '（' + task.unit + '）' : '') + '\n\n'
        + (record.answer.trim() ? plainMarkdown(record.answer.trim()) : '未填写'),
      '核对状态：' + status,
      ...(result === null ? [] : [
        '参考结果：' + [task.answer, task.unit].filter(part => part !== '').join(' '),
        '参考推导：' + task.reasoning,
      ]),
      '我的做法\n\n' + (record.note.trim() ? plainMarkdown(record.note) : '未记录'),
    ].join('\n\n');
  });
  return [
    '# 综合实训 · ' + plan.title,
    plan.intro,
    '最终交付：' + plan.deliverable,
    ...sections,
  ].join('\n\n') + '\n';
}
