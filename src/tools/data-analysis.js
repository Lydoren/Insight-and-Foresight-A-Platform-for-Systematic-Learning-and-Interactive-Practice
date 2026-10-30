import { sampling } from '../labs/science-models.js';

/** Pure CSV/TSV helpers. Parsing and analysis never upload data or access the DOM. */
export class CSVParseError extends Error {
  constructor(message, details = {}) {
    super(message); this.name = 'CSVParseError';
    Object.assign(this, details);
  }
}

function delimiterOption(delimiter, allowAuto) {
  if (delimiter === ',' || delimiter === '\t' || (allowAuto && delimiter === 'auto')) return delimiter;
  throw new RangeError(allowAuto ? '分隔符须为 auto、逗号或制表符' : '分隔符须为逗号或制表符');
}

function detectDelimiter(text) {
  let quoted = false; let comma = false; let tab = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { i += 1; continue; }
      quoted = !quoted;
    } else if (!quoted) {
      if (char === '\n' || char === '\r') break;
      if (char === ',') comma = true;
      if (char === '\t') tab = true;
    }
  }
  if (comma && tab) throw new CSVParseError('首条记录同时含逗号和制表符，请明确选择分隔符。', { code: 'AMBIGUOUS_DELIMITER', line: 1, record: 1 });
  return tab ? '\t' : ',';
}

/**
 * parseCSV(text, { delimiter='auto' }={}) -> { delimiter, rows, width, rowCount }
 * Removes one leading UTF-8 BOM; preserves all field strings, quoted newlines,
 * and blank records. A final newline terminates a record without adding another.
 * Headers are NOT inferred or removed. Whitespace is NOT trimmed.
 * Quotes may enclose an entire field; literal quotes use "". Characters after a
 * closing quote, malformed quotes, and inconsistent record widths are errors.
 */
export function parseCSV(text, { delimiter = 'auto' } = {}) {
  if (typeof text !== 'string') throw new TypeError('CSV 内容必须是字符串');
  const content = text.startsWith('\uFEFF') ? text.slice(1) : text;
  delimiterOption(delimiter, true);
  const separator = delimiter === 'auto' ? detectDelimiter(content) : delimiter;
  const rows = []; let row = []; let field = ''; let inQuotes = false; let afterQuote = false;
  let recordStarted = false; let line = 1; let column = 1; let recordStartLine = 1;
  const error = (message, code) => { throw new CSVParseError(`第 ${line} 行第 ${column} 列：${message}`, { code, line, column, record: rows.length + 1 }); };
  const finishField = () => { row.push(field); field = ''; afterQuote = false; };
  const finishRecord = () => {
    finishField();
    if (rows.length && row.length !== rows[0].length) {
      throw new CSVParseError(`第 ${rows.length + 1} 条记录（起始于第 ${recordStartLine} 行）有 ${row.length} 列，预期 ${rows[0].length} 列。`, {
        code: 'ROW_WIDTH', line: recordStartLine, record: rows.length + 1, expectedWidth: rows[0].length, actualWidth: row.length,
      });
    }
    rows.push(row); row = []; recordStarted = false;
  };
  for (let i = 0; i < content.length; i += 1) {
    const char = content[i]; const newline = char === '\r' || char === '\n';
    const isCRLF = char === '\r' && content[i + 1] === '\n';
    if (inQuotes) {
      if (char === '"') {
        if (content[i + 1] === '"') { field += '"'; i += 1; column += 2; continue; }
        inQuotes = false; afterQuote = true; column += 1; continue;
      }
      if (newline) {
        field += isCRLF ? '\r\n' : char;
        if (isCRLF) i += 1;
        line += 1; column = 1; continue;
      }
      field += char; column += 1; continue;
    }
    if (char === separator) {
      finishField(); recordStarted = true; column += 1; continue;
    }
    if (newline) {
      finishRecord(); if (isCRLF) i += 1;
      line += 1; column = 1; recordStartLine = line; continue;
    }
    if (afterQuote) error('结束引号后只能出现分隔符、换行或文件结尾。', 'TRAILING_QUOTE_CHARACTERS');
    if (char === '"') {
      if (field.length) error('未加引号的字段中不能直接出现双引号。', 'UNEXPECTED_QUOTE');
      inQuotes = true; recordStarted = true; column += 1; continue;
    }
    field += char; recordStarted = true; column += 1;
  }
  if (inQuotes) error('引号字段没有闭合。', 'UNCLOSED_QUOTE');
  if (recordStarted || row.length || field.length || afterQuote) finishRecord();
  return { delimiter: separator, rows, width: rows.length ? rows[0].length : 0, rowCount: rows.length };
}

const DECIMAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
function parsedNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !DECIMAL.test(value.trim())) return null;
  const number = Number(value.trim()); return Number.isFinite(number) ? number : null;
}

/**
 * numericSummary(values) -> counts, emptyIndices/nonNumericIndices, numericValues,
 * sum, median, plus sampling() statistics. Indices are zero-based.
 * Null, undefined, and whitespace-only strings are empty, never zero.
 * Only finite numbers or decimal/scientific numeric strings are accepted;
 * booleans, dates, Infinity, hexadecimal, and mixed unit strings are nonnumeric.
 */
export function numericSummary(values) {
  if (!Array.isArray(values)) throw new TypeError('汇总数据必须是数组');
  const numericValues = []; const emptyIndices = []; const nonNumericIndices = [];
  Array.from(values).forEach((value, index) => {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) { emptyIndices.push(index); return; }
    const number = parsedNumber(value);
    if (number === null) nonNumericIndices.push(index); else numericValues.push(number);
  });
  const stats = sampling(numericValues); const sorted = [...numericValues].sort((a, b) => a - b); const middle = Math.floor(sorted.length / 2);
  let total = 0; let correction = 0;
  for (const value of numericValues) { const adjusted = value - correction; const next = total + adjusted; correction = (next - total) - adjusted; total = next; }
  if (!Number.isFinite(total)) throw new RangeError('数值总和超出可计算范围');
  const median = sorted.length ? (sorted.length % 2 ? sorted[middle] : sorted[middle - 1] / 2 + sorted[middle] / 2) : null;
  return {
    ...stats, totalCount: values.length, numericCount: numericValues.length,
    emptyCount: emptyIndices.length, nonNumericCount: nonNumericIndices.length,
    emptyIndices, nonNumericIndices, numericValues,
    sum: numericValues.length ? (Object.is(total, -0) ? 0 : total) : null, median,
  };
}

/**
 * csvExport(rows, { delimiter=',', bom=false }={}) -> CSV string using CRLF.
 * Rectangular rows only. Values: string, finite number, boolean, null/undefined.
 * Formula-like NONNUMERIC strings beginning with = + - @ (also after leading
 * whitespace) are prefixed with an apostrophe. Negative numbers and valid numeric
 * strings are unchanged. This intentionally alters dangerous text on export.
 */
export function csvExport(rows, { delimiter = ',', bom = false } = {}) {
  delimiterOption(delimiter, false);
  if (!Array.isArray(rows) || Array.from(rows).some((row) => !Array.isArray(row))) throw new TypeError('导出数据必须是二维数组');
  const width = rows.length ? rows[0].length : 0;
  if (rows.length && width === 0) throw new RangeError('非空导出至少需要一列');
  if (rows.some((row) => row.length !== width)) throw new RangeError('导出数据各行列数必须一致');
  const encode = (value) => {
    let text;
    if (value === null || value === undefined) text = '';
    else if (typeof value === 'number') {
      if (!Number.isFinite(value)) throw new TypeError('不能导出 NaN 或无穷大数值');
      text = String(value);
    } else if (typeof value === 'string' || typeof value === 'boolean') text = String(value);
    else throw new TypeError('单元格只能是字符串、有限数字、布尔值或空值');
    if (typeof value === 'string' && /^[\s\uFEFF]*[=+\-@]/u.test(text) && parsedNumber(text) === null) text = `'${text}`;
    return text === '' || /["\r\n\t]/.test(text) || text.includes(delimiter) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return (bom ? '\uFEFF' : '') + rows.map((row) => Array.from(row, encode).join(delimiter)).join('\r\n');
}
