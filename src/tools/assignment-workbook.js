import { courseAssignments, assignmentStepHref } from '../content/course-assignments.js';

export const WORKBOOK_VALUE_LIMIT = 512;
export const WORKBOOK_EVIDENCE_LIMIT = 8000;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const own = (value, key) => record(value) && Object.hasOwn(value, key);
const assignments = new Map(courseAssignments.map(a => [a.id, a]));
const steps = new Map(courseAssignments.flatMap(a => a.steps.map(s => [a.id + '/' + s.id, s])));
const timestamp = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value)
  && Number.isFinite(Date.parse(value));

function cleanEntry(value, step) {
  const result = { values: {}, evidence: '', checked: false };
  if (!record(value)) return result;
  for (const field of step.workbook.fields) {
    if (own(value.values, field.id) && typeof value.values[field.id] === 'string') {
      result.values[field.id] = value.values[field.id].slice(0, WORKBOOK_VALUE_LIMIT);
    }
  }
  if (typeof value.evidence === 'string') result.evidence = value.evidence.slice(0, WORKBOOK_EVIDENCE_LIMIT);
  result.checked = value.checked === true;
  if (timestamp(value.updatedAt)) result.updatedAt = value.updatedAt;
  return result;
}

export function normalizeWorksheets(value) {
  const clean = {};
  if (!record(value)) return clean;
  for (const [key, step] of steps) {
    if (own(value, key) && record(value[key])) clean[key] = cleanEntry(value[key], step);
  }
  return clean;
}

export function worksheetRecord(worksheets, assignmentId, stepId) {
  const key = assignmentId + '/' + stepId, step = steps.get(key);
  return step ? cleanEntry(own(worksheets, key) ? worksheets[key] : null, step) : null;
}

// Editing invalidates only the numerical check, never the learner's explanation.
export function updateWorksheet(worksheets, assignmentId, stepId, fieldId, value, at = new Date().toISOString()) {
  const key = assignmentId + '/' + stepId, step = steps.get(key);
  if (!step || typeof value !== 'string' || (fieldId !== 'evidence' && !step.workbook.fields.some(f => f.id === fieldId))) return worksheets;
  const next = worksheetRecord(worksheets, assignmentId, stepId);
  if ((fieldId === 'evidence' ? next.evidence : next.values[fieldId] || '') === value) return worksheets;
  if (fieldId === 'evidence') next.evidence = value.slice(0, WORKBOOK_EVIDENCE_LIMIT);
  else { next.values[fieldId] = value.slice(0, WORKBOOK_VALUE_LIMIT); next.checked = false; }
  if (timestamp(at)) next.updatedAt = at;
  return { ...normalizeWorksheets(worksheets), [key]: next };
}

export function checkWorksheet(worksheets, assignmentId, stepId, at = new Date().toISOString()) {
  const key = assignmentId + '/' + stepId;
  if (!steps.has(key)) return worksheets;
  const next = worksheetRecord(worksheets, assignmentId, stepId);
  next.checked = true;
  if (timestamp(at)) next.updatedAt = at;
  return { ...normalizeWorksheets(worksheets), [key]: next };
}

const numericPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const normalText = value => String(value).normalize('NFKC').replace(/−/g, '-').trim();
function number(value) {
  const text = normalText(value);
  return numericPattern.test(text) && Number.isFinite(Number(text)) ? Number(text) : null;
}
const unitFactors = {
  mm: { mm: 1, '毫米': 1, cm: 10, '厘米': 10, m: 1000, '米': 1000, 'μm': .001, um: .001, '微米': .001 },
  J: { J: 1, j: 1, '焦耳': 1, kJ: 1000, kj: 1000, '千焦': 1000, mJ: .001, '毫焦': .001 },
  min: { min: 1, '分钟': 1, '分': 1, s: 1 / 60, '秒': 1 / 60, h: 60, '小时': 60 },
};
export function parseQuantity(value, unit) {
  const text = normalText(value);
  const match = text.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)\s*([^\s]+)$/i);
  if (!match) return null;
  const factor = unitFactors[unit]?.[match[2]], n = number(match[1]);
  if (n === null || typeof factor !== 'number' || !Number.isFinite(n * factor)) return null;
  return n * factor;
}

export function parseWorkbookList(value) {
  let text = normalText(value);
  if (/^[\[({]/.test(text) && /[\])}]$/.test(text)) text = text.slice(1, -1).trim();
  if (!text) return null;
  const tokens = text.split(/[\s,，;；、]+/).filter(Boolean);
  if (!tokens.length || tokens.some(t => !/^(?:r\d+|[+-]?\d+(?:\.0+)?)$/i.test(t))) return null;
  return tokens.map(t => /^r/i.test(t) ? t.toUpperCase() : String(Number(t)));
}

function checkField(field, raw, values) {
  if (!raw?.trim()) return { id: field.id, status: 'missing', message: '尚未填写这一项。' };
  let valid = false;
  if (field.kind === 'number' || field.kind === 'quantity') {
    const parsed = field.kind === 'quantity' ? parseQuantity(raw, field.unit) : number(raw);
    if (parsed === null) return { id: field.id, status: 'invalid', message: field.kind === 'quantity'
      ? '请写有限数值和匹配的单位；检查长度、能量或时间的量纲。' : '请写完整的有限数值，不要混入文字、单位或算式。' };
    let expected = field.expected;
    if (field.derivedFrom) {
      const parent = number(values[field.derivedFrom.field] || '');
      if (parent === null || !Number.isFinite(parent * field.derivedFrom.scale)) {
        return { id: field.id, status: 'retry', message: '先填写所选的导数上界M，再用同一个M核对余项公式。' };
      }
      expected = parent * field.derivedFrom.scale;
    }
    valid = Number.isFinite(field.minimum) ? parsed >= field.minimum - 1e-12
      : Math.abs(parsed - expected) <= field.tolerance + 1e-12 * Math.max(1, Math.abs(expected));
  } else if (field.kind === 'choice') {
    if (!field.options.some(o => o.value === raw)) return { id: field.id, status: 'invalid', message: '请从本项提供的选项中选择。' };
    valid = raw === field.expected;
  } else {
    const tokens = parseWorkbookList(raw);
    if (!tokens) return { id: field.id, status: 'invalid', message: '请只填写ID或整数，并用逗号、空格或换行分隔。' };
    if (field.kind === 'subset') {
      valid = new Set(tokens).size === tokens.length
        && tokens.every(id => Object.hasOwn(field.weights, id))
        && tokens.reduce((sum, id) => sum + (field.weights[id] || 0), 0) === field.target;
    } else if (field.ordered) valid = tokens.length === field.expected.length && tokens.every((v, i) => v === field.expected[i]);
    else valid = tokens.length === field.expected.length && new Set(tokens).size === tokens.length && tokens.every(v => field.expected.includes(v));
  }
  return { id: field.id, status: valid ? 'pass' : 'retry', message: valid ? '与本步给定条件相符。' : field.retry };
}

export function evaluateWorksheet(assignmentId, stepId, entry) {
  const step = steps.get(assignmentId + '/' + stepId);
  if (!step) return null;
  const clean = cleanEntry(entry, step);
  const fields = step.workbook.fields.map(f => checkField(f, clean.values[f.id] || '', clean.values));
  return { fields, allPassed: fields.every(f => f.status === 'pass'), hasEvidence: !!clean.evidence.trim(), checked: clean.checked };
}

export function workbookProgress(assignmentId, worksheets) {
  const assignment = assignments.get(assignmentId);
  if (!assignment) return [];
  return assignment.steps.map(step => {
    const entry = worksheetRecord(worksheets, assignmentId, step.id);
    const result = evaluateWorksheet(assignmentId, step.id, entry);
    const missing = result.fields.filter(f => f.status === 'missing').length;
    return { id: step.id, missing, evidence: result.hasEvidence,
      status: !entry.checked ? '尚未核对' : result.allPassed ? '可计算项已核对' : '有待重试项' };
  });
}

export function buildWorkbookReport(assignmentId, worksheets, exportedAt = new Date().toISOString()) {
  const assignment = assignments.get(assignmentId);
  if (!assignment) return null;
  const lines = [assignment.title + '｜学习工作簿', '导出时间：' + exportedAt, '', assignment.intro,
    '交付目标：' + assignment.deliverable, assignment.sourceNote,
    '说明：以下保留学习者自己的答案。程序只核对可计算项，自由依据未自动判分；核对通过不代表推理已经得到审定。', ''];
  for (const [index, step] of assignment.steps.entries()) {
    const entry = worksheetRecord(worksheets, assignmentId, step.id);
    const result = evaluateWorksheet(assignmentId, step.id, entry);
    const missing = [];
    lines.push('第' + (index + 1) + '步：' + step.title, '课程位置：' + assignmentStepHref(step), '给定输入：', ...step.input.map(s => '  ' + s), '学习者答案：');
    for (const [i, field] of step.workbook.fields.entries()) {
      const value = entry.values[field.id] || '';
      if (!value.trim()) missing.push(field.label);
      const display = field.kind === 'choice' ? field.options.find(o => o.value === value)?.label || value : value;
      const label = !entry.checked ? '尚未核对' : ({ pass: '符合给定条件', missing: '缺项', invalid: '格式需修改', retry: '待重试' })[result.fields[i].status];
      lines.push('  ' + field.label + '：' + (display.trim() || '【未填写】') + '（' + label + '）');
    }
    lines.push('学习者依据（未自动判分）：', entry.evidence.trim() ? entry.evidence : '【未填写】');
    if (!entry.evidence.trim()) missing.push('自由书写的计算、推理与条件依据');
    lines.push('本步缺项：' + (missing.length ? missing.join('；') : '无未填项。填写完整不等于推理正确。'));
    if (entry.checked && !result.allPassed) lines.push('本步还有可计算项待修改，请在页面中重试。');
    if (entry.updatedAt) lines.push('草稿更新时间：' + entry.updatedAt);
    lines.push('');
  }
  return lines.join('\n') + '\n';
}
