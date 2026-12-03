import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const usage = '用法：node study-report.mjs <记录文件.json> [--min 0到1440的整数]';
const maximumMinutes = 1440;

export function parseArguments(args) {
  const [filePath, flag, value] = args;
  if (!filePath?.trim() || filePath.startsWith('--')) throw new Error(usage);
  if (args.length === 1) return { filePath, minimum: 0 };
  if (args.length !== 3 || flag !== '--min' || !/^(?:0|[1-9][0-9]*)$/u.test(value)) {
    throw new Error(usage);
  }
  const minimum = Number(value);
  if (!Number.isInteger(minimum) || minimum > maximumMinutes) throw new Error(usage);
  return { filePath, minimum };
}

export function parseRecords(text) {
  let records;
  try {
    records = JSON.parse(text);
  } catch (cause) {
    throw new Error('文件内容不符合 JSON 语法。', { cause });
  }
  if (!Array.isArray(records)) throw new Error('记录文件顶层应为 JSON 数组。');
  return records.map((record, index) => {
    const { topic, minutes } = record ?? {};
    if (typeof topic !== 'string' || !topic.trim()) {
      throw new Error('第 ' + (index + 1) + ' 条记录的 topic 应为非空文字。');
    }
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > maximumMinutes) {
      throw new Error('第 ' + (index + 1) + ' 条记录的 minutes 应为 0 到 1440 的整数。');
    }
    return { topic: topic.trim(), minutes };
  });
}

export function summarize(records, minimum = 0) {
  const totals = new Map();
  let selected = 0;
  let totalMinutes = 0;
  for (const { topic, minutes } of records) {
    if (minutes < minimum) continue;
    selected++;
    totalMinutes += minutes;
    totals.set(topic, (totals.get(topic) ?? 0) + minutes);
  }
  const topics = Array.from(totals, ([topic, minutes]) => ({ topic, minutes }));
  return { minimum, selected, totalMinutes, topics };
}

export async function run(args) {
  const { filePath, minimum } = parseArguments(args);
  let text;
  try {
    text = await readFile(filePath, 'utf8');
  } catch (cause) {
    throw new Error('无法读取记录文件。请核对当前目录、完整文件名和读取权限。', { cause });
  }
  return summarize(parseRecords(text), minimum);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const report = await run(process.argv.slice(2));
    console.log(JSON.stringify(report, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
