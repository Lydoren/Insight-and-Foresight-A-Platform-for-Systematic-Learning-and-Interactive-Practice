import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, numericSummary, csvExport, CSVParseError } from '../src/tools/data-analysis.js';

test('CSV: BOM, CRLF, quoted commas, multiline fields and escaped quotes are preserved', () => {
  const result = parseCSV('\uFEFFname,score\r\n"Li, Ming",12\r\n"line1\r\nline2",13\r\n"said ""yes""",14\r\n');
  assert.equal(result.delimiter, ','); assert.equal(result.width, 2); assert.equal(result.rowCount, 4);
  assert.deepEqual(result.rows, [['name', 'score'], ['Li, Ming', '12'], ['line1\r\nline2', '13'], ['said "yes"', '14']]);
});
test('TSV: separator auto-detection ignores commas and tabs inside quotes', () => {
  const result = parseCSV('a\tb\r\n"hello, world"\t"x\ty"\r\n');
  assert.equal(result.delimiter, '\t'); assert.deepEqual(result.rows[1], ['hello, world', 'x\ty']);
  assert.deepEqual(parseCSV('"a,b"').rows, [['a,b']]);
  assert.throws(() => parseCSV('a,b\tc'), (error) => error instanceof CSVParseError && error.code === 'AMBIGUOUS_DELIMITER');
  assert.deepEqual(parseCSV('a,b\tc', { delimiter: '\t' }).rows, [['a,b', 'c']]);
});
test('CSV: empty fields, whitespace, blank records and a final terminator are not conflated', () => {
  assert.deepEqual(parseCSV('').rows, []); assert.deepEqual(parseCSV('\uFEFF').rows, []);
  assert.deepEqual(parseCSV('a,,\r\n1, ,3\r\n').rows, [['a', '', ''], ['1', ' ', '3']]);
  assert.deepEqual(parseCSV('""').rows, [['']]); assert.deepEqual(parseCSV('\n\n').rows, [[''], ['']]);
  assert.deepEqual(parseCSV('a\n\nb\n').rows, [['a'], [''], ['b']]);
  assert.deepEqual(parseCSV('a\rb\r').rows, [['a'], ['b']]);
  assert.deepEqual(parseCSV('"a\rb"').rows, [['a\rb']]);
});
test('CSV: short, long and blank malformed records fail with explicit row width', () => {
  for (const content of ['a,b\n1', 'a,b\n1,2,3', 'a,b\n\n']) {
    assert.throws(() => parseCSV(content), (error) => error instanceof CSVParseError && error.code === 'ROW_WIDTH' && error.record === 2 && error.expectedWidth === 2);
  }
  assert.throws(() => parseCSV('a,b\n"x\ny",z\nshort'), (error) => error.code === 'ROW_WIDTH' && error.record === 3 && error.line === 4);
});
test('CSV: malformed quotation is rejected instead of repaired silently', () => {
  for (const content of ['"a', 'a"b,c', '"a"oops,b', '"a" ,b']) assert.throws(() => parseCSV(content), CSVParseError);
  assert.deepEqual(parseCSV('""""').rows, [['"']]);
  assert.throws(() => parseCSV('a;b', { delimiter: ';' }), RangeError);
});
test('summary: missing and nonnumeric values are separate and never become zero', () => {
  const result = numericSummary(['', null, undefined, '  ', 0, '0', '-2', '3.5', '1e2', 'hello', '12px', false, 'NaN', 'Infinity']);
  assert.equal(result.totalCount, 14); assert.equal(result.numericCount, 5); assert.equal(result.emptyCount, 4); assert.equal(result.nonNumericCount, 5);
  assert.deepEqual(result.emptyIndices, [0, 1, 2, 3]); assert.deepEqual(result.nonNumericIndices, [9, 10, 11, 12, 13]);
  assert.deepEqual(result.numericValues, [0, 0, -2, 3.5, 100]); assert.equal(result.sum, 101.5); assert.equal(result.mean, 20.3); assert.equal(result.median, 0);
});
test('summary: no numeric values returns undefined statistics, not invented zero results', () => {
  const result = numericSummary(['', 'oops']); assert.equal(result.mean, null); assert.equal(result.sum, null); assert.equal(result.sampleStdDev, null);
  assert.equal(numericSummary(['2']).sampleStdDev, null); assert.equal(numericSummary(['2']).populationStdDev, 0);
  const sparse = numericSummary(Array(3)); assert.equal(sparse.emptyCount, 3); assert.equal(sparse.totalCount, 3);
  assert.equal(numericSummary(['0x10', true, {}, Infinity]).nonNumericCount, 4);
});
test('summary: decimal/scientific forms work and sample denominator stays n-1', () => {
  const result = numericSummary([' .5 ', '+1.5', '-2e0']);
  assert.equal(result.numericCount, 3); assert.equal(result.sum, 0); assert.equal(result.sampleDenominator, 2);
  assert.ok(Math.abs(result.sampleVariance - 3.25) < 1e-12);
  assert.equal(numericSummary([1, 2, 3, 4]).median, 2.5);
});
test('export: ordinary data round-trips including Unicode, quoted text and empty cells', () => {
  const rows = [['姓名', '内容', '备注'], ['张三', '逗号,与"引号"', '两\r\n行'], ['', '保留\t制表符', '尾部 ']];
  const exported = csvExport(rows, { bom: true }); assert.ok(exported.startsWith('\uFEFF'));
  assert.deepEqual(parseCSV(exported).rows, rows);
  assert.deepEqual(parseCSV(csvExport([['']])).rows, [['']]);
  assert.deepEqual(parseCSV(csvExport([Array(2)])).rows, [['', '']]);
  const tsv = csvExport(rows, { delimiter: '\t' }); assert.deepEqual(parseCSV(tsv, { delimiter: '\t' }).rows, rows);
});
test('export: formula-like text is protected while negative and scientific numbers remain numeric', () => {
  const input = [['=1+1', '+SUM(A1)', '-cmd', '@SUM(A1)', ' \t=2', '\r+1+1', -12, '-12', '+1.5', '-2e3', 'text']];
  const output = parseCSV(csvExport(input), { delimiter: ',' }).rows[0];
  assert.deepEqual(output.slice(0, 6), ["'=1+1", "'+SUM(A1)", "'-cmd", "'@SUM(A1)", "' \t=2", "'\r+1+1"]);
  assert.deepEqual(output.slice(6), ['-12', '-12', '+1.5', '-2e3', 'text']);
  assert.equal(parseCSV(csvExport([['-Infinity']])).rows[0][0], "'-Infinity");
});
test('export: invalid dimensions and unsupported values are rejected', () => {
  assert.equal(csvExport([]), ''); assert.throws(() => csvExport([[]]), RangeError);
  assert.throws(() => csvExport([[1, 2], [3]]), RangeError);
  assert.throws(() => csvExport(Array(1)), TypeError);
  assert.throws(() => csvExport([[{}]]), TypeError); assert.throws(() => csvExport([[NaN]]), TypeError);
  assert.deepEqual(parseCSV(csvExport([[null, undefined, true, 0]])).rows, [['', '', 'true', '0']]);
});
