import { csvExport, numericSummary, parseCSV } from '../../src/tools/data-analysis.js';

export const dashboardByteLimit = 128 * 1024;
export const dashboardRowLimit = 600;
export const dashboardGroupLimit = 30;
export const sampleDashboardCSV = [
  '日期,分组,数值',
  '2025-01-01,A,4',
  '2025-01-01,B,6',
  '2025-01-02,A,5',
  '2025-01-02,B,7',
  '2025-01-03,A,',
  '2025-01-03,B,5',
  '2025-01-04,A,3',
].join('\n');

const fieldNames = new Map([['日期', 'date'], ['分组', 'group'], ['数值', 'value'], ['date', 'date'], ['group', 'group'], ['value', 'value']]);
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/u;

function checkedDate(value, label, allowEmpty = false) {
  if (allowEmpty && value === '') return value;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value) || value.startsWith('0000')) {
    throw new Error(label + '应使用 YYYY-MM-DD，例如 2025-01-03。');
  }
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) throw new Error(label + '不是有效的日历日期。');
  return value;
}

export function readDashboardData(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > dashboardByteLimit) {
    throw new Error('请输入最多 128 KiB 的 UTF-8 CSV 或 TSV。');
  }
  const table = parseCSV(text);
  const [header = [], ...body] = table.rows;
  const fields = header.map(value => fieldNames.get(value.trim().toLowerCase()));
  if (fields.length !== 3 || fields.includes(undefined) || new Set(fields).size !== 3) {
    throw new Error('表头需包含且仅包含日期、分组、数值三列，也可使用 date、group、value。');
  }
  if (body.length > dashboardRowLimit) throw new Error('单次最多处理 ' + dashboardRowLimit + ' 条记录。');
  const groups = new Set();
  const dayIndex = fields.indexOf('date');
  const groupIndex = fields.indexOf('group');
  const valueIndex = fields.indexOf('value');
  const rows = body.map((record, index) => {
    const label = '第 ' + (index + 1) + ' 条记录的';
    const date = checkedDate(record[dayIndex].trim(), label + '日期');
    const group = record[groupIndex].trim();
    if (!group || group.length > 60 || /[\u0000-\u001f\u007f]/u.test(group)) throw new Error(label + '分组需为长度 1 至 60 的单行名称。');
    groups.add(group);
    const source = record[valueIndex].trim();
    const value = source === '' ? null : Number(source);
    if (value !== null && (!decimal.test(source) || !Number.isFinite(value) || Math.abs(value) > 1000000)) {
      throw new Error(label + '数值需为绝对值不超过 100 万的十进制数。缺失请留空。');
    }
    return { date, group, value: Object.is(value, -0) ? 0 : value };
  });
  if (groups.size > dashboardGroupLimit) throw new Error('单次最多比较 ' + dashboardGroupLimit + ' 个分组。');
  return { rows, groups: [...groups], delimiter: table.delimiter };
}

export function checkedDashboardFilters(input = {}) {
  const { group = '', from = '', to = '' } = input ?? {};
  if (typeof group !== 'string' || group.length > 60) throw new Error('分组无效。');
  checkedDate(from, '开始日期', true);
  checkedDate(to, '结束日期', true);
  if (from && to && from > to) throw new Error('开始日期应早于或等于结束日期。');
  return { group, from, to };
}

export function checkedDashboardExpectation(input) {
  if (input == null) return null;
  const { valid, mean } = input;
  if (!Number.isInteger(valid) || valid < 0 || valid > dashboardRowLimit) throw new Error('预期有效条数须为 0 至 ' + dashboardRowLimit + ' 的整数。');
  if (mean !== null && (!Number.isFinite(mean) || Math.abs(mean) > 1000000 || Number(mean.toFixed(4)) !== mean)) {
    throw new Error('预期均值应为至多四位小数的数字，或填写“无”。');
  }
  return { valid, mean:mean === 0 ? 0 : mean };
}

function matches(row, { group, from, to }) {
  return (!group || row.group === group) && (!from || row.date >= from) && (!to || row.date <= to);
}

function recordSummary(rows) {
  const { totalCount, numericCount, emptyCount, sum } = numericSummary(rows.map(row => row.value));
  return { count: totalCount, valid: numericCount, missing: emptyCount, sum, mean: numericCount ? sum / numericCount : null };
}

export function dashboardView(dataset, filter) {
  const filters = checkedDashboardFilters(filter);
  const rows = dataset.rows.filter(row => matches(row, filters));
  const grouped = new Map();
  for (const row of rows) {
    if (!grouped.has(row.group)) grouped.set(row.group, []);
    grouped.get(row.group).push(row);
  }
  const dates = filters.from || filters.to
    ? (filters.from || '不限开始') + ' 至 ' + (filters.to || '不限结束')
    : '全部日期';
  return {
    title: (filters.group ? filters.group + ' 分组' : '全部分组') + ' · ' + dates,
    filters, rows, totals: recordSummary(rows),
    groups: [...grouped].map(([name, records]) => ({ name, ...recordSummary(records) })),
  };
}

export function dashboardDisplayNumber(value) {
  return value === null ? null : Number(value.toFixed(4)) || 0;
}
export function dashboardCSV(rows) {
  return csvExport([['日期','分组','数值'], ...rows.map(row => [row.date, row.group, row.value])], { bom:true });
}

export function runDashboard(source, options) {
  const dataset = readDashboardData(source);
  const view = dashboardView(dataset, options?.filters);
  const expected = checkedDashboardExpectation(options?.expectation);
  const { group, from, to } = view.filters;
  let count = 0, denominator = 0, sum = 0;
  for (const row of dataset.rows) {
    if (group && row.group !== group) continue;
    if (from && row.date < from) continue;
    if (to && row.date > to) continue;
    count += 1;
    if (row.value !== null) {
      denominator += 1;
      sum += row.value;
    }
  }
  const mean = denominator ? sum / denominator : null;
  const tolerance = 1e-9 * Math.max(1, Math.abs(mean ?? 0));
  const independent = view.totals.count === count && view.totals.valid === denominator &&
    view.totals.missing === count - denominator &&
    (view.totals.mean === mean || (view.totals.mean !== null && mean !== null && Math.abs(view.totals.mean - mean) <= tolerance));
  const actual = { valid: view.totals.valid, mean: dashboardDisplayNumber(view.totals.mean) };
  const assertion = expected ? { expected, actual, passed: expected.valid === actual.valid && expected.mean === actual.mean } : null;
  return { view, independent, assertion };
}
