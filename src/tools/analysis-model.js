import { parseCSV, numericSummary } from './data-analysis.js';
import { regression } from '../labs/science-models.js';

export const sampleCSV = '样本,学习时长（小时）,测验分数（分）\n1,2,58\n2,3.5,72\n3,1,45\n4,4,88\n5,2.5,67\n6,3,75\n7,,62\n8,5,90';
export function prepareDataset(text, { header = true, delimiter = 'auto', name = '导入数据' } = {}) {
  const parsed = parseCSV(text, { delimiter });
  if (!parsed.rows.length || !parsed.width) throw new Error('没有可分析的数据。');
  if (parsed.width > 100) throw new Error('一次最多分析 100 列，请先拆分文件。');
  const rows = header ? parsed.rows.slice(1) : parsed.rows;
  if (!rows.length) throw new Error('表头下没有数据，请检查“首行为列名”设置。');
  if (rows.length > 10000) throw new Error('一次最多分析 10,000 行，请先筛选数据。');
  const headers = Array.from({ length: parsed.width }, (_, i) => (header ? parsed.rows[0][i].trim() : '') || '第 ' + (i + 1) + ' 列');
  return { name, headers, rows, summaries: headers.map((_, i) => numericSummary(rows.map(r => r[i]))), delimiter: parsed.delimiter };
}

function fieldStatuses(summary) {
  return new Map([
    ...summary.emptyIndices.map(index => [index,'missing']),
    ...summary.nonNumericIndices.map(index => [index,'nonnumeric']),
  ]);
}

export function analyzePair(dataset, x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= dataset.headers.length || y >= dataset.headers.length) throw new Error('请选择有效的数据列。');
  const sx = dataset.summaries[x], sy = dataset.summaries[y];
  const xFields = fieldStatuses(sx), yFields = fieldStatuses(sy);
  const points = [];
  const audit = dataset.rows.map((row, index) => {
    const xStatus = xFields.get(index) ?? 'numeric';
    const yStatus = yFields.get(index) ?? 'numeric';
    const paired = xStatus === 'numeric' && yStatus === 'numeric';
    const pointIndex = paired ? points.push({ x: Number(row[x]), y: Number(row[y]) }) - 1 : null;
    return { record: index + 1, xStatus, yStatus, pointIndex };
  });
  const base = { points, audit, valid: points.length, excluded: dataset.rows.length - points.length, xSummary: sx, ySummary: sy, model: null, error: '' };
  if (x === y) return { ...base, error: '请为 X 与 Y 选择不同的列。' };
  if (points.length < 2) return { ...base, error: '至少需要两行完整的数值配对。' };
  try { return { ...base, model: regression(points) }; }
  catch (error) { return { ...base, error: error.message }; }
}

export function pairDetailRows(dataset, pair, x, y) {
  const { model, points, audit } = pair;
  const headings = ['记录序号', 'X · ' + dataset.headers[x], 'Y · ' + dataset.headers[y], '拟合值', '残差'];
  return [headings, ...audit.filter(row => row.pointIndex !== null).map(({ record, pointIndex }) => {
    const point = points[pointIndex];
    return [record, point.x, point.y, model?.fittedValues[pointIndex] ?? null, model?.residuals[pointIndex] ?? null];
  })];
}
