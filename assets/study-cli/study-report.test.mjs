import assert from 'node:assert/strict';
import test from 'node:test';
import { parseArguments, parseRecords, summarize } from './study-report.mjs';

test('未指定阈值时接收 0，带空格的文件路径保持一个参数', () => {
  assert.deepEqual(parseArguments(['./课程 A.json']), { filePath: './课程 A.json', minimum: 0 });
  assert.deepEqual(parseArguments(['./课程 A.json', '--min', '1440']),
    { filePath: './课程 A.json', minimum: 1440 });
});

test('拒绝缺少路径、空参数、小数和未声明的选项', () => {
  for (const args of [
    [], ['--min', '0'], ['records.json', '--min'], ['records.json', '--min', ''],
    ['records.json', '--min', '1.5'], ['records.json', '--min', '1441'],
    ['records.json', '--unknown', '0'],
  ]) assert.throws(() => parseArguments(args), /用法/u);
});

test('区分 JSON 语法问题与单条记录字段问题', () => {
  assert.throws(() => parseRecords('{'), /JSON 语法/u);
  assert.throws(() => parseRecords('{}'), /顶层.*数组/u);
  assert.throws(() => parseRecords('[{"topic":"算法","minutes":"5"}]'), /第 1 条.*minutes/u);
  assert.throws(() => parseRecords('[{"topic":" ","minutes":0}]'), /第 1 条.*topic/u);
  assert.deepEqual(parseRecords('[{"topic":" 算法 ","minutes":0}]'),
    [{ topic: '算法', minutes: 0 }]);
});

test('阈值逐条过滤，达到阈值的记录计入，空结果可核对', () => {
  const input = [{ topic: '算法', minutes: 25 }, { topic: '算法', minutes: 5 }];
  assert.deepEqual(summarize(input, 5), {
    minimum: 5, selected: 2, totalMinutes: 30, topics: [{ topic: '算法', minutes: 30 }],
  });
  assert.deepEqual(summarize(input, 10), {
    minimum: 10, selected: 1, totalMinutes: 25, topics: [{ topic: '算法', minutes: 25 }],
  });
  assert.deepEqual(summarize(input, 30), { minimum: 30, selected: 0, totalMinutes: 0, topics: [] });
});
